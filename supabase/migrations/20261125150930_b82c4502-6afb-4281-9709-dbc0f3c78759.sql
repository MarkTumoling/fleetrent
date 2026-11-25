-- 12 Storage policies (Part 3 §22 storage table). Buckets created via storage API. Depends on 07, 03.
CREATE POLICY vi_read ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'vehicle-images');
CREATE POLICY vi_fleet_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'vehicle-images' AND public.has_role('fleet_manager'));
CREATE POLICY vi_fleet_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'vehicle-images' AND public.has_role('fleet_manager')) WITH CHECK (bucket_id = 'vehicle-images' AND public.has_role('fleet_manager'));
CREATE POLICY vi_fleet_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'vehicle-images' AND public.has_role('fleet_manager'));

CREATE POLICY vd_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'vehicle-documents' AND public.has_any_role(ARRAY['fleet_manager','administrator']));
CREATE POLICY vd_fleet_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'vehicle-documents' AND public.has_role('fleet_manager'));

CREATE POLICY cl_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'customer-licenses'
  AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role('rental_officer')));
CREATE POLICY cl_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'customer-licenses'
  AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role('rental_officer')));

CREATE POLICY dp_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'damage-photos'
  AND (public.has_any_role(ARRAY['rental_officer','fleet_manager'])
       OR EXISTS (SELECT 1 FROM public.rentals r WHERE r.id::text = (storage.foldername(name))[1] AND r.customer_id = public.my_customer_id())));
CREATE POLICY dp_officer_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'damage-photos' AND public.has_role('rental_officer'));