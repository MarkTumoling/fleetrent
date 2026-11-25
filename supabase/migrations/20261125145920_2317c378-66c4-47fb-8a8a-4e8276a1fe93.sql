-- 09 Business functions (Part 3 §17). Depends on 02-08.
CREATE OR REPLACE FUNCTION public.calculate_quote(p_vehicle uuid, p_pickup timestamptz, p_return timestamptz)
RETURNS TABLE(rental_days int, daily_rate numeric, subtotal numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_rate numeric; v_days int;
BEGIN
  IF p_return <= p_pickup THEN RAISE EXCEPTION 'Return must be after pickup'; END IF;
  SELECT v.daily_rate INTO v_rate FROM public.vehicles v WHERE v.id = p_vehicle;
  IF v_rate IS NULL THEN RAISE EXCEPTION 'Vehicle not found'; END IF;
  v_days := ceil(extract(epoch FROM (p_return - p_pickup)) / 86400.0)::int;
  RETURN QUERY SELECT v_days, v_rate, round(v_days * v_rate, 2);
END $$;

CREATE OR REPLACE FUNCTION public.is_vehicle_available(p_vehicle uuid, p_pickup timestamptz, p_return timestamptz, p_exclude uuid DEFAULT NULL)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    EXISTS (SELECT 1 FROM public.vehicles v WHERE v.id = p_vehicle AND v.status NOT IN ('unavailable','retired','maintenance'))
    AND NOT EXISTS (SELECT 1 FROM public.rentals r WHERE r.vehicle_id = p_vehicle AND r.status IN ('active','overdue'))
    AND NOT EXISTS (SELECT 1 FROM public.maintenance_records m WHERE m.vehicle_id = p_vehicle
         AND m.status IN ('approved','in_progress')
         AND daterange(m.scheduled_date, COALESCE(m.completed_at::date, m.scheduled_date) + 1) && daterange(p_pickup::date, p_return::date + 1))
    AND NOT EXISTS (SELECT 1 FROM public.reservations x WHERE x.vehicle_id = p_vehicle
         AND x.status IN ('approved','converted')
         AND (p_exclude IS NULL OR x.id <> p_exclude)
         AND tstzrange(x.pickup_at, x.return_at,'[)') && tstzrange(p_pickup, p_return,'[)'));
$$;

CREATE OR REPLACE FUNCTION public.create_reservation(p_customer uuid, p_vehicle uuid, p_pickup timestamptz, p_return timestamptz, p_notes text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid; q record; v_source text; v_cust uuid;
BEGIN
  IF public.has_role('customer') AND NOT public.has_role('rental_officer') THEN
    v_cust := public.my_customer_id(); v_source := 'online';
    IF v_cust IS NULL OR (p_customer IS NOT NULL AND p_customer <> v_cust) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  ELSIF public.has_role('rental_officer') THEN
    v_cust := p_customer; v_source := 'employee_assisted';
  ELSE RAISE EXCEPTION 'Not allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.customers WHERE id = v_cust AND verification_status = 'verified' AND account_status = 'active' AND license_expiry > p_return::date)
    THEN RAISE EXCEPTION 'Customer not verified or license expires before return'; END IF;
  IF p_pickup < now() - interval '1 hour' THEN RAISE EXCEPTION 'Pickup in the past'; END IF;
  PERFORM 1 FROM public.vehicles WHERE id = p_vehicle FOR UPDATE;
  IF NOT public.is_vehicle_available(p_vehicle, p_pickup, p_return) THEN RAISE EXCEPTION 'Vehicle not available for the requested period'; END IF;
  SELECT * INTO q FROM public.calculate_quote(p_vehicle, p_pickup, p_return);
  INSERT INTO public.reservations(reservation_code, customer_id, vehicle_id, created_by, source, pickup_at, return_at, rental_days, daily_rate_snapshot, estimated_total, notes)
  VALUES ('RES-'||to_char(now() AT TIME ZONE 'Asia/Manila','YYYY')||'-'||lpad(nextval('public.reservation_seq')::text,6,'0'), v_cust, p_vehicle, auth.uid(), v_source, p_pickup, p_return, q.rental_days, q.daily_rate, q.subtotal, p_notes)
  RETURNING id INTO v_id;
  INSERT INTO public.reservation_status_history(reservation_id, new_status, changed_by) VALUES (v_id,'pending',auth.uid());
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.approve_reservation(p_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.reservations%ROWTYPE;
BEGIN
  IF NOT public.has_role('rental_officer') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO r FROM public.reservations WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reservation not found'; END IF;
  IF r.status <> 'pending' THEN RAISE EXCEPTION 'Only pending reservations can be approved'; END IF;
  IF r.created_by = auth.uid() AND r.source = 'online' THEN RAISE EXCEPTION 'Self-approval is not allowed'; END IF;
  PERFORM 1 FROM public.vehicles WHERE id = r.vehicle_id FOR UPDATE;
  IF NOT public.is_vehicle_available(r.vehicle_id, r.pickup_at, r.return_at, r.id) THEN RAISE EXCEPTION 'Vehicle no longer available'; END IF;
  UPDATE public.reservations SET status='approved', decision_by=auth.uid(), decision_at=now() WHERE id = p_id;
  INSERT INTO public.reservation_status_history(reservation_id, old_status, new_status, changed_by) VALUES (p_id,'pending','approved',auth.uid());
END $$;

CREATE OR REPLACE FUNCTION public.reject_reservation(p_id uuid, p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.reservations%ROWTYPE;
BEGIN
  IF NOT public.has_role('rental_officer') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_reason IS NULL OR btrim(p_reason) = '' THEN RAISE EXCEPTION 'A reason is required'; END IF;
  SELECT * INTO r FROM public.reservations WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reservation not found'; END IF;
  IF r.status <> 'pending' THEN RAISE EXCEPTION 'Only pending reservations can be rejected'; END IF;
  UPDATE public.reservations SET status='rejected', decision_by=auth.uid(), decision_at=now(), decision_reason=p_reason WHERE id = p_id;
  INSERT INTO public.reservation_status_history(reservation_id, old_status, new_status, changed_by, reason) VALUES (p_id,'pending','rejected',auth.uid(),p_reason);
END $$;

CREATE OR REPLACE FUNCTION public.cancel_reservation(p_id uuid, p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.reservations%ROWTYPE;
BEGIN
  IF p_reason IS NULL OR btrim(p_reason) = '' THEN RAISE EXCEPTION 'A reason is required'; END IF;
  SELECT * INTO r FROM public.reservations WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reservation not found'; END IF;
  IF r.status NOT IN ('pending','approved') THEN RAISE EXCEPTION 'Only pending or approved reservations can be cancelled'; END IF;
  IF public.has_role('rental_officer') THEN NULL;
  ELSIF public.has_role('customer') AND r.customer_id = public.my_customer_id() THEN
    IF r.pickup_at <= now() THEN RAISE EXCEPTION 'Cannot cancel after pickup time'; END IF;
  ELSE RAISE EXCEPTION 'Not allowed'; END IF;
  UPDATE public.reservations SET status='cancelled', decision_by=auth.uid(), decision_at=now(), decision_reason=p_reason WHERE id = p_id;
  INSERT INTO public.reservation_status_history(reservation_id, old_status, new_status, changed_by, reason) VALUES (p_id,r.status,'cancelled',auth.uid(),p_reason);
END $$;

CREATE OR REPLACE FUNCTION public.recalc_invoice(p_invoice uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_sub numeric; v_paid numeric; v_total numeric; v_disc numeric;
BEGIN
  SELECT COALESCE(sum(line_total) FILTER (WHERE item_type <> 'discount'),0) INTO v_sub FROM public.invoice_items WHERE invoice_id = p_invoice;
  SELECT discount_amount INTO v_disc FROM public.invoices WHERE id = p_invoice;
  SELECT COALESCE(sum(amount),0) INTO v_paid FROM public.payments WHERE invoice_id = p_invoice AND status = 'recorded';
  v_total := GREATEST(v_sub - v_disc, 0);
  UPDATE public.invoices SET subtotal=v_sub, total_amount=v_total, amount_paid=v_paid, balance_due=v_total - v_paid,
    status = CASE WHEN status='void' THEN 'void' WHEN v_paid >= v_total AND v_total > 0 THEN 'paid'
                  WHEN v_paid > 0 THEN 'partially_paid' ELSE 'issued' END
  WHERE id = p_invoice;
END $$;

CREATE OR REPLACE FUNCTION public.record_payment(p_invoice uuid, p_amount numeric, p_method text, p_reference text, p_paid_at timestamptz)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid; v_bal numeric;
BEGIN
  IF NOT public.has_role('finance_officer') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT balance_due INTO v_bal FROM public.invoices WHERE id = p_invoice AND status IN ('issued','partially_paid') FOR UPDATE;
  IF v_bal IS NULL THEN RAISE EXCEPTION 'Invoice not payable'; END IF;
  IF p_amount <= 0 OR p_amount > v_bal THEN RAISE EXCEPTION 'Amount must be between 0.01 and the outstanding balance (%)', v_bal; END IF;
  INSERT INTO public.payments(payment_code, invoice_id, amount, method, reference_number, paid_at, recorded_by)
  VALUES ('PAY-'||to_char(now() AT TIME ZONE 'Asia/Manila','YYYY')||'-'||lpad(nextval('public.payment_seq')::text,6,'0'), p_invoice, p_amount, p_method, p_reference, p_paid_at, auth.uid())
  RETURNING id INTO v_id;
  PERFORM public.recalc_invoice(p_invoice);
  RETURN v_id;
END $$;

-- System check support (Phase 2 brief §7). system_ping reveals only that the DB answered.
CREATE OR REPLACE FUNCTION public.system_ping() RETURNS timestamptz
LANGUAGE sql STABLE SET search_path = public AS $$ SELECT now(); $$;

CREATE OR REPLACE FUNCTION public.system_check() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role('administrator') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501'; END IF;
  RETURN jsonb_build_object(
    'server_time', now(),
    'tables', (SELECT count(*) FROM pg_tables WHERE schemaname = 'public'),
    'tables_without_rls', (SELECT count(*) FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity),
    'roles', (SELECT count(*) FROM public.roles),
    'settings', (SELECT count(*) FROM public.system_settings));
END $$;

REVOKE EXECUTE ON FUNCTION public.calculate_quote(uuid,timestamptz,timestamptz), public.is_vehicle_available(uuid,timestamptz,timestamptz,uuid),
  public.create_reservation(uuid,uuid,timestamptz,timestamptz,text), public.approve_reservation(uuid), public.reject_reservation(uuid,text),
  public.cancel_reservation(uuid,text), public.recalc_invoice(uuid), public.record_payment(uuid,numeric,text,text,timestamptz),
  public.system_ping(), public.system_check() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_quote(uuid,timestamptz,timestamptz), public.is_vehicle_available(uuid,timestamptz,timestamptz,uuid),
  public.create_reservation(uuid,uuid,timestamptz,timestamptz,text), public.approve_reservation(uuid), public.reject_reservation(uuid,text),
  public.cancel_reservation(uuid,text), public.record_payment(uuid,numeric,text,text,timestamptz), public.system_check() TO authenticated;
GRANT EXECUTE ON FUNCTION public.system_ping() TO anon, authenticated;