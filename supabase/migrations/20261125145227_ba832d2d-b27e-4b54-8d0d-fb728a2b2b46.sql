-- 03 Remaining tables. Depends on 02. invoice<->penalty circular FKs added in 04.
CREATE TABLE public.vehicle_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  storage_path text NOT NULL, caption text,
  sort_order int NOT NULL DEFAULT 0, is_primary boolean NOT NULL DEFAULT false,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.vehicle_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  doc_type text NOT NULL CHECK (doc_type IN ('registration','insurance','inspection_cert','other')),
  doc_number text, expiry_date date, storage_path text NOT NULL,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.vehicle_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  old_status text, new_status text NOT NULL, reason text,
  changed_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  changed_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.reservation_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid NOT NULL REFERENCES public.reservations(id) ON DELETE RESTRICT,
  old_status text, new_status text NOT NULL,
  changed_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reason text, changed_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.rental_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_number text NOT NULL UNIQUE,
  reservation_id uuid NOT NULL UNIQUE REFERENCES public.reservations(id) ON DELETE RESTRICT,
  terms_version text NOT NULL, terms_snapshot text NOT NULL,
  customer_snapshot jsonb NOT NULL, vehicle_snapshot jsonb NOT NULL,
  agreed_daily_rate numeric(12,2) NOT NULL CHECK (agreed_daily_rate > 0),
  start_at timestamptz NOT NULL, end_at timestamptz NOT NULL,
  deposit_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','issued','signed','void')),
  issued_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  signed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_at > start_at));

CREATE TABLE public.rentals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_code text NOT NULL UNIQUE,
  reservation_id uuid NOT NULL UNIQUE REFERENCES public.reservations(id) ON DELETE RESTRICT,
  agreement_id uuid NOT NULL UNIQUE REFERENCES public.rental_agreements(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','active','overdue','returned','completed','cancelled')),
  expected_return_at timestamptz NOT NULL, actual_return_at timestamptz,
  handled_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.rental_pickups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_id uuid NOT NULL UNIQUE REFERENCES public.rentals(id) ON DELETE RESTRICT,
  picked_up_at timestamptz NOT NULL,
  odometer_start int NOT NULL CHECK (odometer_start >= 0),
  fuel_level text NOT NULL CHECK (fuel_level IN ('empty','quarter','half','three_quarter','full')),
  checklist_completed boolean NOT NULL DEFAULT false,
  released_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  customer_acknowledged boolean NOT NULL, notes text);

CREATE TABLE public.rental_returns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_id uuid NOT NULL UNIQUE REFERENCES public.rentals(id) ON DELETE RESTRICT,
  returned_at timestamptz NOT NULL,
  odometer_end int NOT NULL,
  fuel_level text NOT NULL CHECK (fuel_level IN ('empty','quarter','half','three_quarter','full')),
  late_minutes int NOT NULL DEFAULT 0 CHECK (late_minutes >= 0),
  damage_found boolean NOT NULL DEFAULT false,
  received_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT, notes text);

CREATE TABLE public.vehicle_inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_id uuid NOT NULL REFERENCES public.rentals(id) ON DELETE RESTRICT,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  inspection_type text NOT NULL CHECK (inspection_type IN ('pre_rental','post_rental')),
  odometer_km int NOT NULL,
  fuel_level text NOT NULL CHECK (fuel_level IN ('empty','quarter','half','three_quarter','full')),
  overall_condition text CHECK (overall_condition IN ('excellent','good','fair','poor')),
  inspected_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  inspected_at timestamptz NOT NULL DEFAULT now(), remarks text,
  UNIQUE (rental_id, inspection_type));

CREATE TABLE public.inspection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES public.vehicle_inspections(id) ON DELETE RESTRICT,
  item text CHECK (item IN ('exterior','interior','tires','lights','windshield','engine','accessories','documents')),
  condition text NOT NULL CHECK (condition IN ('ok','minor_issue','damaged')), remarks text);

CREATE TABLE public.damage_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code text NOT NULL UNIQUE,
  rental_id uuid NOT NULL REFERENCES public.rentals(id) ON DELETE RESTRICT,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  inspection_id uuid REFERENCES public.vehicle_inspections(id) ON DELETE RESTRICT,
  description text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('minor','moderate','major')),
  estimated_cost numeric(12,2) CHECK (estimated_cost >= 0),
  responsible_employee uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','assessed','billed','resolved','waived')),
  created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.damage_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  damage_report_id uuid NOT NULL REFERENCES public.damage_reports(id) ON DELETE CASCADE,
  storage_path text NOT NULL, caption text,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  uploaded_at timestamptz DEFAULT now());

CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  rental_id uuid NOT NULL REFERENCES public.rentals(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  subtotal numeric(12,2) NOT NULL CHECK (subtotal >= 0),
  discount_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0 AND discount_amount <= subtotal),
  penalty_total numeric(12,2) NOT NULL DEFAULT 0 CHECK (penalty_total >= 0),
  total_amount numeric(12,2) NOT NULL CHECK (total_amount >= 0),
  amount_paid numeric(12,2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  balance_due numeric(12,2) NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','issued','partially_paid','paid','void')),
  issued_at timestamptz, due_date date,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.penalties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_id uuid NOT NULL REFERENCES public.rentals(id) ON DELETE RESTRICT,
  invoice_id uuid,
  penalty_type text NOT NULL CHECK (penalty_type IN ('late_return','damage','fuel','cleaning','other')),
  description text,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  damage_report_id uuid REFERENCES public.damage_reports(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'assessed' CHECK (status IN ('assessed','billed','waived')),
  waived_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  waive_reason text,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'waived' OR waive_reason IS NOT NULL));

CREATE TABLE public.invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  item_type text NOT NULL CHECK (item_type IN ('rental','additional','penalty','damage','discount')),
  description text NOT NULL,
  quantity numeric(8,2) NOT NULL CHECK (quantity > 0),
  unit_price numeric(12,2) NOT NULL CHECK (unit_price >= 0),
  line_total numeric(12,2) NOT NULL,
  penalty_id uuid,
  CHECK (line_total = round(quantity * unit_price, 2)));

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_code text NOT NULL UNIQUE,
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  method text NOT NULL CHECK (method IN ('cash','bank_transfer','e_wallet','card_terminal','other')),
  reference_number text,
  paid_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded','voided')),
  recorded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  void_reason text,
  voided_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  voided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'voided' OR void_reason IS NOT NULL));

CREATE TABLE public.maintenance_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  task text NOT NULL, interval_days int, interval_km int,
  last_done_at timestamptz, last_done_km int, next_due_date date,
  active boolean NOT NULL DEFAULT true,
  CHECK (interval_days IS NOT NULL OR interval_km IS NOT NULL));

CREATE TABLE public.maintenance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_code text NOT NULL UNIQUE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  maintenance_type text NOT NULL CHECK (maintenance_type IN ('preventive','corrective')),
  title text NOT NULL, description text,
  requested_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_mechanic uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  service_provider text,
  scheduled_date date NOT NULL,
  started_at timestamptz, completed_at timestamptz,
  cost numeric(12,2) CHECK (cost >= 0),
  odometer_km int,
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','in_progress','completed','cancelled')),
  schedule_id uuid REFERENCES public.maintenance_schedules(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'completed' OR (completed_at IS NOT NULL AND cost IS NOT NULL)));

CREATE TABLE public.maintenance_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  maintenance_id uuid NOT NULL REFERENCES public.maintenance_records(id) ON DELETE RESTRICT,
  old_status text, new_status text NOT NULL, note text,
  changed_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  changed_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  type text NOT NULL, title text NOT NULL, body text,
  related_table text, related_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  actor_role text,
  action text NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE','LOGIN','LOGOUT','APPROVE','REJECT','VOID','ROLE_CHANGE','EXPORT')),
  table_name text NOT NULL, record_id text,
  old_data jsonb, new_data jsonb,
  ip_address inet, user_agent text,
  created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.system_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL, description text,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.login_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL, success boolean NOT NULL,
  ip_address inet, attempted_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.account_lockouts (
  email text PRIMARY KEY,
  locked_until timestamptz NOT NULL, reason text);

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['vehicle_images','vehicle_documents','vehicle_status_history','reservation_status_history','rental_agreements','rentals','rental_pickups','rental_returns','vehicle_inspections','inspection_items','damage_reports','damage_photos','invoices','penalties','invoice_items','payments','maintenance_schedules','maintenance_records','maintenance_history','notifications','audit_logs','system_settings','login_attempts','account_lockouts'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
  END LOOP; END $$;