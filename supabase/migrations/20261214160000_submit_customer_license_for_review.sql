CREATE OR REPLACE FUNCTION public.save_customer_license_path(p_path text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL
     OR NOT public.has_role('customer')
     OR p_path IS NULL
     OR cardinality(string_to_array(p_path, '/')) <> 2
     OR split_part(p_path, '/', 1) <> auth.uid()::text
     OR p_path !~* ('^' || auth.uid()::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$')
     OR position(chr(92) IN p_path) > 0
  THEN
    RAISE EXCEPTION 'Invalid customer license document path'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.customers
  SET license_image_path = p_path,
      verification_status = 'pending'
  WHERE profile_id = auth.uid()
    AND verification_status IN ('unverified', 'pending', 'rejected')
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Customer record unavailable or already verified'
      USING ERRCODE = '42501';
  END IF;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_customer_license_path(text)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.save_customer_license_path(text)
TO authenticated;