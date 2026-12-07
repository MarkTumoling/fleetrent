BEGIN;
CREATE TABLE public.public_vehicle_catalog (
 id uuid PRIMARY KEY REFERENCES public.vehicles(id) ON DELETE CASCADE,
 brand text NOT NULL, model text NOT NULL, year smallint NOT NULL,
 vehicle_type text NOT NULL, transmission text NOT NULL, fuel_type text NOT NULL,
 seating_capacity smallint NOT NULL, daily_rate numeric NOT NULL CHECK(daily_rate>0),
 availability_label text NOT NULL CHECK(availability_label IN ('available','unavailable')),
 is_published boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.public_vehicle_catalog TO anon,authenticated;
GRANT ALL ON public.public_vehicle_catalog TO service_role;
ALTER TABLE public.public_vehicle_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY catalog_anon_read ON public.public_vehicle_catalog FOR SELECT TO anon USING(is_published);
CREATE POLICY catalog_authenticated_read ON public.public_vehicle_catalog FOR SELECT TO authenticated USING(is_published OR (SELECT public.has_role('fleet_manager')));
CREATE INDEX public_vehicle_catalog_published_idx ON public.public_vehicle_catalog(brand,model,id) WHERE is_published;
CREATE TRIGGER public_catalog_updated_at BEFORE UPDATE ON public.public_vehicle_catalog FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TABLE public.public_vehicle_catalog_photos (
 id uuid PRIMARY KEY REFERENCES public.vehicle_images(id) ON DELETE CASCADE,
 catalog_id uuid NOT NULL REFERENCES public.public_vehicle_catalog(id) ON DELETE CASCADE,
 storage_path text NOT NULL CHECK(storage_path<>'' AND storage_path !~ '(^/|(^|/)\.\.(/|$)|://)'),
 caption text, sort_order integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.public_vehicle_catalog_photos TO anon,authenticated;
GRANT ALL ON public.public_vehicle_catalog_photos TO service_role;
ALTER TABLE public.public_vehicle_catalog_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY catalog_photos_anon_read ON public.public_vehicle_catalog_photos FOR SELECT TO anon USING(EXISTS(SELECT 1 FROM public.public_vehicle_catalog c WHERE c.id=catalog_id AND c.is_published));
CREATE POLICY catalog_photos_authenticated_read ON public.public_vehicle_catalog_photos FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.public_vehicle_catalog c WHERE c.id=catalog_id));
CREATE INDEX public_catalog_photos_catalog_idx ON public.public_vehicle_catalog_photos(catalog_id,sort_order,id);
CREATE TRIGGER public_catalog_photos_updated_at BEFORE UPDATE ON public.public_vehicle_catalog_photos FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE FUNCTION public.set_vehicle_publication(p_vehicle uuid,p_publish boolean,p_photo_ids uuid[] DEFAULT ARRAY[]::uuid[]) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $publication$
DECLARE v public.vehicles%ROWTYPE; v_ids uuid[]:=COALESCE(p_photo_ids,ARRAY[]::uuid[]);
BEGIN
 IF NOT public.has_role('fleet_manager') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_publish IS NULL OR cardinality(v_ids)>30 THEN RAISE EXCEPTION 'Invalid publication request'; END IF;
 SELECT * INTO v FROM public.vehicles WHERE id=p_vehicle FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle not found'; END IF;
 IF p_publish AND (v.status='retired' OR btrim(v.brand)='' OR btrim(v.model)='' OR v.daily_rate<=0) THEN RAISE EXCEPTION 'Vehicle is not eligible for publication'; END IF;
 IF p_publish THEN
  PERFORM 1 FROM public.vehicle_images WHERE vehicle_id=p_vehicle AND id=ANY(v_ids) ORDER BY id FOR SHARE;
  IF (SELECT count(*) FROM public.vehicle_images WHERE vehicle_id=p_vehicle AND id=ANY(v_ids))<>cardinality(v_ids) THEN RAISE EXCEPTION 'Select distinct photos belonging to this vehicle'; END IF;
  IF EXISTS(SELECT 1 FROM public.vehicle_images WHERE id=ANY(v_ids) AND (storage_path='' OR storage_path ~ '(^/|(^|/)\.\.(/|$)|://)')) THEN RAISE EXCEPTION 'Invalid public photo path'; END IF;
  INSERT INTO public.public_vehicle_catalog(id,brand,model,year,vehicle_type,transmission,fuel_type,seating_capacity,daily_rate,availability_label,is_published)
  VALUES(v.id,v.brand,v.model,v.year,v.vehicle_type,v.transmission,v.fuel_type,v.seating_capacity,v.daily_rate,CASE WHEN v.status='available' THEN 'available' ELSE 'unavailable' END,true)
  ON CONFLICT(id) DO UPDATE SET brand=EXCLUDED.brand,model=EXCLUDED.model,year=EXCLUDED.year,vehicle_type=EXCLUDED.vehicle_type,transmission=EXCLUDED.transmission,fuel_type=EXCLUDED.fuel_type,seating_capacity=EXCLUDED.seating_capacity,daily_rate=EXCLUDED.daily_rate,availability_label=EXCLUDED.availability_label,is_published=true;
  DELETE FROM public.public_vehicle_catalog_photos WHERE catalog_id=p_vehicle;
  INSERT INTO public.public_vehicle_catalog_photos(id,catalog_id,storage_path,caption,sort_order) SELECT id,vehicle_id,storage_path,caption,sort_order FROM public.vehicle_images WHERE vehicle_id=p_vehicle AND id=ANY(v_ids);
 ELSE
  UPDATE public.public_vehicle_catalog SET is_published=false WHERE id=p_vehicle;
 END IF;
 INSERT INTO public.audit_logs(actor_id,action,table_name,record_id,new_data) VALUES(auth.uid(),'UPDATE','public_vehicle_catalog',p_vehicle::text,jsonb_build_object('is_published',p_publish,'approved_photo_ids',CASE WHEN p_publish THEN to_jsonb(v_ids) ELSE '[]'::jsonb END));
END $publication$;
REVOKE ALL ON FUNCTION public.set_vehicle_publication(uuid,boolean,uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.set_vehicle_publication(uuid,boolean,uuid[]) TO authenticated;
CREATE FUNCTION public.sync_public_vehicle_catalog() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $sync$
BEGIN
 UPDATE public.public_vehicle_catalog SET brand=NEW.brand,model=NEW.model,year=NEW.year,vehicle_type=NEW.vehicle_type,transmission=NEW.transmission,fuel_type=NEW.fuel_type,seating_capacity=NEW.seating_capacity,daily_rate=NEW.daily_rate,availability_label=CASE WHEN NEW.status='available' THEN 'available' ELSE 'unavailable' END,is_published=CASE WHEN NEW.status='retired' THEN false ELSE is_published END WHERE id=NEW.id;
 RETURN NEW;
END $sync$;
REVOKE ALL ON FUNCTION public.sync_public_vehicle_catalog() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER sync_public_vehicle_catalog AFTER UPDATE OF brand,model,year,vehicle_type,transmission,fuel_type,seating_capacity,daily_rate,status ON public.vehicles FOR EACH ROW EXECUTE FUNCTION public.sync_public_vehicle_catalog();
CREATE FUNCTION public.withdraw_changed_catalog_photo() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $photo$
BEGIN
 IF NEW.vehicle_id IS DISTINCT FROM OLD.vehicle_id OR NEW.storage_path IS DISTINCT FROM OLD.storage_path OR NEW.caption IS DISTINCT FROM OLD.caption THEN
 DELETE FROM public.public_vehicle_catalog_photos WHERE id=OLD.id;
 ELSE
 UPDATE public.public_vehicle_catalog_photos SET sort_order=NEW.sort_order WHERE id=OLD.id;
 END IF;
 RETURN NEW;
END $photo$;
REVOKE ALL ON FUNCTION public.withdraw_changed_catalog_photo() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER withdraw_changed_catalog_photo AFTER UPDATE OF vehicle_id,storage_path,caption,sort_order ON public.vehicle_images FOR EACH ROW EXECUTE FUNCTION public.withdraw_changed_catalog_photo();
COMMIT;