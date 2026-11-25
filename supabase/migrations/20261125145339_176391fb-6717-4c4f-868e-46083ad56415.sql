-- 04 Constraints, indexes, sequences. Depends on 02-03.
CREATE SEQUENCE IF NOT EXISTS public.payment_seq;
CREATE SEQUENCE IF NOT EXISTS public.agreement_seq;
CREATE SEQUENCE IF NOT EXISTS public.rental_seq;
CREATE SEQUENCE IF NOT EXISTS public.invoice_seq;
CREATE SEQUENCE IF NOT EXISTS public.damage_report_seq;
CREATE SEQUENCE IF NOT EXISTS public.maintenance_seq;

ALTER TABLE public.penalties ADD CONSTRAINT penalties_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE RESTRICT;
ALTER TABLE public.invoice_items ADD CONSTRAINT invoice_items_penalty_id_fkey FOREIGN KEY (penalty_id) REFERENCES public.penalties(id) ON DELETE RESTRICT;

ALTER TABLE public.reservations ADD CONSTRAINT no_overlapping_reservations EXCLUDE USING gist (
  vehicle_id extensions.gist_uuid_ops WITH =,
  tstzrange(pickup_at, return_at, '[)') WITH &&) WHERE (status IN ('approved','converted'));
CREATE UNIQUE INDEX one_active_rental_per_vehicle ON public.rentals(vehicle_id) WHERE status IN ('active','overdue');

ALTER TABLE public.payments ADD CONSTRAINT payments_ref_required CHECK (method = 'cash' OR reference_number IS NOT NULL);
CREATE UNIQUE INDEX payments_method_reference_uq ON public.payments(method, reference_number) WHERE reference_number IS NOT NULL;
ALTER TABLE public.invoices ADD CONSTRAINT invoices_balance_ok CHECK (balance_due = total_amount - amount_paid);

CREATE INDEX idx_profiles_status ON public.profiles(status);
CREATE INDEX idx_profiles_email_lower ON public.profiles(lower(email));
CREATE INDEX idx_customers_last_name ON public.customers(lower(last_name));
CREATE INDEX idx_customers_verification ON public.customers(verification_status);
CREATE INDEX idx_customers_name_trgm ON public.customers USING gin ((first_name || ' ' || last_name) extensions.gin_trgm_ops);
CREATE INDEX idx_vehicles_status ON public.vehicles(status);
CREATE INDEX idx_vehicles_type ON public.vehicles(vehicle_type);
CREATE INDEX idx_vehicles_brand ON public.vehicles(brand);
CREATE INDEX idx_vehicles_available ON public.vehicles(id) WHERE status = 'available';
CREATE INDEX idx_vehicles_search ON public.vehicles USING gin ((brand || ' ' || model || ' ' || plate_number) extensions.gin_trgm_ops);
CREATE INDEX idx_vehicle_documents_type ON public.vehicle_documents(vehicle_id, doc_type);
CREATE INDEX idx_vehicle_documents_expiry ON public.vehicle_documents(expiry_date);
CREATE INDEX idx_res_customer_status ON public.reservations(customer_id, status);
CREATE INDEX idx_res_vehicle_pickup ON public.reservations(vehicle_id, pickup_at);
CREATE INDEX idx_res_status ON public.reservations(status);
CREATE INDEX idx_res_vehicle_period ON public.reservations USING gist (vehicle_id extensions.gist_uuid_ops, tstzrange(pickup_at, return_at));
CREATE INDEX idx_rentals_status ON public.rentals(status);
CREATE INDEX idx_payments_paid_at ON public.payments(paid_at);
CREATE INDEX idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX idx_audit_table_record ON public.audit_logs(table_name, record_id);
CREATE INDEX idx_audit_created ON public.audit_logs(created_at DESC);
CREATE INDEX idx_login_attempts_email ON public.login_attempts(lower(email), attempted_at DESC);

-- Cover every remaining foreign key with an index.
DO $$ DECLARE r record; BEGIN
  FOR r IN
    SELECT c.conrelid::regclass AS tbl, c.conname, a.attname
    FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
    WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace AND array_length(c.conkey,1) = 1
      AND NOT EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1])
  LOOP
    EXECUTE format('CREATE INDEX %I ON %s(%I)', 'idx_fk_' || r.conname, r.tbl, r.attname);
  END LOOP; END $$;