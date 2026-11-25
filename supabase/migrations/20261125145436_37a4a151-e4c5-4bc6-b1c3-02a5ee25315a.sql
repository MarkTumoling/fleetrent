-- 05 updated_at, audit and validation triggers. Depends on 02-04.
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','customers','vehicles','reservations','rentals','invoices','maintenance_records','system_settings'] LOOP
    EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t, t);
  END LOOP; END $$;

CREATE OR REPLACE FUNCTION public.audit_row_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE j jsonb := to_jsonb(COALESCE(NEW, OLD));
BEGIN
  INSERT INTO public.audit_logs(actor_id, action, table_name, record_id, old_data, new_data)
  VALUES (auth.uid(), TG_OP, TG_TABLE_NAME,
          COALESCE(j->>'id', j->>'key', (j->>'user_id') || ':' || (j->>'role_id')),
          CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END,
          CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END);
  RETURN COALESCE(NEW, OLD);
END $$;
REVOKE EXECUTE ON FUNCTION public.audit_row_change() FROM PUBLIC, anon, authenticated;

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['vehicles','customers','reservations','rentals','invoices','payments','penalties','maintenance_records','profiles','user_roles','system_settings'] LOOP
    EXECUTE format('CREATE TRIGGER trg_%s_audit AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.audit_row_change()', t, t);
  END LOOP; END $$;

-- Date-dependent rules (CHECK must be immutable, so these are triggers).
CREATE OR REPLACE FUNCTION public.validate_customer() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.birth_date > (current_date - interval '18 years')::date THEN
    RAISE EXCEPTION 'Customer must be at least 18 years old' USING ERRCODE = '23514';
  END IF;
  IF NEW.verification_status = 'verified' AND (TG_OP = 'INSERT' OR OLD.verification_status IS DISTINCT FROM 'verified')
     AND NEW.license_expiry <= current_date THEN
    RAISE EXCEPTION 'License must not be expired at verification' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_customers_validate BEFORE INSERT OR UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.validate_customer();

CREATE OR REPLACE FUNCTION public.validate_vehicle_year() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.year > extract(year FROM now())::int + 1 THEN
    RAISE EXCEPTION 'Vehicle year cannot be later than next year' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_vehicles_year BEFORE INSERT OR UPDATE OF year ON public.vehicles FOR EACH ROW EXECUTE FUNCTION public.validate_vehicle_year();

CREATE OR REPLACE FUNCTION public.validate_return_odometer() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_start int;
BEGIN
  SELECT odometer_start INTO v_start FROM public.rental_pickups WHERE rental_id = NEW.rental_id;
  IF v_start IS NOT NULL AND NEW.odometer_end < v_start THEN
    RAISE EXCEPTION 'Return odometer cannot be below pickup odometer' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_rental_returns_odometer BEFORE INSERT OR UPDATE ON public.rental_returns FOR EACH ROW EXECUTE FUNCTION public.validate_return_odometer();

REVOKE EXECUTE ON FUNCTION public.validate_customer(), public.validate_vehicle_year(), public.validate_return_odometer() FROM PUBLIC, anon, authenticated;