CREATE OR REPLACE FUNCTION public.validate_customer_license_path()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_filename text;
BEGIN
  IF NEW.license_image_path IS NOT NULL
     AND NEW.license_image_path <> '' THEN

    v_filename := split_part(NEW.license_image_path, '/', 2);

    IF NEW.profile_id IS NULL
       OR split_part(NEW.license_image_path, '/', 1) <> NEW.profile_id::text
       OR cardinality(string_to_array(NEW.license_image_path, '/')) <> 2
       OR v_filename !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$'
       OR position(chr(92) IN NEW.license_image_path) > 0 THEN
      RAISE EXCEPTION 'Invalid customer license document path'
        USING ERRCODE = '22023';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_customer_license_path
BEFORE INSERT OR UPDATE OF license_image_path, profile_id
ON public.customers
FOR EACH ROW
EXECUTE FUNCTION public.validate_customer_license_path();

REVOKE EXECUTE ON FUNCTION public.validate_customer_license_path()
FROM PUBLIC, anon, authenticated;