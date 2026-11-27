CREATE FUNCTION public.validate_rental_period(p_pickup timestamptz,p_return timestamptz) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_min numeric; v_max numeric;
BEGIN
 SELECT (value #>> '{}')::numeric INTO v_min FROM public.system_settings WHERE key='min_rental_hours';
 SELECT (value #>> '{}')::numeric INTO v_max FROM public.system_settings WHERE key='max_rental_days';
 IF p_pickup IS NULL OR p_return IS NULL OR v_min IS NULL OR v_max IS NULL OR v_min<=0 OR v_max<=0 THEN RAISE EXCEPTION 'Rental dates/settings missing or invalid'; END IF;
 IF p_return-p_pickup < v_min * interval '1 hour' OR p_return-p_pickup > v_max * interval '1 day' THEN RAISE EXCEPTION 'Rental must be between % hours and % days',v_min,v_max USING ERRCODE='23514'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.validate_rental_period(timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.validate_rental_period(timestamptz,timestamptz) TO service_role;
CREATE OR REPLACE FUNCTION public.create_reservation(p_customer uuid,p_vehicle uuid,p_pickup timestamptz,p_return timestamptz,p_notes text DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_id uuid; q record; v_source text; v_cust uuid;
BEGIN
 IF public.has_role('customer') AND NOT public.has_role('rental_officer') THEN
   v_cust:=public.my_customer_id(); v_source:='online';
   IF v_cust IS NULL OR (p_customer IS NOT NULL AND p_customer<>v_cust) THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 ELSIF public.has_role('rental_officer') THEN v_cust:=p_customer; v_source:='employee_assisted';
 ELSE RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 PERFORM public.validate_rental_period(p_pickup,p_return);
 IF NOT EXISTS (SELECT 1 FROM public.customers WHERE id=v_cust AND verification_status='verified' AND account_status='active' AND license_expiry>(p_return AT TIME ZONE 'Asia/Manila')::date) THEN RAISE EXCEPTION 'Customer not verified or license expires before return'; END IF;
 IF p_pickup<now()-interval '1 hour' THEN RAISE EXCEPTION 'Pickup in the past'; END IF;
 PERFORM 1 FROM public.vehicles WHERE id=p_vehicle FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle not found'; END IF;
 IF NOT public.is_vehicle_available(p_vehicle,p_pickup,p_return) THEN RAISE EXCEPTION 'Vehicle not available for the requested period'; END IF;
 SELECT * INTO q FROM public.calculate_quote(p_vehicle,p_pickup,p_return);
 INSERT INTO public.reservations(reservation_code,customer_id,vehicle_id,created_by,source,pickup_at,return_at,rental_days,daily_rate_snapshot,estimated_total,notes)
 VALUES ('RES-'||to_char(now() AT TIME ZONE 'Asia/Manila','YYYY')||'-'||lpad(nextval('public.reservation_seq')::text,6,'0'),v_cust,p_vehicle,auth.uid(),v_source,p_pickup,p_return,q.rental_days,q.daily_rate,q.subtotal,p_notes) RETURNING id INTO v_id;
 INSERT INTO public.reservation_status_history(reservation_id,new_status,changed_by) VALUES(v_id,'pending',auth.uid());
 RETURN v_id;
END $$;
CREATE FUNCTION public.set_vehicle_availability(p_vehicle uuid,p_status text,p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_old text;
BEGIN
 IF NOT public.has_role('fleet_manager') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_status IS NULL OR p_status NOT IN ('available','unavailable','retired') OR p_reason IS NULL OR btrim(p_reason)='' THEN RAISE EXCEPTION 'Manual availability and a reason are required'; END IF;
 SELECT status INTO v_old FROM public.vehicles WHERE id=p_vehicle FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle not found'; END IF;
 IF v_old='retired' AND p_status<>'retired' THEN RAISE EXCEPTION 'Retirement cannot be undone'; END IF;
 IF v_old IN ('rented','maintenance') OR EXISTS(SELECT 1 FROM public.rentals WHERE vehicle_id=p_vehicle AND status IN ('active','overdue')) OR EXISTS(SELECT 1 FROM public.maintenance_records WHERE vehicle_id=p_vehicle AND status='in_progress') THEN RAISE EXCEPTION 'Vehicle is in active use'; END IF;
 UPDATE public.vehicles SET status=p_status WHERE id=p_vehicle AND status IS DISTINCT FROM p_status;
 IF FOUND THEN
   INSERT INTO public.audit_logs(actor_id,action,table_name,record_id,new_data) VALUES(auth.uid(),'UPDATE','vehicles',p_vehicle::text,jsonb_build_object('availability_reason',btrim(p_reason),'status',p_status));
 END IF;
END $$;
CREATE FUNCTION public.confirm_pickup(p_reservation uuid,p_odometer integer,p_fuel text,p_checklist jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.reservations%ROWTYPE; a public.rental_agreements%ROWTYPE; v_vehicle uuid; v_rental uuid; v_inspection uuid; v_status text; v_now timestamptz:=clock_timestamp(); v_item jsonb;
BEGIN
 IF NOT public.has_role('rental_officer') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_odometer IS NULL OR p_odometer<0 OR p_fuel IS NULL OR p_fuel NOT IN ('empty','quarter','half','three_quarter','full') THEN RAISE EXCEPTION 'Valid odometer and fuel required'; END IF;
 IF jsonb_typeof(p_checklist) IS DISTINCT FROM 'object' OR p_checklist->'customer_acknowledged' IS DISTINCT FROM 'true'::jsonb OR jsonb_typeof(p_checklist->'items') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Complete checklist and customer acknowledgement required'; END IF;
 IF jsonb_array_length(p_checklist->'items')<>8 OR (SELECT count(DISTINCT x->>'item') FROM jsonb_array_elements(p_checklist->'items') x)<>8 THEN RAISE EXCEPTION 'Eight distinct inspection items required'; END IF;
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_checklist->'items') LOOP
   IF v_item->>'item' IS NULL OR v_item->>'item' NOT IN ('exterior','interior','tires','lights','windshield','engine','accessories','documents') OR v_item->>'condition' IS NULL OR v_item->>'condition' NOT IN ('ok','minor_issue','damaged') THEN RAISE EXCEPTION 'Invalid inspection item'; END IF;
 END LOOP;
 SELECT vehicle_id INTO v_vehicle FROM public.reservations WHERE id=p_reservation;
 IF NOT FOUND THEN RAISE EXCEPTION 'Reservation not found'; END IF;
 SELECT status INTO v_status FROM public.vehicles WHERE id=v_vehicle FOR UPDATE;
 SELECT * INTO r FROM public.reservations WHERE id=p_reservation FOR UPDATE;
 IF r.vehicle_id IS DISTINCT FROM v_vehicle OR r.status<>'approved' THEN RAISE EXCEPTION 'Only an approved unchanged reservation can be picked up'; END IF;
 IF v_status NOT IN ('available','reserved') OR v_now>=r.return_at OR NOT public.is_vehicle_available(v_vehicle,r.pickup_at,r.return_at,r.id) THEN RAISE EXCEPTION 'Vehicle or reservation no longer available'; END IF;
 SELECT * INTO a FROM public.rental_agreements WHERE reservation_id=r.id FOR UPDATE;
 IF NOT FOUND OR a.status NOT IN ('issued','signed') OR a.start_at<>r.pickup_at OR a.end_at<>r.return_at THEN RAISE EXCEPTION 'Valid issued or signed agreement required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.customers WHERE id=r.customer_id AND verification_status='verified' AND account_status='active' AND license_expiry>(r.return_at AT TIME ZONE 'Asia/Manila')::date) THEN RAISE EXCEPTION 'Customer no longer eligible'; END IF;
 IF p_odometer<(SELECT odometer_km FROM public.vehicles WHERE id=v_vehicle) THEN RAISE EXCEPTION 'Pickup odometer cannot decrease'; END IF;
 INSERT INTO public.rentals(rental_code,reservation_id,agreement_id,customer_id,vehicle_id,status,expected_return_at,handled_by)
 VALUES('RNT-'||to_char(v_now AT TIME ZONE 'Asia/Manila','YYYY')||'-'||lpad(nextval('public.rental_seq')::text,6,'0'),r.id,a.id,r.customer_id,v_vehicle,'active',r.return_at,auth.uid()) RETURNING id INTO v_rental;
 INSERT INTO public.rental_pickups(rental_id,picked_up_at,odometer_start,fuel_level,checklist_completed,released_by,customer_acknowledged) VALUES(v_rental,v_now,p_odometer,p_fuel,true,auth.uid(),true);
 INSERT INTO public.vehicle_inspections(rental_id,vehicle_id,inspection_type,odometer_km,fuel_level,inspected_by,inspected_at) VALUES(v_rental,v_vehicle,'pre_rental',p_odometer,p_fuel,auth.uid(),v_now) RETURNING id INTO v_inspection;
 INSERT INTO public.inspection_items(inspection_id,item,condition,remarks) SELECT v_inspection,x->>'item',x->>'condition',x->>'remarks' FROM jsonb_array_elements(p_checklist->'items') x;
 UPDATE public.vehicles SET odometer_km=p_odometer WHERE id=v_vehicle;
 UPDATE public.reservations SET status='converted' WHERE id=r.id;
 INSERT INTO public.reservation_status_history(reservation_id,old_status,new_status,changed_by) VALUES(r.id,'approved','converted',auth.uid());
 RETURN v_rental;
END $$;
CREATE FUNCTION public.fn_check_login_allowed(p_email text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT NOT EXISTS(SELECT 1 FROM public.account_lockouts WHERE email=lower(btrim(p_email)) AND locked_until>now());
$$;
REVOKE EXECUTE ON FUNCTION public.confirm_pickup(uuid,integer,text,jsonb),public.set_vehicle_availability(uuid,text,text),public.fn_check_login_allowed(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_pickup(uuid,integer,text,jsonb),public.set_vehicle_availability(uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_check_login_allowed(text) TO service_role;
GRANT SELECT ON public.rentals TO authenticated;
CREATE POLICY rentals_owner_fleet_read ON public.rentals FOR SELECT TO authenticated USING ((public.has_role('customer') AND customer_id=public.my_customer_id()) OR public.has_role('fleet_manager'));
DO $$
DECLARE t record; result record; start_at timestamptz:='2026-11-26 00:00:00+00'; rejected boolean;
BEGIN
 FOR t IN SELECT * FROM (VALUES(59::numeric,0::numeric),(60,0),(61,2.50),(75,37.50),(90,75),(120,150),(121,152.50),(60+1::numeric/60,0.04)) AS x(minutes,fee) LOOP
   SELECT * INTO result FROM public.calculate_late_fee(start_at,start_at+t.minutes*interval '1 minute');
   IF result.late_fee IS DISTINCT FROM t.fee THEN RAISE EXCEPTION 'Late-fee test failed at % minutes: % instead of %',t.minutes,result.late_fee,t.fee; END IF;
 END LOOP;
 PERFORM public.validate_rental_period(start_at,start_at+interval '24 hours');
 PERFORM public.validate_rental_period(start_at,start_at+interval '30 days');
 rejected:=false;
 BEGIN PERFORM public.validate_rental_period(start_at,start_at+interval '23 hours 59 minutes'); EXCEPTION WHEN check_violation THEN rejected:=true; END;
 IF NOT rejected THEN RAISE EXCEPTION 'Minimum rental test failed'; END IF;
 rejected:=false;
 BEGIN PERFORM public.validate_rental_period(start_at,start_at+interval '30 days 1 second'); EXCEPTION WHEN check_violation THEN rejected:=true; END;
 IF NOT rejected THEN RAISE EXCEPTION 'Maximum rental test failed'; END IF;
END $$;