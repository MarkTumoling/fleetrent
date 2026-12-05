CREATE OR REPLACE FUNCTION public.cancel_reservation(p_id uuid, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog, public, pg_temp
AS $fn$
DECLARE r public.reservations%ROWTYPE; v_officer boolean; v_cust uuid;
BEGIN
  IF p_reason IS NULL OR btrim(p_reason) = '' THEN RAISE EXCEPTION 'A reason is required'; END IF;
  v_officer := public.has_role('rental_officer');
  IF NOT v_officer THEN
    IF NOT public.has_role('customer') THEN RAISE EXCEPTION 'Not allowed'; END IF;
    v_cust := public.my_customer_id();
    IF v_cust IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  END IF;
  SELECT * INTO r FROM public.reservations WHERE id = p_id AND (v_officer OR customer_id = v_cust) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reservation not found'; END IF;
  IF r.status NOT IN ('pending','approved') THEN RAISE EXCEPTION 'Only pending or approved reservations can be cancelled'; END IF;
  IF NOT v_officer AND r.pickup_at <= now() THEN RAISE EXCEPTION 'Cannot cancel after pickup time'; END IF;
  UPDATE public.reservations SET status='cancelled', decision_by=auth.uid(), decision_at=now(), decision_reason=p_reason WHERE id = p_id;
  INSERT INTO public.reservation_status_history(reservation_id, old_status, new_status, changed_by, reason) VALUES (p_id,r.status,'cancelled',auth.uid(),p_reason);
END
$fn$;