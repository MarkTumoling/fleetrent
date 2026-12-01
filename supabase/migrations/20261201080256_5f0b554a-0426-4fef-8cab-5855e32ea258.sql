GRANT fleetrent_maintenance_corrector TO postgres;
GRANT CREATE ON SCHEMA public TO fleetrent_maintenance_corrector;
SET LOCAL ROLE fleetrent_maintenance_corrector;
CREATE OR REPLACE FUNCTION public.correct_maintenance(p_id uuid, p_changes jsonb, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_old public.maintenance_records%ROWTYPE; v_new public.maintenance_records%ROWTYPE;
BEGIN
 IF NOT public.has_role('fleet_manager') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_reason IS NULL OR btrim(p_reason)='' OR jsonb_typeof(p_changes) IS DISTINCT FROM 'object' OR p_changes='{}'::jsonb THEN RAISE EXCEPTION 'Corrections and a reason required'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(p_changes) k WHERE k NOT IN ('title','description','service_provider','scheduled_date','started_at','completed_at','cost','odometer_km','notes')) THEN RAISE EXCEPTION 'Correction contains locked or unsupported fields'; END IF;
 SELECT * INTO v_old FROM public.maintenance_records WHERE id=p_id AND status='completed' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Completed maintenance not found'; END IF;
 SELECT * INTO v_new FROM jsonb_populate_record(v_old,p_changes);
 IF v_new.title IS NULL OR btrim(v_new.title)='' OR v_new.scheduled_date IS NULL OR v_new.completed_at IS NULL OR v_new.cost IS NULL OR v_new.cost<0 OR v_new.cost<>round(v_new.cost,2) OR v_new.odometer_km<0 OR (v_new.started_at IS NOT NULL AND v_new.completed_at<v_new.started_at) THEN RAISE EXCEPTION 'Correction details invalid'; END IF;
 UPDATE public.maintenance_records SET title=v_new.title,description=v_new.description,service_provider=v_new.service_provider,scheduled_date=v_new.scheduled_date,started_at=v_new.started_at,completed_at=v_new.completed_at,cost=v_new.cost,odometer_km=v_new.odometer_km,notes=v_new.notes WHERE id=p_id RETURNING * INTO v_new;
 INSERT INTO public.audit_logs(actor_id,action,table_name,record_id,old_data,new_data)
 VALUES(public.maintenance_correction_actor(),'UPDATE','maintenance_records',p_id::text,to_jsonb(v_old),to_jsonb(v_new)||jsonb_build_object('correction_reason',btrim(p_reason),'corrected_at',clock_timestamp()));
END $$;
RESET ROLE;
REVOKE CREATE ON SCHEMA public FROM fleetrent_maintenance_corrector;
REVOKE fleetrent_maintenance_corrector FROM postgres;