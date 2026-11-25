DROP POLICY IF EXISTS vi_read ON storage.objects;
CREATE POLICY vi_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'vehicle-images'
         AND public.has_any_role(ARRAY['customer','rental_officer','fleet_manager','mechanic','finance_officer','administrator']));