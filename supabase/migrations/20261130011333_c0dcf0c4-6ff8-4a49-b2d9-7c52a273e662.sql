GRANT USAGE ON SCHEMA auth TO fleetrent_maintenance_corrector;
CREATE OR REPLACE FUNCTION public.protect_vehicle_status() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.status IS DISTINCT FROM OLD.status THEN
  IF current_user IN ('authenticated','anon') THEN
   IF NOT public.has_role('fleet_manager') THEN RAISE EXCEPTION 'Only Fleet Managers or approved functions may change status' USING ERRCODE='42501'; END IF;
   IF NEW.status NOT IN ('available','unavailable','retired') THEN RAISE EXCEPTION 'Operational vehicle status requires a lifecycle function' USING ERRCODE='42501'; END IF;
   IF OLD.status='retired' AND NEW.status<>'retired' THEN RAISE EXCEPTION 'Retirement cannot be undone'; END IF;
  END IF;
  IF EXISTS(SELECT 1 FROM public.rentals WHERE vehicle_id=OLD.id AND status IN ('active','overdue')) AND NEW.status<>'rented' THEN RAISE EXCEPTION 'Cannot override active rental state' USING ERRCODE='23514'; END IF;
  IF EXISTS(SELECT 1 FROM public.maintenance_records WHERE vehicle_id=OLD.id AND status='in_progress') AND NEW.status NOT IN ('maintenance','unavailable','retired') THEN RAISE EXCEPTION 'Cannot clear in-progress maintenance' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.record_login_outcome(p_email text,p_success boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_email text:=lower(btrim(p_email));v_now timestamptz:=clock_timestamp();v_last_success timestamptz;v_last_unlock timestamptz;v_failures integer;v_user uuid;
BEGIN
 IF v_email IS NULL OR v_email='' OR length(v_email)>255 OR p_success IS NULL THEN RAISE EXCEPTION 'Invalid login outcome'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(v_email,74125));
 INSERT INTO public.login_attempts(email,success,attempted_at) VALUES(v_email,p_success,v_now);
 SELECT id INTO v_user FROM public.profiles WHERE lower(email)=v_email;
 INSERT INTO public.audit_logs(actor_id,action,table_name,record_id,new_data) VALUES(v_user,'LOGIN','login_attempts',NULL,jsonb_build_object('success',p_success));
 IF p_success THEN DELETE FROM public.account_lockouts WHERE email=v_email; UPDATE public.profiles SET last_login_at=v_now WHERE id=v_user; RETURN; END IF;
 SELECT max(attempted_at) INTO v_last_success FROM public.login_attempts WHERE email=v_email AND success;
 SELECT locked_until INTO v_last_unlock FROM public.account_lockouts WHERE email=v_email;
 SELECT count(*) INTO v_failures FROM public.login_attempts WHERE email=v_email AND NOT success AND attempted_at>GREATEST(v_now-interval '15 minutes',COALESCE(v_last_success,'-infinity'::timestamptz),COALESCE(v_last_unlock,'-infinity'::timestamptz));
 IF v_failures >= (SELECT (value #>> '{}')::integer FROM public.system_settings WHERE key='lockout_threshold') THEN
  INSERT INTO public.account_lockouts(email,locked_until,reason) VALUES(v_email,v_now+interval '15 minutes','Five failures within 15 minutes') ON CONFLICT(email) DO UPDATE SET locked_until=EXCLUDED.locked_until,reason=EXCLUDED.reason WHERE public.account_lockouts.locked_until<=v_now;
 END IF;
END $$;