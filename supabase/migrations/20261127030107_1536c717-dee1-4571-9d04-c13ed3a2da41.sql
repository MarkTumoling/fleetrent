CREATE OR REPLACE FUNCTION public.recalc_invoice(p_invoice uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_sub numeric;v_paid numeric;v_total numeric;v_disc numeric;v_penalty numeric;v_status text;
BEGIN
 SELECT discount_amount,status INTO v_disc,v_status FROM public.invoices WHERE id=p_invoice FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Invoice not found'; END IF;
 SELECT COALESCE(sum(line_total) FILTER(WHERE item_type<>'discount'),0),COALESCE(sum(line_total) FILTER(WHERE penalty_id IS NOT NULL),0) INTO v_sub,v_penalty FROM public.invoice_items WHERE invoice_id=p_invoice;
 SELECT COALESCE(sum(amount),0) INTO v_paid FROM public.payments WHERE invoice_id=p_invoice AND status='recorded';
 IF v_disc>v_sub THEN RAISE EXCEPTION 'Discount exceeds revised subtotal'; END IF;
 v_total:=round(v_sub-v_disc,2);
 IF v_paid>v_total THEN RAISE EXCEPTION 'Adjustment would require a refund; refund policy must be resolved first'; END IF;
 UPDATE public.invoices SET subtotal=v_sub,penalty_total=v_penalty,total_amount=v_total,amount_paid=v_paid,balance_due=v_total-v_paid,status=CASE WHEN v_status='void' THEN 'void' WHEN v_total>0 AND v_paid=v_total THEN 'paid' WHEN v_paid>0 THEN 'partially_paid' ELSE 'issued' END WHERE id=p_invoice;
END $$;
REVOKE EXECUTE ON FUNCTION public.recalc_invoice(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.recalc_invoice(uuid) TO service_role;
CREATE FUNCTION public.void_payment(p_id uuid,p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_invoice uuid;p public.payments%ROWTYPE;
BEGIN
 IF NOT public.has_role('finance_officer') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_reason IS NULL OR btrim(p_reason)='' THEN RAISE EXCEPTION 'A void reason is required'; END IF;
 SELECT invoice_id INTO v_invoice FROM public.payments WHERE id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
 PERFORM 1 FROM public.invoices WHERE id=v_invoice FOR UPDATE;
 SELECT * INTO p FROM public.payments WHERE id=p_id FOR UPDATE;
 IF p.invoice_id IS DISTINCT FROM v_invoice OR p.status<>'recorded' THEN RAISE EXCEPTION 'Only a recorded payment can be voided'; END IF;
 UPDATE public.payments SET status='voided',void_reason=btrim(p_reason),voided_by=auth.uid(),voided_at=clock_timestamp() WHERE id=p_id;
 PERFORM public.recalc_invoice(v_invoice);
END $$;
REVOKE EXECUTE ON FUNCTION public.void_payment(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.void_payment(uuid,text) TO authenticated;