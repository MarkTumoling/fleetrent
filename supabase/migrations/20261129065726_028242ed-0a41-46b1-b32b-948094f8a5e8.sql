CREATE FUNCTION public.calculate_invoice_amounts(p_base numeric,p_discount numeric,p_penalties numeric,p_paid numeric DEFAULT 0)
RETURNS TABLE(taxable_subtotal numeric,tax_amount numeric,total_amount numeric,balance_due numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_rate numeric;v_max numeric;v_taxable numeric;v_tax numeric;v_total numeric;
BEGIN
 SELECT (value #>> '{}')::numeric INTO v_rate FROM public.system_settings WHERE key='tax_rate';
 SELECT (value #>> '{}')::numeric INTO v_max FROM public.system_settings WHERE key='max_discount_percent';
 IF p_base IS NULL OR p_discount IS NULL OR p_penalties IS NULL OR p_paid IS NULL OR LEAST(p_base,p_discount,p_penalties,p_paid)<0 OR v_rate IS NULL OR v_max IS NULL THEN RAISE EXCEPTION 'Invalid invoice values'; END IF;
 IF p_discount>round(p_base*v_max/100,2) THEN RAISE EXCEPTION 'Discount exceeds configured maximum' USING ERRCODE='23514'; END IF;
 v_taxable:=p_base-p_discount;v_tax:=round(v_taxable*v_rate/100,2);v_total:=round(v_taxable+v_tax+p_penalties,2);
 IF p_paid>v_total THEN RAISE EXCEPTION 'Adjustment requires an approved refund workflow'; END IF;
 RETURN QUERY SELECT v_taxable,v_tax,v_total,v_total-p_paid;
END $$;
REVOKE EXECUTE ON FUNCTION public.calculate_invoice_amounts(numeric,numeric,numeric,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_invoice_amounts(numeric,numeric,numeric,numeric) TO service_role;
CREATE OR REPLACE FUNCTION public.recalc_invoice(p_invoice uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_base numeric;v_penalty numeric;v_paid numeric;v_disc numeric;v_status text;q record;
BEGIN
 SELECT discount_amount,status INTO v_disc,v_status FROM public.invoices WHERE id=p_invoice FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Invoice not found'; END IF;
 SELECT COALESCE(sum(i.line_total) FILTER(WHERE i.item_type IN ('rental','additional') AND i.penalty_id IS NULL),0),COALESCE(sum(i.line_total) FILTER(WHERE (i.item_type IN ('penalty','damage') OR i.penalty_id IS NOT NULL) AND (p.id IS NULL OR p.status<>'waived')),0) INTO v_base,v_penalty FROM public.invoice_items i LEFT JOIN public.penalties p ON p.id=i.penalty_id WHERE i.invoice_id=p_invoice;
 SELECT COALESCE(sum(amount),0) INTO v_paid FROM public.payments WHERE invoice_id=p_invoice AND status='recorded';
 SELECT * INTO q FROM public.calculate_invoice_amounts(v_base,v_disc,v_penalty,v_paid);
 UPDATE public.invoices SET subtotal=v_base,taxable_subtotal=q.taxable_subtotal,tax_amount=q.tax_amount,penalty_total=v_penalty,total_amount=q.total_amount,amount_paid=v_paid,balance_due=q.balance_due,status=CASE WHEN v_status='void' THEN 'void' WHEN q.total_amount>0 AND v_paid=q.total_amount THEN 'paid' WHEN v_paid>0 THEN 'partially_paid' ELSE 'issued' END WHERE id=p_invoice;
END $$;
CREATE OR REPLACE FUNCTION public.approve_reservation(p_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.reservations%ROWTYPE;v_vehicle uuid;
BEGIN
 IF NOT public.has_role('rental_officer') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 SELECT vehicle_id INTO v_vehicle FROM public.reservations WHERE id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Reservation not found'; END IF;
 PERFORM 1 FROM public.vehicles WHERE id=v_vehicle FOR UPDATE;
 SELECT * INTO r FROM public.reservations WHERE id=p_id FOR UPDATE;
 IF r.vehicle_id IS DISTINCT FROM v_vehicle OR r.status<>'pending' THEN RAISE EXCEPTION 'Only pending unchanged reservations can be approved'; END IF;
 IF r.created_by=auth.uid() AND r.source='online' THEN RAISE EXCEPTION 'Self-approval is not allowed'; END IF;
 PERFORM public.validate_rental_period(r.pickup_at,r.return_at);
 IF NOT public.is_vehicle_available(r.vehicle_id,r.pickup_at,r.return_at,r.id) THEN RAISE EXCEPTION 'Vehicle no longer available'; END IF;
 UPDATE public.reservations SET status='approved',decision_by=auth.uid(),decision_at=now() WHERE id=p_id;
 INSERT INTO public.reservation_status_history(reservation_id,old_status,new_status,changed_by) VALUES(p_id,'pending','approved',auth.uid());
END $$;
CREATE OR REPLACE FUNCTION public.calculate_quote(p_vehicle uuid,p_pickup timestamptz,p_return timestamptz) RETURNS TABLE(rental_days integer,daily_rate numeric,subtotal numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_rate numeric;v_days integer;
BEGIN
 IF NOT public.has_any_role(ARRAY['customer','rental_officer','fleet_manager','mechanic','finance_officer','administrator']) THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 PERFORM public.validate_rental_period(p_pickup,p_return);
 SELECT v.daily_rate INTO v_rate FROM public.vehicles v WHERE v.id=p_vehicle AND v.status<>'retired';
 IF v_rate IS NULL THEN RAISE EXCEPTION 'Vehicle not found'; END IF;
 v_days:=ceil(extract(epoch FROM(p_return-p_pickup))/86400)::integer;
 RETURN QUERY SELECT v_days,v_rate,round(v_days*v_rate,2);
END $$;
CREATE OR REPLACE FUNCTION public.is_vehicle_available(p_vehicle uuid,p_pickup timestamptz,p_return timestamptz,p_exclude uuid DEFAULT NULL) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.has_any_role(ARRAY['customer','rental_officer','fleet_manager','mechanic','finance_officer','administrator']) THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 PERFORM public.validate_rental_period(p_pickup,p_return);
 RETURN EXISTS(SELECT 1 FROM public.vehicles v WHERE v.id=p_vehicle AND v.status NOT IN ('unavailable','retired','maintenance'))
 AND NOT EXISTS(SELECT 1 FROM public.rentals r WHERE r.vehicle_id=p_vehicle AND r.status IN ('active','overdue'))
 AND NOT EXISTS(SELECT 1 FROM public.maintenance_records m WHERE m.vehicle_id=p_vehicle AND m.status IN ('approved','in_progress') AND daterange(m.scheduled_date,COALESCE(m.completed_at::date,m.scheduled_date)+1) && daterange((p_pickup AT TIME ZONE 'Asia/Manila')::date,(p_return AT TIME ZONE 'Asia/Manila')::date+1))
 AND NOT EXISTS(SELECT 1 FROM public.reservations x WHERE x.vehicle_id=p_vehicle AND x.status IN ('approved','converted') AND(p_exclude IS NULL OR x.id<>p_exclude) AND tstzrange(x.pickup_at,x.return_at,'[)') && tstzrange(p_pickup,p_return,'[)'));
END $$;
CREATE FUNCTION public.list_masked_customers(p_search text DEFAULT '',p_page integer DEFAULT 0,p_size integer DEFAULT 25) RETURNS TABLE(id uuid,customer_code text,full_name text,verification_status text,id_last_four text,license_last_four text,total_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.has_any_role(ARRAY['fleet_manager','finance_officer','administrator']) THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_page IS NULL OR p_page<0 OR p_page>100000 OR p_size IS NULL OR p_size<1 OR p_size>100 OR length(p_search)>120 THEN RAISE EXCEPTION 'Invalid pagination/search'; END IF;
 RETURN QUERY SELECT c.id,c.customer_code,c.first_name||' '||c.last_name,c.verification_status,right(c.id_number,4),right(c.license_number,4),count(*) OVER() FROM public.customers c WHERE c.first_name||' '||c.last_name ILIKE '%'||COALESCE(p_search,'')||'%' ORDER BY c.last_name,c.first_name,c.id OFFSET p_page*p_size LIMIT p_size;
END $$;
REVOKE EXECUTE ON FUNCTION public.list_masked_customers(text,integer,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.list_masked_customers(text,integer,integer) TO authenticated;