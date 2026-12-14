BEGIN;

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/png']::text[]
WHERE id = 'agreement-signatures';

ALTER TABLE public.rental_agreements
  ADD COLUMN IF NOT EXISTS signed_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS signature_path text;

-- Customers may upload only to their own issued agreement folder.
DROP POLICY IF EXISTS agreement_signatures_customer_insert ON storage.objects;
CREATE POLICY agreement_signatures_customer_insert
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'agreement-signatures'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND (storage.foldername(name))[2] IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.rental_agreements a
    JOIN public.reservations r ON r.id = a.reservation_id
    JOIN public.customers c ON c.id = r.customer_id
    WHERE a.id::text = (storage.foldername(name))[2]
      AND c.profile_id = (SELECT auth.uid())
      AND a.status = 'issued'
      AND r.status = 'approved'
  )
);

-- Customers can read their own agreement signature; authorized staff can read for operations.
DROP POLICY IF EXISTS agreement_signatures_read ON storage.objects;
CREATE POLICY agreement_signatures_read
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'agreement-signatures'
  AND (
    EXISTS (
      SELECT 1
      FROM public.rental_agreements a
      JOIN public.reservations r ON r.id = a.reservation_id
      JOIN public.customers c ON c.id = r.customer_id
      WHERE a.signature_path = storage.objects.name
        AND c.profile_id = (SELECT auth.uid())
    )
    OR (SELECT public.has_any_role(
      ARRAY['rental_officer','fleet_manager','finance_officer','administrator']
    ))
  )
);

CREATE OR REPLACE FUNCTION public.sign_rental_agreement(
  p_agreement uuid,
  p_signature_path text,
  p_consent boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, storage, pg_temp
AS $$
DECLARE
  v_agreement public.rental_agreements%ROWTYPE;
BEGIN
  IF NOT public.has_role('customer') THEN
    RAISE EXCEPTION 'Only an active customer can sign an agreement'
      USING ERRCODE = '42501';
  END IF;

  IF p_consent IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Customer consent is required';
  END IF;

  IF p_agreement IS NULL
     OR p_signature_path IS NULL
     OR char_length(p_signature_path) > 500
     OR split_part(p_signature_path, '/', 1) <> auth.uid()::text
     OR split_part(p_signature_path, '/', 2) <> p_agreement::text
     OR p_signature_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[A-Za-z0-9_-]+\.png$'
  THEN
    RAISE EXCEPTION 'Invalid signature file path';
  END IF;

  SELECT a.*
  INTO v_agreement
  FROM public.rental_agreements a
  JOIN public.reservations r ON r.id = a.reservation_id
  JOIN public.customers c ON c.id = r.customer_id
  WHERE a.id = p_agreement
    AND c.profile_id = auth.uid()
    AND c.verification_status = 'verified'
    AND c.account_status = 'active'
    AND r.status = 'approved'
  FOR UPDATE OF a, r;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Agreement not found or customer is not eligible';
  END IF;

  IF v_agreement.status <> 'issued' THEN
    RAISE EXCEPTION 'Only an issued agreement can be signed';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM storage.objects o
    WHERE o.bucket_id = 'agreement-signatures'
      AND o.name = p_signature_path
  ) THEN
    RAISE EXCEPTION 'Signature image was not uploaded';
  END IF;

  UPDATE public.rental_agreements
  SET status = 'signed',
      signed_by = auth.uid(),
      signed_at = clock_timestamp(),
      signature_path = p_signature_path
  WHERE id = p_agreement;
END;
$$;

REVOKE ALL ON FUNCTION public.sign_rental_agreement(uuid, text, boolean)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.sign_rental_agreement(uuid, text, boolean)
TO authenticated;

COMMIT;
