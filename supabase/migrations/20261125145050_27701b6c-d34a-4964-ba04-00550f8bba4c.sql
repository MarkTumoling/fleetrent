-- 02 Core tables and relationships. Depends on 01. FKs default to ON DELETE RESTRICT (Part 2 §9).
CREATE SEQUENCE public.customer_seq;
CREATE SEQUENCE public.reservation_seq;

CREATE TABLE public.roles (
  id smallint PRIMARY KEY,
  code text NOT NULL UNIQUE CHECK (code IN ('customer','rental_officer','fleet_manager','mechanic','finance_officer','administrator')),
  name text NOT NULL,
  description text);

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),
  phone text CHECK (phone IS NULL OR phone ~ '^\+639\d{9}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','suspended','deactivated')),
  approved_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  approved_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.user_roles (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  role_id smallint NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id));

CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  customer_code text NOT NULL UNIQUE DEFAULT ('CUS-' || to_char(now() AT TIME ZONE 'Asia/Manila','YYYY') || '-' || lpad(nextval('public.customer_seq')::text, 6, '0')),
  first_name text NOT NULL,
  last_name text NOT NULL,
  birth_date date NOT NULL,
  address text NOT NULL,
  contact_phone text NOT NULL,
  contact_email text,
  id_type text NOT NULL CHECK (id_type IN ('passport','national_id','umid','other')),
  id_number text NOT NULL,
  license_number text NOT NULL UNIQUE,
  license_expiry date NOT NULL,
  license_image_path text,
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified','pending','verified','rejected')),
  verified_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  verified_at timestamptz,
  account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active','blacklisted','inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id_type, id_number));
ALTER SEQUENCE public.customer_seq OWNED BY public.customers.customer_code;

CREATE TABLE public.vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plate_number text NOT NULL UNIQUE CHECK (plate_number ~ '^([A-Z]{3} ?\d{3,4}|\d{3} ?[A-Z]{3}|[A-Z]{2} ?\d{4,5})$'),
  vin text UNIQUE,
  brand text NOT NULL,
  model text NOT NULL,
  year smallint NOT NULL CHECK (year BETWEEN 1990 AND 2100),
  vehicle_type text NOT NULL CHECK (vehicle_type IN ('sedan','suv','van','pickup','hatchback','luxury')),
  transmission text NOT NULL CHECK (transmission IN ('manual','automatic')),
  fuel_type text NOT NULL CHECK (fuel_type IN ('gasoline','diesel','hybrid','electric')),
  seating_capacity smallint NOT NULL CHECK (seating_capacity BETWEEN 1 AND 20),
  daily_rate numeric(12,2) NOT NULL CHECK (daily_rate > 0),
  odometer_km integer NOT NULL DEFAULT 0 CHECK (odometer_km >= 0),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available','reserved','rented','maintenance','unavailable','retired')),
  primary_image_path text,
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_code text NOT NULL UNIQUE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  source text NOT NULL CHECK (source IN ('online','employee_assisted')),
  pickup_at timestamptz NOT NULL,
  return_at timestamptz NOT NULL,
  rental_days integer NOT NULL CHECK (rental_days > 0),
  daily_rate_snapshot numeric(12,2) NOT NULL CHECK (daily_rate_snapshot > 0),
  estimated_total numeric(12,2) NOT NULL CHECK (estimated_total >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled','expired','converted','no_show')),
  decision_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  decision_at timestamptz,
  decision_reason text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (return_at > pickup_at),
  CHECK (status NOT IN ('rejected','cancelled') OR decision_reason IS NOT NULL));

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.roles, public.profiles, public.user_roles, public.customers, public.vehicles, public.reservations TO service_role;