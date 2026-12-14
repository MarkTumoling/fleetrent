
BEGIN;

CREATE OR REPLACE FUNCTION public.confirm_pickup(
  p_reservation uuid,
  p_odometer integer,
  p_fuel text,
  p_checklist jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.reservations%ROWTYPE;
  a public.rental_agreements%ROWTYPE;
  v_vehicle uuid;
  v_rental uuid;
  v_inspection uuid;
  v_status text;
  v_now timestamptz := clock_timestamp();
  v_item jsonb;
BEGIN
  IF NOT public.has_role('rental_officer') THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  IF p_odometer IS NULL
     OR p_odometer < 0
     OR p_fuel IS NULL
     OR p_fuel NOT IN ('empty','quarter','half','three_quarter','full')
  THEN
    RAISE EXCEPTION 'Valid odometer and fuel required';
  END IF;

  IF jsonb_typeof(p_checklist) IS DISTINCT FROM 'object'
     OR p_checklist->'customer_acknowledged' IS DISTINCT FROM 'true'::jsonb
     OR jsonb_typeof(p_checklist->'items') IS DISTINCT FROM 'array'
  THEN
    RAISE EXCEPTION 'Complete checklist and customer acknowledgement required';
  END IF;

  IF jsonb_array_length(p_checklist->'items') <> 8
     OR (
       SELECT count(DISTINCT x->>'item')
       FROM jsonb_array_elements(p_checklist->'items') x
     ) <> 8
  THEN
    RAISE EXCEPTION 'Eight distinct inspection items required';
  END IF;

  FOR v_item IN
    SELECT value
    FROM jsonb_array_elements(p_checklist->'items')
  LOOP
    IF v_item->>'item' IS NULL
       OR v_item->>'item' NOT IN (
         'exterior','interior','tires','lights',
         'windshield','engine','accessories','documents'
       )
       OR v_item->>'condition' IS NULL
       OR v_item->>'condition' NOT IN ('ok','minor_issue','damaged')
    THEN
      RAISE EXCEPTION 'Invalid inspection item';
    END IF;
  END LOOP;

  SELECT vehicle_id
  INTO v_vehicle
  FROM public.reservations
  WHERE id = p_reservation;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reservation not found';
  END IF;

  SELECT status
  INTO v_status
  FROM public.vehicles
  WHERE id = v_vehicle
  FOR UPDATE;

  SELECT *
  INTO r
  FROM public.reservations
  WHERE id = p_reservation
  FOR UPDATE;

  IF r.vehicle_id IS DISTINCT FROM v_vehicle
     OR r.status <> 'approved'
  THEN
    RAISE EXCEPTION 'Only an approved unchanged reservation can be picked up';
  END IF;

  IF v_status NOT IN ('available','reserved')
     OR v_now >= r.return_at
     OR NOT public.is_vehicle_available(
       v_vehicle, r.pickup_at, r.return_at, r.id
     )
  THEN
    RAISE EXCEPTION 'Vehicle or reservation no longer available';
  END IF;

  SELECT *
  INTO a
  FROM public.rental_agreements
  WHERE reservation_id = r.id
  FOR UPDATE;

  IF NOT FOUND
     OR a.status <> 'signed'
     OR a.signed_by IS NULL
     OR a.signed_at IS NULL
     OR a.signature_path IS NULL
     OR a.start_at <> r.pickup_at
     OR a.end_at <> r.return_at
     OR NOT EXISTS (
       SELECT 1
       FROM public.customers c
       WHERE c.id = r.customer_id
         AND c.profile_id = a.signed_by
     )
  THEN
    RAISE EXCEPTION 'Customer-signed agreement required before pickup';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.customers
    WHERE id = r.customer_id
      AND verification_status = 'verified'
      AND account_status = 'active'
      AND license_expiry > (
        r.return_at AT TIME ZONE 'Asia/Manila'
      )::date
  )
  THEN
    RAISE EXCEPTION 'Customer no longer eligible';
  END IF;

  IF p_odometer < (
    SELECT odometer_km
    FROM public.vehicles
    WHERE id = v_vehicle
  )
  THEN
    RAISE EXCEPTION 'Pickup odometer cannot decrease';
  END IF;

  INSERT INTO public.rentals (
    rental_code,
    reservation_id,
    agreement_id,
    customer_id,
    vehicle_id,
    status,
    expected_return_at,
    handled_by
  )
  VALUES (
    'RNT-' ||
    to_char(v_now AT TIME ZONE 'Asia/Manila','YYYY') ||
    '-' ||
    lpad(nextval('public.rental_seq')::text,6,'0'),
    r.id,
    a.id,
    r.customer_id,
    v_vehicle,
    'active',
    r.return_at,
    auth.uid()
  )
  RETURNING id INTO v_rental;

  INSERT INTO public.rental_pickups (
    rental_id,
    picked_up_at,
    odometer_start,
    fuel_level,
    checklist_completed,
    released_by,
    customer_acknowledged
  )
  VALUES (
    v_rental,
    v_now,
    p_odometer,
    p_fuel,
    true,
    auth.uid(),
    true
  );

  INSERT INTO public.vehicle_inspections (
    rental_id,
    vehicle_id,
    inspection_type,
    odometer_km,
    fuel_level,
    inspected_by,
    inspected_at
  )
  VALUES (
    v_rental,
    v_vehicle,
    'pre_rental',
    p_odometer,
    p_fuel,
    auth.uid(),
    v_now
  )
  RETURNING id INTO v_inspection;

  INSERT INTO public.inspection_items (
    inspection_id,
    item,
    condition,
    remarks
  )
  SELECT
    v_inspection,
    x->>'item',
    x->>'condition',
    x->>'remarks'
  FROM jsonb_array_elements(p_checklist->'items') x;

  UPDATE public.vehicles
  SET odometer_km = p_odometer
  WHERE id = v_vehicle;

  UPDATE public.reservations
  SET status = 'converted'
  WHERE id = r.id;

  INSERT INTO public.reservation_status_history (
    reservation_id,
    old_status,
    new_status,
    changed_by
  )
  VALUES (
    r.id,
    'approved',
    'converted',
    auth.uid()
  );

  RETURN v_rental;
END;
$$;

REVOKE EXECUTE
ON FUNCTION public.confirm_pickup(uuid,integer,text,jsonb)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE
ON FUNCTION public.confirm_pickup(uuid,integer,text,jsonb)
TO authenticated;

COMMIT;
