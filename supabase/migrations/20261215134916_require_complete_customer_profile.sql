
BEGIN;

-- Require complete customer details before online reservation quotes.
CREATE OR REPLACE FUNCTION public.quote_customer_reservation(
  p_vehicle uuid,
  p_pickup timestamptz,
  p_return timestamptz
)
RETURNS TABLE(
  available boolean,
  rental_days integer,
  daily_rate numeric,
  subtotal numeric
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $quote$
DECLARE
  v_customer uuid;
BEGIN
  IF NOT public.has_role('customer') THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  v_customer := public.my_customer_id();

  IF v_customer IS NULL OR NOT EXISTS (
    SELECT 1
    FROM public.customers c
    WHERE c.id = v_customer
      AND NULLIF(BTRIM(c.first_name), '') IS NOT NULL
      AND NULLIF(BTRIM(c.last_name), '') IS NOT NULL
      AND c.birth_date IS NOT NULL
      AND NULLIF(BTRIM(c.address), '') IS NOT NULL
      AND NULLIF(BTRIM(c.contact_phone), '') IS NOT NULL
      AND NULLIF(BTRIM(c.id_type), '') IS NOT NULL
      AND NULLIF(BTRIM(c.id_number), '') IS NOT NULL
      AND NULLIF(BTRIM(c.license_number), '') IS NOT NULL
      AND c.license_expiry IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Complete your customer profile before requesting a reservation.'
      USING ERRCODE = '23514';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.public_vehicle_catalog c
    WHERE c.id = p_vehicle
      AND c.is_published
  ) THEN
    RAISE EXCEPTION 'Vehicle not available'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    public.is_vehicle_available(p_vehicle, p_pickup, p_return, NULL),
    q.rental_days,
    q.daily_rate,
    q.subtotal
  FROM public.calculate_quote(p_vehicle, p_pickup, p_return) q;
END
$quote$;


-- Require complete details for online reservations.
-- Staff-assisted reservations retain their existing workflow.
CREATE OR REPLACE FUNCTION public.create_reservation(
  p_customer uuid,
  p_vehicle uuid,
  p_pickup timestamptz,
  p_return timestamptz,
  p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $reserve$
DECLARE
  v_id uuid;
  q record;
  v_source text;
  v_cust uuid;
BEGIN
  IF public.has_role('customer')
     AND NOT public.has_role('rental_officer') THEN
    v_cust := public.my_customer_id();
    v_source := 'online';

    IF v_cust IS NULL
       OR (p_customer IS NOT NULL AND p_customer <> v_cust) THEN
      RAISE EXCEPTION 'Not allowed'
        USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.customers c
      WHERE c.id = v_cust
        AND NULLIF(BTRIM(c.first_name), '') IS NOT NULL
        AND NULLIF(BTRIM(c.last_name), '') IS NOT NULL
        AND c.birth_date IS NOT NULL
        AND NULLIF(BTRIM(c.address), '') IS NOT NULL
        AND NULLIF(BTRIM(c.contact_phone), '') IS NOT NULL
        AND NULLIF(BTRIM(c.id_type), '') IS NOT NULL
        AND NULLIF(BTRIM(c.id_number), '') IS NOT NULL
        AND NULLIF(BTRIM(c.license_number), '') IS NOT NULL
        AND c.license_expiry IS NOT NULL
    ) THEN
      RAISE EXCEPTION 'Complete your customer profile before reserving.'
        USING ERRCODE = '23514';
    END IF;

  ELSIF public.has_role('rental_officer') THEN
    v_cust := p_customer;
    v_source := 'employee_assisted';
  ELSE
    RAISE EXCEPTION 'Not allowed'
      USING ERRCODE = '42501';
  END IF;

  IF v_source = 'online'
     AND NOT EXISTS (
       SELECT 1
       FROM public.public_vehicle_catalog c
       WHERE c.id = p_vehicle
         AND c.is_published
     )
  THEN
    RAISE EXCEPTION 'Vehicle not available'
      USING ERRCODE = '42501';
  END IF;

  PERFORM public.validate_rental_period(p_pickup, p_return);

  IF NOT EXISTS (
    SELECT 1
    FROM public.customers
    WHERE id = v_cust
      AND verification_status = 'verified'
      AND account_status = 'active'
      AND license_expiry > (p_return AT TIME ZONE 'Asia/Manila')::date
  ) THEN
    RAISE EXCEPTION 'Customer not verified or license expires before return';
  END IF;

  IF p_pickup < now() - interval '1 hour' THEN
    RAISE EXCEPTION 'Pickup in the past';
  END IF;

  PERFORM 1
  FROM public.vehicles
  WHERE id = p_vehicle
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vehicle not found';
  END IF;

  IF NOT public.is_vehicle_available(p_vehicle, p_pickup, p_return) THEN
    RAISE EXCEPTION 'Vehicle not available for the requested period';
  END IF;

  SELECT *
  INTO q
  FROM public.calculate_quote(p_vehicle, p_pickup, p_return);

  INSERT INTO public.reservations(
    reservation_code,
    customer_id,
    vehicle_id,
    created_by,
    source,
    pickup_at,
    return_at,
    rental_days,
    daily_rate_snapshot,
    estimated_total,
    notes
  )
  VALUES (
    'RES-' || to_char(now() AT TIME ZONE 'Asia/Manila', 'YYYY')
      || '-' || lpad(nextval('public.reservation_seq')::text, 6, '0'),
    v_cust,
    p_vehicle,
    auth.uid(),
    v_source,
    p_pickup,
    p_return,
    q.rental_days,
    q.daily_rate,
    q.subtotal,
    p_notes
  )
  RETURNING id INTO v_id;

  INSERT INTO public.reservation_status_history(
    reservation_id,
    new_status,
    changed_by
  )
  VALUES (v_id, 'pending', auth.uid());

  RETURN v_id;
END
$reserve$;


-- Assert existing function ownership, ACLs and hardened search paths.
DO $post$
DECLARE
  f oid;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.create_reservation(uuid,uuid,timestamptz,timestamptz,text)'::regprocedure::oid,
    'public.quote_customer_reservation(uuid,timestamptz,timestamptz)'::regprocedure::oid
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_proc p
      WHERE p.oid = f
        AND pg_get_userbyid(p.proowner) = 'postgres'
        AND p.prosecdef
        AND p.proconfig = ARRAY['search_path=pg_catalog, public, pg_temp']::text[]
        AND p.proacl::text = '{postgres=X/postgres,authenticated=X/postgres}'
    ) THEN
      RAISE EXCEPTION 'Function ownership/ACL/security check failed: %',
        f::regprocedure;
    END IF;
  END LOOP;
END
$post$;

COMMIT;
