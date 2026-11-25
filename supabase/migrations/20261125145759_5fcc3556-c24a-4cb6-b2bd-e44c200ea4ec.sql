-- 08 Vehicle status sync + history logging. Depends on 03, 06, 07.
CREATE OR REPLACE FUNCTION public.protect_vehicle_status() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND current_user IN ('authenticated','anon')
     AND NOT public.has_role('fleet_manager') THEN
    RAISE EXCEPTION 'Vehicle status can only be changed by a Fleet Manager or an approved function' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_vehicles_protect_status BEFORE UPDATE OF status ON public.vehicles FOR EACH ROW EXECUTE FUNCTION public.protect_vehicle_status();

CREATE OR REPLACE FUNCTION public.log_vehicle_status() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.vehicle_status_history(vehicle_id, old_status, new_status, changed_by)
    VALUES (NEW.id, OLD.status, NEW.status, auth.uid());
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_vehicles_log_status AFTER UPDATE OF status ON public.vehicles FOR EACH ROW EXECUTE FUNCTION public.log_vehicle_status();

CREATE OR REPLACE FUNCTION public.sync_vehicle_status_rental() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  IF NEW.status IN ('active','overdue') THEN
    UPDATE public.vehicles SET status = 'rented' WHERE id = NEW.vehicle_id AND status NOT IN ('rented','retired');
  ELSIF NEW.status IN ('returned','cancelled') THEN
    UPDATE public.vehicles SET status = 'available'
    WHERE id = NEW.vehicle_id AND status NOT IN ('maintenance','unavailable','retired','available')
      AND NOT EXISTS (SELECT 1 FROM public.rentals r WHERE r.vehicle_id = NEW.vehicle_id AND r.id <> NEW.id AND r.status IN ('active','overdue'));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_rentals_sync_vehicle AFTER INSERT OR UPDATE OF status ON public.rentals FOR EACH ROW EXECUTE FUNCTION public.sync_vehicle_status_rental();

CREATE OR REPLACE FUNCTION public.sync_vehicle_status_maint() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  IF NEW.status = 'in_progress' THEN
    UPDATE public.vehicles SET status = 'maintenance' WHERE id = NEW.vehicle_id AND status NOT IN ('maintenance','retired');
  ELSIF NEW.status IN ('completed','cancelled') THEN
    UPDATE public.vehicles SET status = 'available'
    WHERE id = NEW.vehicle_id AND status = 'maintenance'
      AND NOT EXISTS (SELECT 1 FROM public.rentals r WHERE r.vehicle_id = NEW.vehicle_id AND r.status IN ('active','overdue'))
      AND NOT EXISTS (SELECT 1 FROM public.maintenance_records m WHERE m.vehicle_id = NEW.vehicle_id AND m.id <> NEW.id AND m.status = 'in_progress');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_maint_sync_vehicle AFTER INSERT OR UPDATE OF status ON public.maintenance_records FOR EACH ROW EXECUTE FUNCTION public.sync_vehicle_status_maint();

CREATE OR REPLACE FUNCTION public.log_maintenance_history() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.maintenance_history(maintenance_id, old_status, new_status, changed_by)
    VALUES (NEW.id, OLD.status, NEW.status, COALESCE(auth.uid(), NEW.requested_by));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_maint_log_history AFTER UPDATE OF status ON public.maintenance_records FOR EACH ROW EXECUTE FUNCTION public.log_maintenance_history();

REVOKE EXECUTE ON FUNCTION public.protect_vehicle_status(), public.log_vehicle_status(), public.sync_vehicle_status_rental(), public.sync_vehicle_status_maint(), public.log_maintenance_history() FROM PUBLIC, anon, authenticated;