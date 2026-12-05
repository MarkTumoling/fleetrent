DO $m1$
DECLARE f text; v_owner text; v_cfg text[]; v_def boolean; v_expected text;
 fns text[] := ARRAY[
 'public.apply_invoice_discount(uuid,numeric,text)','public.approve_reservation(uuid)',
 'public.calculate_quote(uuid,timestamptz,timestamptz)','public.cancel_reservation(uuid,text)',
 'public.complete_maintenance(uuid,numeric,text)','public.confirm_pickup(uuid,integer,text,jsonb)',
 'public.confirm_return(uuid,integer,text,jsonb,jsonb,timestamptz)','public.correct_maintenance(uuid,jsonb,text)',
 'public.create_reservation(uuid,uuid,timestamptz,timestamptz,text)','public.has_any_role(text[])',
 'public.has_role(text)','public.is_vehicle_available(uuid,timestamptz,timestamptz,uuid)',
 'public.list_masked_customers(text,integer,integer)','public.my_customer_id()',
 'public.record_payment(uuid,numeric,text,text,timestamptz)','public.reject_reservation(uuid,text)',
 'public.set_vehicle_availability(uuid,text,text)','public.system_check()',
 'public.void_payment(uuid,text)','public.waive_penalty(uuid,text)'];
BEGIN
 FOREACH f IN ARRAY fns LOOP
  SELECT pg_get_userbyid(proowner), proconfig, prosecdef INTO v_owner, v_cfg, v_def FROM pg_proc WHERE oid = f::regprocedure;
  v_expected := 'postgres';
  IF f LIKE 'public.correct_maintenance%' THEN v_expected := 'fleetrent_maintenance_corrector'; END IF;
  IF NOT v_def OR v_cfg IS DISTINCT FROM ARRAY['search_path=public'] OR v_owner <> v_expected THEN
   RAISE EXCEPTION 'Live definition differs from review for %', f;
  END IF;
  IF v_expected = 'postgres' THEN
   EXECUTE format('ALTER FUNCTION %s SET search_path = pg_catalog, public, pg_temp', f);
  END IF;
 END LOOP;
END
$m1$;
GRANT fleetrent_maintenance_corrector TO postgres;
SET LOCAL ROLE fleetrent_maintenance_corrector;
ALTER FUNCTION public.correct_maintenance(uuid,jsonb,text) SET search_path = pg_catalog, public, pg_temp;
RESET ROLE;
REVOKE fleetrent_maintenance_corrector FROM postgres;