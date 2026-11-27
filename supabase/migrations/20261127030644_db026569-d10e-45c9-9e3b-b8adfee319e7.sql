ALTER TABLE public.maintenance_records ADD COLUMN notes text;
CREATE ROLE fleetrent_maintenance_corrector NOLOGIN NOINHERIT;
GRANT USAGE ON SCHEMA public TO fleetrent_maintenance_corrector;
GRANT SELECT ON public.maintenance_records TO fleetrent_maintenance_corrector;
GRANT UPDATE(title,description,service_provider,scheduled_date,started_at,completed_at,cost,odometer_km,notes) ON public.maintenance_records TO fleetrent_maintenance_corrector;
GRANT INSERT ON public.audit_logs TO fleetrent_maintenance_corrector;
GRANT USAGE ON SEQUENCE public.audit_logs_id_seq TO fleetrent_maintenance_corrector;
GRANT EXECUTE ON FUNCTION public.has_role(text) TO fleetrent_maintenance_corrector;
CREATE POLICY maintenance_corrector_read ON public.maintenance_records FOR SELECT TO fleetrent_maintenance_corrector USING(status='completed' AND public.has_role('fleet_manager'));
CREATE POLICY maintenance_corrector_update ON public.maintenance_records FOR UPDATE TO fleetrent_maintenance_corrector USING(status='completed' AND public.has_role('fleet_manager')) WITH CHECK(status='completed' AND public.has_role('fleet_manager'));
CREATE POLICY maintenance_corrector_audit ON public.audit_logs FOR INSERT TO fleetrent_maintenance_corrector WITH CHECK(actor_id=auth.uid() AND action='UPDATE' AND table_name='maintenance_records' AND public.has_role('fleet_manager'));
CREATE OR REPLACE FUNCTION public.lock_completed_maintenance() RETURNS trigger
LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF OLD.status='completed' THEN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Completed maintenance cannot be deleted' USING ERRCODE='42501'; END IF;
  IF current_user<>'fleetrent_maintenance_corrector' THEN RAISE EXCEPTION 'Completed maintenance requires the approved correction function' USING ERRCODE='42501'; END IF;
  IF NEW.vehicle_id IS DISTINCT FROM OLD.vehicle_id OR NEW.maintenance_type IS DISTINCT FROM OLD.maintenance_type OR NEW.assigned_mechanic IS DISTINCT FROM OLD.assigned_mechanic OR NEW.schedule_id IS DISTINCT FROM OLD.schedule_id OR NEW.status IS DISTINCT FROM OLD.status THEN RAISE EXCEPTION 'Locked maintenance fields cannot change' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN COALESCE(NEW,OLD);
END $$;
CREATE FUNCTION public.correct_maintenance(p_id uuid,p_changes jsonb,p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_old public.maintenance_records%ROWTYPE;v_new public.maintenance_records%ROWTYPE;
BEGIN
 IF NOT public.has_role('fleet_manager') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_reason IS NULL OR btrim(p_reason)='' OR jsonb_typeof(p_changes) IS DISTINCT FROM 'object' OR p_changes='{}'::jsonb THEN RAISE EXCEPTION 'Corrections and a reason required'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(p_changes) k WHERE k NOT IN ('title','description','service_provider','scheduled_date','started_at','completed_at','cost','odometer_km','notes')) THEN RAISE EXCEPTION 'Correction contains locked or unsupported fields'; END IF;
 SELECT * INTO v_old FROM public.maintenance_records WHERE id=p_id AND status='completed' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Completed maintenance not found'; END IF;
 SELECT * INTO v_new FROM jsonb_populate_record(v_old,p_changes);
 IF v_new.title IS NULL OR btrim(v_new.title)='' OR v_new.scheduled_date IS NULL OR v_new.completed_at IS NULL OR v_new.cost IS NULL OR v_new.cost<0 OR v_new.cost<>round(v_new.cost,2) OR v_new.odometer_km<0 OR (v_new.started_at IS NOT NULL AND v_new.completed_at<v_new.started_at) THEN RAISE EXCEPTION 'Correction details invalid'; END IF;
 UPDATE public.maintenance_records SET title=v_new.title,description=v_new.description,service_provider=v_new.service_provider,scheduled_date=v_new.scheduled_date,started_at=v_new.started_at,completed_at=v_new.completed_at,cost=v_new.cost,odometer_km=v_new.odometer_km,notes=v_new.notes WHERE id=p_id;
 INSERT INTO public.audit_logs(actor_id,action,table_name,record_id,old_data,new_data)
 VALUES(auth.uid(),'UPDATE','maintenance_records',p_id::text,to_jsonb(v_old),to_jsonb(v_new)||jsonb_build_object('correction_reason',btrim(p_reason),'corrected_at',clock_timestamp()));
END $$;
GRANT fleetrent_maintenance_corrector TO postgres;
GRANT CREATE ON SCHEMA public TO fleetrent_maintenance_corrector;
ALTER FUNCTION public.correct_maintenance(uuid,jsonb,text) OWNER TO fleetrent_maintenance_corrector;
REVOKE CREATE ON SCHEMA public FROM fleetrent_maintenance_corrector;
REVOKE fleetrent_maintenance_corrector FROM postgres;
REVOKE EXECUTE ON FUNCTION public.correct_maintenance(uuid,jsonb,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.correct_maintenance(uuid,jsonb,text) TO authenticated;
CREATE FUNCTION public.complete_maintenance(p_id uuid,p_cost numeric,p_notes text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE m public.maintenance_records%ROWTYPE;v_vehicle uuid;v_now timestamptz:=clock_timestamp();
BEGIN
 IF NOT public.has_any_role(ARRAY['fleet_manager','mechanic']) THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_cost IS NULL OR p_cost<0 OR p_cost<>round(p_cost,2) THEN RAISE EXCEPTION 'Valid cost required'; END IF;
 SELECT vehicle_id INTO v_vehicle FROM public.maintenance_records WHERE id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Maintenance not found'; END IF;
 PERFORM 1 FROM public.vehicles WHERE id=v_vehicle FOR UPDATE;
 SELECT * INTO m FROM public.maintenance_records WHERE id=p_id FOR UPDATE;
 IF m.vehicle_id IS DISTINCT FROM v_vehicle OR m.status<>'in_progress' THEN RAISE EXCEPTION 'Only in-progress maintenance can complete'; END IF;
 IF NOT public.has_role('fleet_manager') AND m.assigned_mechanic IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Not assigned to this mechanic' USING ERRCODE='42501'; END IF;
 UPDATE public.maintenance_records SET status='completed',cost=p_cost,completed_at=v_now,notes=p_notes WHERE id=p_id;
 IF m.schedule_id IS NOT NULL THEN UPDATE public.maintenance_schedules SET last_done_at=v_now,last_done_km=m.odometer_km,next_due_date=CASE WHEN interval_days IS NOT NULL THEN (v_now AT TIME ZONE 'Asia/Manila')::date+interval_days ELSE NULL END WHERE id=m.schedule_id AND vehicle_id=v_vehicle; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.complete_maintenance(uuid,numeric,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.complete_maintenance(uuid,numeric,text) TO authenticated;