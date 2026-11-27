GRANT fleetrent_maintenance_corrector TO postgres;
SET ROLE fleetrent_maintenance_corrector;
REVOKE EXECUTE ON FUNCTION public.correct_maintenance(uuid,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.correct_maintenance(uuid,jsonb,text) TO authenticated;
RESET ROLE;
REVOKE fleetrent_maintenance_corrector FROM postgres;
ALTER POLICY maintenance_corrector_audit ON public.audit_logs WITH CHECK(actor_id=(SELECT auth.uid()) AND action='UPDATE' AND table_name='maintenance_records' AND (SELECT public.has_role('fleet_manager')));