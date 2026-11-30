CREATE FUNCTION public.maintenance_correction_actor() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT auth.uid(); $$;
REVOKE EXECUTE ON FUNCTION public.maintenance_correction_actor() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.maintenance_correction_actor() TO authenticated,fleetrent_maintenance_corrector;
GRANT fleetrent_maintenance_corrector TO postgres;
GRANT CREATE ON SCHEMA public TO fleetrent_maintenance_corrector;
DO $$ DECLARE definition text; BEGIN SELECT pg_get_functiondef('public.correct_maintenance(uuid,jsonb,text)'::regprocedure) INTO definition; EXECUTE replace(definition,'auth.uid()','public.maintenance_correction_actor()'); END $$;
REVOKE CREATE ON SCHEMA public FROM fleetrent_maintenance_corrector;
REVOKE fleetrent_maintenance_corrector FROM postgres;
ALTER POLICY maintenance_corrector_audit ON public.audit_logs WITH CHECK(actor_id=public.maintenance_correction_actor() AND action='UPDATE' AND table_name='maintenance_records' AND public.has_role('fleet_manager'));