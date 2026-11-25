-- 11 RLS enablement, grants, minimum policies. Depends on 02-10.
DO $$ DECLARE t text; BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', t);
  END LOOP; END $$;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.profiles, public.user_roles, public.roles, public.system_settings, public.audit_logs TO authenticated;

CREATE POLICY profiles_self_read ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_role('administrator'));
CREATE POLICY ur_read ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role('administrator'));
CREATE POLICY roles_read ON public.roles FOR SELECT TO authenticated USING (true);
CREATE POLICY set_admin_read ON public.system_settings FOR SELECT TO authenticated
  USING (public.has_role('administrator'));
CREATE POLICY audit_admin_read ON public.audit_logs FOR SELECT TO authenticated
  USING (public.has_role('administrator'));

REVOKE UPDATE, DELETE, TRUNCATE ON public.audit_logs FROM PUBLIC, anon, authenticated;