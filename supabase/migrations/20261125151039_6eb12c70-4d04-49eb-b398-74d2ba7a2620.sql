-- 13 Seed roles and system settings only. Depends on 02-03. Idempotent.
INSERT INTO public.roles(id, code, name) VALUES
 (1,'customer','Customer'),(2,'rental_officer','Rental Officer'),(3,'fleet_manager','Fleet Manager'),
 (4,'mechanic','Mechanic'),(5,'finance_officer','Finance Officer'),(6,'administrator','Administrator')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.system_settings(key, value, description) VALUES
 ('late_fee_hourly_rate', '150'::jsonb, 'Late return fee in PHP per hour after the grace period'),
 ('grace_period_minutes', '60'::jsonb, 'Minutes after scheduled return before late fees apply'),
 ('min_rental_hours', '24'::jsonb, 'Minimum rental duration in hours'),
 ('max_rental_days', '30'::jsonb, 'Maximum rental duration in days'),
 ('reservation_expiry_hours', '24'::jsonb, 'Hours before an unapproved pending reservation expires'),
 ('tax_rate', '12'::jsonb, 'Tax rate in percent'),
 ('max_discount_percent', '10'::jsonb, 'Maximum discount in percent of subtotal'),
 ('lockout_threshold', '5'::jsonb, 'Failed sign-in attempts before account lockout'),
 ('rental_terms_text', to_jsonb($t$FLEETRENT RENTAL TERMS AND CONDITIONS
Customers must provide valid identification and a valid driver's license before vehicle release.
The vehicle must be returned on or before the agreed return date and time.
A 60-minute grace period is provided after the scheduled return time.
Late returns are charged ₱150 per hour after the grace period.
Customers are responsible for damages caused during the rental period, subject to inspection and assessment.
Vehicles must be returned in the agreed condition and with the required fuel level.
Reservations are subject to approval and vehicle availability.
Payments are recorded and verified by authorized Finance Officers.
FleetRent reserves the right to reject or cancel reservations that violate rental requirements.
By signing the rental agreement, the customer confirms acceptance of these terms and conditions.$t$::text), 'Rental terms shown on agreements')
ON CONFLICT (key) DO NOTHING;