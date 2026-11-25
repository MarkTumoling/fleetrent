-- 07 Role helpers + user profile creation trigger. Depends on 02.
CREATE OR REPLACE FUNCTION public.has_role(_role text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid() AND r.code = _role AND p.status = 'active');
$$;
CREATE OR REPLACE FUNCTION public.has_any_role(_roles text[]) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid() AND r.code = ANY(_roles) AND p.status = 'active');
$$;
CREATE OR REPLACE FUNCTION public.my_customer_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.customers WHERE profile_id = auth.uid();
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(text), public.has_any_role(text[]), public.my_customer_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(text), public.has_any_role(text[]), public.my_customer_id() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_name text;
BEGIN
  v_name := left(btrim(COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))), 120);
  IF char_length(v_name) < 2 THEN v_name := 'New user'; END IF;
  INSERT INTO public.profiles(id, email, full_name, status) VALUES (NEW.id, NEW.email, v_name, 'pending');
  INSERT INTO public.user_roles(user_id, role_id) SELECT NEW.id, id FROM public.roles WHERE code = 'customer';
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.prevent_profile_privilege() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated','anon') AND NOT public.has_role('administrator') THEN
    IF NEW.status IS DISTINCT FROM OLD.status OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
       OR NEW.approved_at IS DISTINCT FROM OLD.approved_at OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Only administrators can change status or approval fields' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.prevent_profile_privilege() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_profiles_privilege BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_privilege();