CREATE EXTENSION pg_cron WITH SCHEMA pg_catalog;
SELECT cron.schedule('fleetrent-reservation-expiry','0 * * * *','SELECT public.expire_pending_reservations();');
SELECT cron.schedule('fleetrent-rental-overdue','0 * * * *','SELECT public.mark_overdue_rentals();');