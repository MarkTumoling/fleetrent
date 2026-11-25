-- 06 History mutation protection. Depends on 03, 05.
CREATE OR REPLACE FUNCTION public.block_history_mutation() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION '% is insert-only; % is not allowed', TG_TABLE_NAME, TG_OP USING ERRCODE = '42501';
END $$;

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['audit_logs','vehicle_status_history','reservation_status_history','maintenance_history'] LOOP
    EXECUTE format('CREATE TRIGGER trg_%s_immutable BEFORE UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.block_history_mutation()', t, t);
    EXECUTE format('CREATE TRIGGER trg_%s_no_truncate BEFORE TRUNCATE ON public.%I FOR EACH STATEMENT EXECUTE FUNCTION public.block_history_mutation()', t, t);
    EXECUTE format('REVOKE UPDATE, DELETE, TRUNCATE ON public.%I FROM PUBLIC, anon, authenticated', t);
  END LOOP; END $$;

CREATE OR REPLACE FUNCTION public.lock_completed_rental() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status = 'completed' THEN
    RAISE EXCEPTION 'Completed rentals cannot be changed' USING ERRCODE = '42501';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;
CREATE TRIGGER trg_rentals_lock BEFORE UPDATE OR DELETE ON public.rentals FOR EACH ROW EXECUTE FUNCTION public.lock_completed_rental();

-- Updates to completed maintenance are only allowed from trusted SECURITY DEFINER functions
-- (current_user is then the function owner, never a client-settable value).
CREATE OR REPLACE FUNCTION public.lock_completed_maintenance() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status = 'completed' THEN
    IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Completed maintenance cannot be deleted' USING ERRCODE = '42501'; END IF;
    IF current_user IN ('authenticated','anon') THEN
      RAISE EXCEPTION 'Completed maintenance can only be corrected through approved functions' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;
CREATE TRIGGER trg_maintenance_lock BEFORE UPDATE OR DELETE ON public.maintenance_records FOR EACH ROW EXECUTE FUNCTION public.lock_completed_maintenance();

REVOKE EXECUTE ON FUNCTION public.block_history_mutation(), public.lock_completed_rental(), public.lock_completed_maintenance() FROM PUBLIC, anon, authenticated;