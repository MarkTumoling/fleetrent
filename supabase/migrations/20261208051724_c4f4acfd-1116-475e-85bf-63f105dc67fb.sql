-- PROPOSAL ONLY: NOT APPLIED. Requires explicit implementation approval.
-- One atomic migration; no table creation, table-grant changes, or storage changes.
BEGIN;

-- Abort on definition, owner, ACL, hardening, policy, or signature drift.
DO $guard$
DECLARE r record; f oid;
BEGIN
 FOR r IN SELECT * FROM (VALUES
 ('public.calculate_quote(uuid,timestamptz,timestamptz)','9e15152ca5260b2144b0b87a72d37f3a'),
 ('public.is_vehicle_available(uuid,timestamptz,timestamptz,uuid)','e5877836559dfed281227947fbf36f0a'),
 ('public.create_reservation(uuid,uuid,timestamptz,timestamptz,text)','9e3600d1234e8ca250c297586b95f254')
 ) AS expected(signature,hash) LOOP
  f:=to_regprocedure(r.signature);
  IF f IS NULL THEN RAISE EXCEPTION 'Missing function: %',r.signature; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid=f
    AND pg_get_userbyid(p.proowner)='postgres' AND p.prosecdef
    AND p.proconfig=ARRAY['search_path=pg_catalog, public, pg_temp']::text[]
    AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}'
    AND md5(pg_get_functiondef(p.oid))=r.hash)
  THEN RAISE EXCEPTION 'Function drift: %',r.signature; END IF;
 END LOOP;
 IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='public'
   AND tablename='vehicles' AND policyname='vehicles_read'
   AND cmd='SELECT' AND roles=ARRAY['authenticated']::name[]
   AND permissive='PERMISSIVE' AND md5(qual)='b4f31a6276f0dfc6175b8db12298f367')
 THEN RAISE EXCEPTION 'vehicles_read policy drift'; END IF;
 IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='vehicles' AND cmd IN ('SELECT','ALL'))<>1
 OR (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='vehicle_images' AND cmd IN ('SELECT','ALL'))<>1
 THEN RAISE EXCEPTION 'Unexpected overlapping SELECT policy'; END IF;
 IF to_regprocedure('public.get_my_booking_vehicles(uuid[])') IS NOT NULL
 OR to_regprocedure('public.quote_customer_reservation(uuid,timestamptz,timestamptz)') IS NOT NULL
 OR to_regprocedure('public.create_customer_reservation(uuid,timestamptz,timestamptz,text)') IS NOT NULL
 THEN RAISE EXCEPTION 'New RPC signature already exists'; END IF;
END $guard$;

-- Remove customer-only operational enumeration; preserve all five staff roles.
-- Do NOT revoke authenticated SELECT: staff share that database role.
ALTER POLICY vehicles_read ON public.vehicles TO authenticated
 USING ((SELECT public.has_any_role(ARRAY['rental_officer','fleet_manager','mechanic','finance_officer','administrator'])));
-- vehicle_images_read already requires a visible parent vehicles row.
-- Therefore customer-only image metadata access closes without changing staff writes.

-- Narrow historical identity only: no rate, plate, VIN, notes, photos or metadata.
-- Ownership is checked in the database even if a caller supplies arbitrary IDs.
CREATE FUNCTION public.get_my_booking_vehicles(p_ids uuid[])
RETURNS TABLE(id uuid,brand text,model text)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public,pg_temp
AS $history$
DECLARE c uuid;
BEGIN
 IF NOT public.has_role('customer') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 c:=public.my_customer_id();
 IF c IS NULL THEN RETURN; END IF;
 IF p_ids IS NULL OR cardinality(p_ids)>100 THEN RAISE EXCEPTION 'Invalid vehicle list'; END IF;
 RETURN QUERY SELECT v.id,v.brand,v.model FROM public.vehicles v
 WHERE v.id=ANY(p_ids) AND (
  EXISTS(SELECT 1 FROM public.reservations r WHERE r.vehicle_id=v.id AND r.customer_id=c)
  OR EXISTS(SELECT 1 FROM public.rentals r WHERE r.vehicle_id=v.id AND r.customer_id=c));
END $history$;
REVOKE ALL ON FUNCTION public.get_my_booking_vehicles(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_my_booking_vehicles(uuid[]) TO authenticated;

-- Surgical edits to existing bodies; preserve every original rule and ACL.
-- Hash preflight pins the complete reviewed definitions before text replacement.
DO $patch$
DECLARE original text; patched text; marker text; insertion text;
BEGIN
 marker:='PERFORM public.validate_rental_period(p_pickup,p_return);';
 insertion:=$insert$IF NOT public.has_any_role(ARRAY['rental_officer','fleet_manager','mechanic','finance_officer','administrator'])
 AND NOT EXISTS(SELECT 1 FROM public.public_vehicle_catalog c WHERE c.id=p_vehicle AND c.is_published)
 THEN RAISE EXCEPTION 'Vehicle not available' USING ERRCODE='42501'; END IF;
 $insert$;
 original:=pg_get_functiondef('public.calculate_quote(uuid,timestamptz,timestamptz)'::regprocedure);
 patched:=replace(original,marker,insertion||marker);
 IF patched=original THEN RAISE EXCEPTION 'Quote insertion failed'; END IF;
 EXECUTE patched;

 original:=pg_get_functiondef('public.is_vehicle_available(uuid,timestamptz,timestamptz,uuid)'::regprocedure);
 insertion:=$insert$IF NOT public.has_any_role(ARRAY['rental_officer','fleet_manager','mechanic','finance_officer','administrator'])
 AND (p_exclude IS NOT NULL OR NOT EXISTS(SELECT 1 FROM public.public_vehicle_catalog c WHERE c.id=p_vehicle AND c.is_published))
 THEN RETURN false; END IF;
 $insert$;
 patched:=replace(original,marker,insertion||marker);
 IF patched=original THEN RAISE EXCEPTION 'Availability insertion failed'; END IF;
 EXECUTE patched;

 original:=pg_get_functiondef('public.create_reservation(uuid,uuid,timestamptz,timestamptz,text)'::regprocedure);
 marker:=$marker$IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle not found'; END IF;$marker$;
 insertion:=$insert$
 IF v_source='online' AND NOT EXISTS(SELECT 1 FROM public.public_vehicle_catalog c WHERE c.id=p_vehicle AND c.is_published)
 THEN RAISE EXCEPTION 'Vehicle not available' USING ERRCODE='42501'; END IF;
 $insert$;
 patched:=replace(original,marker,marker||insertion);
 IF patched=original THEN RAISE EXCEPTION 'Reservation insertion failed'; END IF;
 EXECUTE patched;
END $patch$;

-- Customer-context quote gate also applies to accounts with additional staff roles.
-- Existing general RPCs retain legitimate union-of-staff-role access.
CREATE FUNCTION public.quote_customer_reservation(p_vehicle uuid,p_pickup timestamptz,p_return timestamptz)
RETURNS TABLE(available boolean,rental_days integer,daily_rate numeric,subtotal numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public,pg_temp
AS $quote$
BEGIN
 IF NOT public.has_role('customer') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.public_vehicle_catalog c WHERE c.id=p_vehicle AND c.is_published)
 THEN RAISE EXCEPTION 'Vehicle not available' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT public.is_vehicle_available(p_vehicle,p_pickup,p_return,NULL),q.rental_days,q.daily_rate,q.subtotal
 FROM public.calculate_quote(p_vehicle,p_pickup,p_return) q;
END $quote$;
REVOKE ALL ON FUNCTION public.quote_customer_reservation(uuid,timestamptz,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.quote_customer_reservation(uuid,timestamptz,timestamptz) TO authenticated;

-- Lock order matches publication: vehicle first, then published-state check.
-- No grant of service-role authority; caller identity/roles remain request-scoped.
CREATE FUNCTION public.create_customer_reservation(p_vehicle uuid,p_pickup timestamptz,p_return timestamptz,p_notes text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,public,pg_temp
AS $reserve$
DECLARE c uuid;
BEGIN
 IF NOT public.has_role('customer') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 c:=public.my_customer_id();
 IF c IS NULL THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.vehicles WHERE id=p_vehicle FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.public_vehicle_catalog v WHERE v.id=p_vehicle AND v.is_published)
 THEN RAISE EXCEPTION 'Vehicle not available' USING ERRCODE='42501'; END IF;
 RETURN public.create_reservation(c,p_vehicle,p_pickup,p_return,p_notes);
END $reserve$;
REVOKE ALL ON FUNCTION public.create_customer_reservation(uuid,timestamptz,timestamptz,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_customer_reservation(uuid,timestamptz,timestamptz,text) TO authenticated;

-- Preserve reviewed ownership and ACLs of existing functions; assert new RPC owner.
DO $post$
DECLARE f oid;
BEGIN
 FOREACH f IN ARRAY ARRAY[
 'public.calculate_quote(uuid,timestamptz,timestamptz)'::regprocedure::oid,
 'public.is_vehicle_available(uuid,timestamptz,timestamptz,uuid)'::regprocedure::oid,
 'public.create_reservation(uuid,uuid,timestamptz,timestamptz,text)'::regprocedure::oid,
 'public.get_my_booking_vehicles(uuid[])'::regprocedure::oid,
 'public.quote_customer_reservation(uuid,timestamptz,timestamptz)'::regprocedure::oid,
 'public.create_customer_reservation(uuid,timestamptz,timestamptz,text)'::regprocedure::oid] LOOP
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid=f AND pg_get_userbyid(p.proowner)='postgres'
 AND p.prosecdef AND p.proconfig=ARRAY['search_path=pg_catalog, public, pg_temp']::text[]
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}')
 THEN RAISE EXCEPTION 'Owner/ACL/hardening postcondition failed: %',f::regprocedure; END IF;
 END LOOP;
END $post$;
COMMIT;
-- This is a proposed script, not a generated or recorded migration/version.
