CREATE FUNCTION public.confirm_return(p_rental uuid,p_odometer integer,p_fuel text,p_checklist jsonb,p_damage jsonb,p_returned_at timestamptz DEFAULT clock_timestamp()) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.rentals%ROWTYPE;v_vehicle uuid;v_inspection uuid;v_invoice uuid;v_penalty uuid;v_report uuid;v_pickup public.rental_pickups%ROWTYPE;v_quote public.reservations%ROWTYPE;v_agreement public.rental_agreements%ROWTYPE;fee record;v_item jsonb;v_damage jsonb;v_cost numeric;v_base numeric;v_major boolean:=false;
BEGIN
 IF NOT public.has_role('rental_officer') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_odometer IS NULL OR p_odometer<0 OR p_fuel IS NULL OR p_fuel NOT IN ('empty','quarter','half','three_quarter','full') OR p_returned_at IS NULL OR p_returned_at>clock_timestamp() THEN RAISE EXCEPTION 'Valid actual return details required'; END IF;
 IF jsonb_typeof(p_checklist) IS DISTINCT FROM 'object' OR jsonb_typeof(p_checklist->'items') IS DISTINCT FROM 'array' OR jsonb_typeof(p_damage) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Inspection and damage arrays required'; END IF;
 IF jsonb_array_length(p_checklist->'items')<>8 OR (SELECT count(DISTINCT x->>'item') FROM jsonb_array_elements(p_checklist->'items') x)<>8 THEN RAISE EXCEPTION 'Eight distinct inspection items required'; END IF;
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_checklist->'items') LOOP
  IF v_item->>'item' IS NULL OR v_item->>'item' NOT IN ('exterior','interior','tires','lights','windshield','engine','accessories','documents') OR v_item->>'condition' IS NULL OR v_item->>'condition' NOT IN ('ok','minor_issue','damaged') THEN RAISE EXCEPTION 'Invalid inspection item'; END IF;
 END LOOP;
 SELECT vehicle_id INTO v_vehicle FROM public.rentals WHERE id=p_rental;
 IF NOT FOUND THEN RAISE EXCEPTION 'Rental not found'; END IF;
 PERFORM 1 FROM public.vehicles WHERE id=v_vehicle FOR UPDATE;
 SELECT * INTO r FROM public.rentals WHERE id=p_rental FOR UPDATE;
 IF r.vehicle_id IS DISTINCT FROM v_vehicle OR r.status NOT IN ('active','overdue') THEN RAISE EXCEPTION 'Only an active or overdue rental can return'; END IF;
 SELECT * INTO v_pickup FROM public.rental_pickups WHERE rental_id=r.id;
 IF NOT FOUND OR p_odometer<v_pickup.odometer_start OR p_returned_at<v_pickup.picked_up_at THEN RAISE EXCEPTION 'Return cannot precede pickup or reduce odometer'; END IF;
 SELECT * INTO v_quote FROM public.reservations WHERE id=r.reservation_id;
 SELECT * INTO v_agreement FROM public.rental_agreements WHERE id=r.agreement_id;
 SELECT * INTO fee FROM public.calculate_late_fee(r.expected_return_at,p_returned_at);
 INSERT INTO public.rental_returns(rental_id,returned_at,odometer_end,fuel_level,late_minutes,damage_found,received_by,notes) VALUES(r.id,p_returned_at,p_odometer,p_fuel,fee.chargeable_minutes,jsonb_array_length(p_damage)>0,auth.uid(),p_checklist->>'notes');
 INSERT INTO public.vehicle_inspections(rental_id,vehicle_id,inspection_type,odometer_km,fuel_level,inspected_by,inspected_at,remarks) VALUES(r.id,v_vehicle,'post_rental',p_odometer,p_fuel,auth.uid(),p_returned_at,p_checklist->>'notes') RETURNING id INTO v_inspection;
 INSERT INTO public.inspection_items(inspection_id,item,condition,remarks) SELECT v_inspection,x->>'item',x->>'condition',x->>'remarks' FROM jsonb_array_elements(p_checklist->'items') x;
 v_base:=round(v_quote.rental_days*v_agreement.agreed_daily_rate,2);
 INSERT INTO public.invoices(invoice_number,rental_id,customer_id,subtotal,total_amount,balance_due,status,issued_at,created_by) VALUES('INV-'||to_char(clock_timestamp() AT TIME ZONE 'Asia/Manila','YYYY')||'-'||lpad(nextval('public.invoice_seq')::text,6,'0'),r.id,r.customer_id,v_base,v_base,v_base,'issued',clock_timestamp(),auth.uid()) RETURNING id INTO v_invoice;
 INSERT INTO public.invoice_items(invoice_id,item_type,description,quantity,unit_price,line_total) VALUES(v_invoice,'rental','Agreed rental charges',v_quote.rental_days,v_agreement.agreed_daily_rate,v_base);
 IF fee.late_fee>0 THEN
  INSERT INTO public.penalties(rental_id,invoice_id,penalty_type,amount,status,created_by,description) VALUES(r.id,v_invoice,'late_return',fee.late_fee,'billed',auth.uid(),fee.chargeable_minutes||' chargeable minutes after 60-minute grace period') RETURNING id INTO v_penalty;
  INSERT INTO public.invoice_items(invoice_id,item_type,description,quantity,unit_price,line_total,penalty_id) VALUES(v_invoice,'penalty','Exact prorated late-return fee',1,fee.late_fee,fee.late_fee,v_penalty);
 END IF;
 FOR v_damage IN SELECT value FROM jsonb_array_elements(p_damage) LOOP
  IF jsonb_typeof(v_damage) IS DISTINCT FROM 'object' OR v_damage->>'description' IS NULL OR btrim(v_damage->>'description')='' OR v_damage->>'severity' IS NULL OR v_damage->>'severity' NOT IN ('minor','moderate','major') THEN RAISE EXCEPTION 'Invalid damage assessment'; END IF;
  v_cost:=NULLIF(v_damage->>'assessed_cost','')::numeric;
  IF v_cost<0 OR v_cost<>round(v_cost,2) THEN RAISE EXCEPTION 'Damage cost invalid'; END IF;
  v_major:=v_major OR v_damage->>'severity'='major';
  INSERT INTO public.damage_reports(report_code,rental_id,vehicle_id,inspection_id,description,severity,estimated_cost,responsible_employee,status) VALUES('DMG-'||to_char(clock_timestamp() AT TIME ZONE 'Asia/Manila','YYYY')||'-'||lpad(nextval('public.damage_report_seq')::text,6,'0'),r.id,v_vehicle,v_inspection,v_damage->>'description',v_damage->>'severity',v_cost,auth.uid(),CASE WHEN v_cost IS NULL THEN 'open' ELSE 'billed' END) RETURNING id INTO v_report;
  IF v_cost>0 THEN
   INSERT INTO public.penalties(rental_id,invoice_id,penalty_type,amount,damage_report_id,status,created_by,description) VALUES(r.id,v_invoice,'damage',v_cost,v_report,'billed',auth.uid(),v_damage->>'description') RETURNING id INTO v_penalty;
   INSERT INTO public.invoice_items(invoice_id,item_type,description,quantity,unit_price,line_total,penalty_id) VALUES(v_invoice,'damage',v_damage->>'description',1,v_cost,v_cost,v_penalty);
  END IF;
 END LOOP;
 PERFORM public.recalc_invoice(v_invoice);
 UPDATE public.rentals SET status='returned',actual_return_at=p_returned_at WHERE id=r.id;
 UPDATE public.vehicles SET odometer_km=GREATEST(odometer_km,p_odometer) WHERE id=v_vehicle;
 IF v_major THEN UPDATE public.vehicles SET status='unavailable' WHERE id=v_vehicle AND status='available'; END IF;
 RETURN v_invoice;
END $$;
REVOKE EXECUTE ON FUNCTION public.confirm_return(uuid,integer,text,jsonb,jsonb,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.confirm_return(uuid,integer,text,jsonb,jsonb,timestamptz) TO authenticated;
ALTER TABLE public.reservation_status_history ALTER COLUMN changed_by DROP NOT NULL;
CREATE FUNCTION public.expire_pending_reservations() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_hours numeric;v_count integer:=0;r record;
BEGIN
 SELECT (value #>> '{}')::numeric INTO v_hours FROM public.system_settings WHERE key='reservation_expiry_hours';
 IF v_hours IS NULL OR v_hours<=0 THEN RAISE EXCEPTION 'Expiry setting invalid'; END IF;
 FOR r IN SELECT id FROM public.reservations WHERE status='pending' AND created_at<=now()-v_hours*interval '1 hour' ORDER BY id FOR UPDATE SKIP LOCKED LOOP
  UPDATE public.reservations SET status='expired',decision_by=NULL,decision_at=clock_timestamp(),decision_reason='Automatic reservation expiry' WHERE id=r.id;
  INSERT INTO public.reservation_status_history(reservation_id,old_status,new_status,changed_by,reason) VALUES(r.id,'pending','expired',NULL,'System: automatic reservation expiry');
  v_count:=v_count+1;
 END LOOP;
 RETURN v_count;
END $$;
CREATE FUNCTION public.mark_overdue_rentals() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r record;v_count integer:=0;
BEGIN
 FOR r IN SELECT id,vehicle_id FROM public.rentals WHERE status='active' AND expected_return_at<now() ORDER BY vehicle_id,id LOOP
  PERFORM 1 FROM public.vehicles WHERE id=r.vehicle_id FOR UPDATE;
  UPDATE public.rentals SET status='overdue' WHERE id=r.id AND vehicle_id=r.vehicle_id AND status='active' AND expected_return_at<now();
  IF FOUND THEN v_count:=v_count+1; END IF;
 END LOOP;
 RETURN v_count;
END $$;
REVOKE EXECUTE ON FUNCTION public.expire_pending_reservations(),public.mark_overdue_rentals() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.expire_pending_reservations(),public.mark_overdue_rentals() TO service_role;