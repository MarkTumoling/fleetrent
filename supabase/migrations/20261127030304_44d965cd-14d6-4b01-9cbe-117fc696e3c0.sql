ALTER TABLE public.invoices ADD COLUMN taxable_subtotal numeric(12,2) NOT NULL DEFAULT 0, ADD COLUMN tax_amount numeric(12,2) NOT NULL DEFAULT 0;
CREATE OR REPLACE FUNCTION public.recalc_invoice(p_invoice uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_base numeric;v_penalty numeric;v_paid numeric;v_total numeric;v_disc numeric;v_tax numeric;v_tax_rate numeric;v_max numeric;v_status text;
BEGIN
 SELECT discount_amount,status INTO v_disc,v_status FROM public.invoices WHERE id=p_invoice FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Invoice not found'; END IF;
 SELECT (value #>> '{}')::numeric INTO v_tax_rate FROM public.system_settings WHERE key='tax_rate';
 SELECT (value #>> '{}')::numeric INTO v_max FROM public.system_settings WHERE key='max_discount_percent';
 IF v_tax_rate IS NULL OR v_max IS NULL OR v_tax_rate<0 OR v_max<0 THEN RAISE EXCEPTION 'Invoice settings invalid'; END IF;
 SELECT COALESCE(sum(i.line_total) FILTER(WHERE i.item_type IN ('rental','additional') AND i.penalty_id IS NULL),0),
 COALESCE(sum(i.line_total) FILTER(WHERE (i.item_type IN ('penalty','damage') OR i.penalty_id IS NOT NULL) AND (p.id IS NULL OR p.status<>'waived')),0)
 INTO v_base,v_penalty FROM public.invoice_items i LEFT JOIN public.penalties p ON p.id=i.penalty_id WHERE i.invoice_id=p_invoice;
 IF v_disc>round(v_base*v_max/100,2) THEN RAISE EXCEPTION 'Discount exceeds configured maximum'; END IF;
 v_tax:=round((v_base-v_disc)*v_tax_rate/100,2);
 v_total:=round(v_base-v_disc+v_tax+v_penalty,2);
 SELECT COALESCE(sum(amount),0) INTO v_paid FROM public.payments WHERE invoice_id=p_invoice AND status='recorded';
 IF v_paid>v_total THEN RAISE EXCEPTION 'Adjustment requires a refund; no approved refund workflow exists'; END IF;
 UPDATE public.invoices SET subtotal=v_base,taxable_subtotal=v_base-v_disc,tax_amount=v_tax,penalty_total=v_penalty,total_amount=v_total,amount_paid=v_paid,balance_due=v_total-v_paid,
 status=CASE WHEN v_status='void' THEN 'void' WHEN v_total>0 AND v_paid=v_total THEN 'paid' WHEN v_paid>0 THEN 'partially_paid' ELSE 'issued' END WHERE id=p_invoice;
END $$;
CREATE FUNCTION public.apply_invoice_discount(p_invoice uuid,p_amount numeric,p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.has_role('finance_officer') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_amount IS NULL OR p_amount<0 OR p_amount<>round(p_amount,2) OR p_reason IS NULL OR btrim(p_reason)='' THEN RAISE EXCEPTION 'Valid discount and approval reason required'; END IF;
 PERFORM 1 FROM public.invoices WHERE id=p_invoice AND status IN ('issued','partially_paid') FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Invoice not adjustable'; END IF;
 UPDATE public.invoices SET discount_amount=p_amount WHERE id=p_invoice;
 PERFORM public.recalc_invoice(p_invoice);
 INSERT INTO public.audit_logs(actor_id,action,table_name,record_id,new_data) VALUES(auth.uid(),'UPDATE','invoices',p_invoice::text,jsonb_build_object('discount_approval_reason',btrim(p_reason),'amount',p_amount));
END $$;
CREATE FUNCTION public.waive_penalty(p_id uuid,p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_invoice uuid;p public.penalties%ROWTYPE;
BEGIN
 IF NOT public.has_role('finance_officer') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_reason IS NULL OR btrim(p_reason)='' THEN RAISE EXCEPTION 'Waiver reason required'; END IF;
 SELECT invoice_id INTO v_invoice FROM public.penalties WHERE id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Penalty not found'; END IF;
 IF v_invoice IS NOT NULL THEN PERFORM 1 FROM public.invoices WHERE id=v_invoice AND status<>'void' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Invoice not adjustable'; END IF; END IF;
 SELECT * INTO p FROM public.penalties WHERE id=p_id FOR UPDATE;
 IF p.invoice_id IS DISTINCT FROM v_invoice OR p.status='waived' THEN RAISE EXCEPTION 'Penalty changed or already waived'; END IF;
 UPDATE public.penalties SET status='waived',waived_by=auth.uid(),waive_reason=btrim(p_reason) WHERE id=p_id;
 IF v_invoice IS NOT NULL THEN PERFORM public.recalc_invoice(v_invoice); END IF;
END $$;
CREATE FUNCTION public.record_login_outcome(p_email text,p_success boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_email text:=lower(btrim(p_email));v_now timestamptz:=clock_timestamp();v_last_success timestamptz;v_failures integer;v_user uuid;
BEGIN
 IF v_email IS NULL OR v_email='' OR length(v_email)>255 OR p_success IS NULL THEN RAISE EXCEPTION 'Invalid login outcome'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(v_email,74125));
 INSERT INTO public.login_attempts(email,success,attempted_at) VALUES(v_email,p_success,v_now);
 SELECT id INTO v_user FROM public.profiles WHERE lower(email)=v_email;
 INSERT INTO public.audit_logs(actor_id,action,table_name,record_id,new_data) VALUES(v_user,'LOGIN','login_attempts',NULL,jsonb_build_object('success',p_success));
 IF p_success THEN
   DELETE FROM public.account_lockouts WHERE email=v_email;
   UPDATE public.profiles SET last_login_at=v_now WHERE id=v_user;
   RETURN;
 END IF;
 SELECT max(attempted_at) INTO v_last_success FROM public.login_attempts WHERE email=v_email AND success;
 SELECT count(*) INTO v_failures FROM public.login_attempts WHERE email=v_email AND NOT success AND attempted_at>v_now-interval '15 minutes' AND (v_last_success IS NULL OR attempted_at>v_last_success);
 IF v_failures >= (SELECT (value #>> '{}')::integer FROM public.system_settings WHERE key='lockout_threshold') THEN
   INSERT INTO public.account_lockouts(email,locked_until,reason) VALUES(v_email,v_now+interval '15 minutes','Five failures within 15 minutes')
   ON CONFLICT(email) DO UPDATE SET locked_until=EXCLUDED.locked_until,reason=EXCLUDED.reason WHERE public.account_lockouts.locked_until<=v_now;
 END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.recalc_invoice(uuid),public.record_login_outcome(text,boolean),public.apply_invoice_discount(uuid,numeric,text),public.waive_penalty(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_login_outcome(text,boolean),public.recalc_invoice(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.apply_invoice_discount(uuid,numeric,text),public.waive_penalty(uuid,text) TO authenticated;
CREATE INDEX login_attempts_account_window_idx ON public.login_attempts(email,attempted_at DESC);