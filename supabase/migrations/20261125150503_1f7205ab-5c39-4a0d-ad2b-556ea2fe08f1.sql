DROP POLICY IF EXISTS roles_read ON public.roles;
CREATE POLICY roles_read ON public.roles FOR SELECT TO authenticated
  USING (public.has_role('administrator')
         OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.role_id = roles.id AND ur.user_id = auth.uid()));