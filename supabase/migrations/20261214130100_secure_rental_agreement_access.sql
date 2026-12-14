BEGIN;

DROP POLICY IF EXISTS agreements_read ON public.rental_agreements;

CREATE POLICY agreements_read
ON public.rental_agreements
FOR SELECT
TO authenticated
USING (
  (
    (SELECT public.has_role('customer'))
    AND EXISTS (
      SELECT 1
      FROM public.reservations r
      WHERE r.id = rental_agreements.reservation_id
        AND r.customer_id = (SELECT public.my_customer_id())
    )
  )
  OR
  (SELECT public.has_any_role(
    ARRAY['rental_officer','fleet_manager','finance_officer','administrator']
  ))
);

COMMIT;
