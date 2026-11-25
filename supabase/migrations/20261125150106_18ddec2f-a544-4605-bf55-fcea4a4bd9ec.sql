-- 10 Security-invoker views (Part 3 §19). Depends on 02-03.
CREATE VIEW public.v_fleet_status WITH (security_invoker = true) AS
SELECT status, count(*) AS vehicles FROM public.vehicles GROUP BY status;

CREATE VIEW public.v_dashboard_counts WITH (security_invoker = true) AS
SELECT (SELECT count(*) FROM public.vehicles WHERE status <> 'retired') AS total_vehicles,
       (SELECT count(*) FROM public.vehicles WHERE status = 'available') AS available_vehicles,
       (SELECT count(*) FROM public.vehicles WHERE status = 'rented') AS rented_vehicles,
       (SELECT count(*) FROM public.vehicles WHERE status = 'maintenance') AS maintenance_vehicles,
       (SELECT count(*) FROM public.customers) AS total_customers,
       (SELECT count(*) FROM public.reservations WHERE status IN ('pending','approved')) AS active_reservations,
       (SELECT count(*) FROM public.rentals WHERE status IN ('active','overdue')) AS active_rentals,
       (SELECT count(*) FROM public.rentals WHERE status = 'overdue' OR (status='active' AND expected_return_at < now())) AS pending_returns;

CREATE VIEW public.v_revenue_monthly WITH (security_invoker = true) AS
SELECT date_trunc('month', p.paid_at) AS month, p.method, sum(p.amount) AS collected, count(*) AS payments
FROM public.payments p WHERE p.status = 'recorded' GROUP BY 1,2;

CREATE VIEW public.v_outstanding_balances WITH (security_invoker = true) AS
SELECT i.id, i.invoice_number, c.customer_code, c.last_name || ', ' || c.first_name AS customer,
       i.total_amount, i.amount_paid, i.balance_due, i.due_date
FROM public.invoices i JOIN public.customers c ON c.id = i.customer_id WHERE i.balance_due > 0 AND i.status <> 'void';

CREATE VIEW public.v_vehicle_utilization WITH (security_invoker = true) AS
SELECT v.id, v.plate_number, count(r.id) AS rentals,
       COALESCE(sum(r.actual_return_at::date - r.created_at::date),0) AS rented_days
FROM public.vehicles v LEFT JOIN public.rentals r ON r.vehicle_id = v.id AND r.status IN ('returned','completed')
GROUP BY v.id, v.plate_number;

CREATE VIEW public.v_maintenance_alerts WITH (security_invoker = true) AS
SELECT s.vehicle_id, v.plate_number, s.task, s.next_due_date
FROM public.maintenance_schedules s JOIN public.vehicles v ON v.id = s.vehicle_id
WHERE s.active AND s.next_due_date <= current_date + 14;

CREATE VIEW public.v_vehicle_catalog WITH (security_invoker = true) AS
SELECT id, brand, model, year, vehicle_type, transmission, fuel_type, seating_capacity, daily_rate, status, primary_image_path
FROM public.vehicles WHERE status <> 'retired';

CREATE VIEW public.v_customers_masked WITH (security_invoker = true) AS
SELECT id, customer_code, first_name, last_name, contact_phone, contact_email, id_type,
       '****' || right(id_number, 4) AS id_number_masked,
       '****' || right(license_number, 4) AS license_number_masked,
       license_expiry, verification_status, account_status, created_at
FROM public.customers;

REVOKE ALL ON public.v_fleet_status, public.v_dashboard_counts, public.v_revenue_monthly, public.v_outstanding_balances,
  public.v_vehicle_utilization, public.v_maintenance_alerts, public.v_vehicle_catalog, public.v_customers_masked FROM anon, authenticated;
GRANT SELECT ON public.v_fleet_status, public.v_dashboard_counts, public.v_revenue_monthly, public.v_outstanding_balances,
  public.v_vehicle_utilization, public.v_maintenance_alerts, public.v_vehicle_catalog, public.v_customers_masked TO authenticated, service_role;