CREATE OR REPLACE FUNCTION public.sync_vehicle_status_rental() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_status text;
BEGIN
  IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status AND NEW.vehicle_id IS NOT DISTINCT FROM OLD.vehicle_id THEN RETURN NEW; END IF;
  SELECT status INTO v_status FROM public.vehicles WHERE id=NEW.vehicle_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle not found'; END IF;
  IF NEW.status IN ('active','overdue') THEN
    IF v_status IN ('maintenance','unavailable','retired') OR EXISTS (SELECT 1 FROM public.maintenance_records WHERE vehicle_id=NEW.vehicle_id AND status='in_progress') THEN
      RAISE EXCEPTION 'Vehicle is protected or under maintenance' USING ERRCODE='23514';
    END IF;
    IF EXISTS (SELECT 1 FROM public.rentals WHERE vehicle_id=NEW.vehicle_id AND id<>NEW.id AND status IN ('active','overdue')) THEN RAISE EXCEPTION 'Vehicle already rented' USING ERRCODE='23514'; END IF;
    UPDATE public.vehicles SET status='rented' WHERE id=NEW.vehicle_id AND status<>'rented';
  ELSIF NEW.status IN ('returned','cancelled') THEN
    UPDATE public.vehicles SET status='available' WHERE id=NEW.vehicle_id AND status='rented'
      AND NOT EXISTS (SELECT 1 FROM public.rentals WHERE vehicle_id=NEW.vehicle_id AND id<>NEW.id AND status IN ('active','overdue'))
      AND NOT EXISTS (SELECT 1 FROM public.maintenance_records WHERE vehicle_id=NEW.vehicle_id AND status='in_progress');
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.sync_vehicle_status_maint() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_status text;
BEGIN
  IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status AND NEW.vehicle_id IS NOT DISTINCT FROM OLD.vehicle_id THEN RETURN NEW; END IF;
  SELECT status INTO v_status FROM public.vehicles WHERE id=NEW.vehicle_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle not found'; END IF;
  IF NEW.status='in_progress' THEN
    IF v_status IN ('rented','unavailable','retired') OR EXISTS (SELECT 1 FROM public.rentals WHERE vehicle_id=NEW.vehicle_id AND status IN ('active','overdue')) THEN
      RAISE EXCEPTION 'Maintenance cannot override protected state or active rental' USING ERRCODE='23514';
    END IF;
    UPDATE public.vehicles SET status='maintenance' WHERE id=NEW.vehicle_id AND status<>'maintenance';
  ELSIF NEW.status IN ('completed','cancelled') THEN
    UPDATE public.vehicles SET status='available' WHERE id=NEW.vehicle_id AND status='maintenance'
      AND NOT EXISTS (SELECT 1 FROM public.rentals WHERE vehicle_id=NEW.vehicle_id AND status IN ('active','overdue'))
      AND NOT EXISTS (SELECT 1 FROM public.maintenance_records WHERE vehicle_id=NEW.vehicle_id AND id<>NEW.id AND status='in_progress');
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.protect_vehicle_status() RETURNS trigger
LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF current_user IN ('authenticated','anon') AND NOT public.has_role('fleet_manager') THEN RAISE EXCEPTION 'Only a Fleet Manager or approved function may change vehicle status' USING ERRCODE='42501'; END IF;
    IF EXISTS (SELECT 1 FROM public.rentals WHERE vehicle_id=OLD.id AND status IN ('active','overdue')) AND NEW.status<>'rented' THEN RAISE EXCEPTION 'Cannot override active rental state' USING ERRCODE='23514'; END IF;
    IF EXISTS (SELECT 1 FROM public.maintenance_records WHERE vehicle_id=OLD.id AND status='in_progress') AND NEW.status NOT IN ('maintenance','unavailable','retired') THEN RAISE EXCEPTION 'Cannot clear in-progress maintenance' USING ERRCODE='23514'; END IF;
  END IF;
  RETURN NEW;
END $$;
ALTER TABLE public.rental_returns ALTER COLUMN late_minutes TYPE numeric USING late_minutes::numeric;
CREATE FUNCTION public.calculate_late_fee(p_expected timestamptz,p_actual timestamptz)
RETURNS TABLE(chargeable_minutes numeric,late_fee numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_grace numeric; v_rate numeric; v_minutes numeric;
BEGIN
  IF p_expected IS NULL OR p_actual IS NULL THEN RAISE EXCEPTION 'Expected and actual return time are required'; END IF;
  SELECT (value #>> '{}')::numeric INTO v_grace FROM public.system_settings WHERE key='grace_period_minutes';
  SELECT (value #>> '{}')::numeric INTO v_rate FROM public.system_settings WHERE key='late_fee_hourly_rate';
  IF v_grace IS NULL OR v_rate IS NULL OR v_grace<0 OR v_rate<0 THEN RAISE EXCEPTION 'Late-fee settings are missing or invalid'; END IF;
  v_minutes := GREATEST(0,extract(epoch FROM (p_actual-p_expected))/60-v_grace);
  RETURN QUERY SELECT v_minutes,round(v_rate*v_minutes/60,2);
END $$;
REVOKE EXECUTE ON FUNCTION public.calculate_late_fee(timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_late_fee(timestamptz,timestamptz) TO service_role;
REVOKE EXECUTE ON FUNCTION public.sync_vehicle_status_rental(),public.sync_vehicle_status_maint(),public.protect_vehicle_status() FROM PUBLIC,anon,authenticated;