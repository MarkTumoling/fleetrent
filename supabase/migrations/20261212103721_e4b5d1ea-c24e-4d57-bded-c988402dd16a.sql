BEGIN;
CREATE FUNCTION public.save_own_profile(p_name text,p_phone text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,pg_temp AS $$ BEGIN
 IF auth.uid() IS NULL OR length(btrim(p_name)) NOT BETWEEN 2 AND 120 OR length(coalesce(p_phone,''))>40 THEN RAISE EXCEPTION 'Valid profile required'; END IF;
 UPDATE public.profiles SET full_name=btrim(p_name),phone=nullif(btrim(p_phone),'') WHERE id=auth.uid(); IF NOT FOUND THEN RAISE EXCEPTION 'Profile unavailable'; END IF;
END $$;
CREATE FUNCTION public.save_customer_profile(p_details jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,pg_temp AS $$ DECLARE v_id uuid; BEGIN
 IF NOT public.has_role('customer') OR jsonb_typeof(p_details)<>'object' OR p_details - ARRAY['first_name','last_name','birth_date','address','contact_phone','contact_email','id_type','id_number','license_number','license_expiry','license_image_path'] <> '{}'::jsonb THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
 SELECT id INTO v_id FROM public.customers WHERE profile_id=auth.uid() FOR UPDATE;
 IF v_id IS NULL THEN
 INSERT INTO public.customers(profile_id,first_name,last_name,birth_date,address,contact_phone,contact_email,id_type,id_number,license_number,license_expiry,license_image_path)
 VALUES(auth.uid(),btrim(p_details->>'first_name'),btrim(p_details->>'last_name'),(p_details->>'birth_date')::date,btrim(p_details->>'address'),btrim(p_details->>'contact_phone'),nullif(p_details->>'contact_email',''),p_details->>'id_type',btrim(p_details->>'id_number'),btrim(p_details->>'license_number'),(p_details->>'license_expiry')::date,nullif(p_details->>'license_image_path','')) RETURNING id INTO v_id;
 ELSE
 UPDATE public.customers SET first_name=btrim(p_details->>'first_name'),last_name=btrim(p_details->>'last_name'),birth_date=(p_details->>'birth_date')::date,address=btrim(p_details->>'address'),contact_phone=btrim(p_details->>'contact_phone'),contact_email=nullif(p_details->>'contact_email',''),id_type=p_details->>'id_type',id_number=btrim(p_details->>'id_number'),license_number=btrim(p_details->>'license_number'),license_expiry=(p_details->>'license_expiry')::date,license_image_path=nullif(p_details->>'license_image_path',''),verification_status='unverified' WHERE id=v_id AND verification_status<>'verified';
 IF NOT FOUND THEN RAISE EXCEPTION 'Verified identity changes require Rental Officer review'; END IF;
 END IF; RETURN v_id;
END $$;
CREATE FUNCTION public.review_customer(p_id uuid,p_verification text,p_account text,p_reason text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,pg_temp AS $$ BEGIN
 IF NOT public.has_role('rental_officer') OR nullif(btrim(p_reason),'') IS NULL OR p_verification NOT IN ('unverified','pending','verified','rejected') OR p_account NOT IN ('active','blacklisted','inactive') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 UPDATE public.customers SET verification_status=p_verification,account_status=p_account,verified_by=CASE WHEN p_verification='verified' THEN auth.uid() END,verified_at=CASE WHEN p_verification='verified' THEN now() END WHERE id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Customer unavailable'; END IF;
 INSERT INTO public.audit_logs(actor_id,action,table_name,record_id,new_data) VALUES(auth.uid(),'UPDATE','customers',p_id::text,jsonb_build_object('review_reason',btrim(p_reason)));
END $$;
CREATE FUNCTION public.save_vehicle(p_id uuid,p_details jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,pg_temp AS $$ DECLARE v_id uuid; BEGIN
 IF NOT public.has_role('fleet_manager') OR jsonb_typeof(p_details)<>'object' OR p_details - ARRAY['plate_number','vin','brand','model','year','vehicle_type','transmission','fuel_type','seating_capacity','daily_rate','notes'] <> '{}'::jsonb THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_id IS NULL THEN
 INSERT INTO public.vehicles(plate_number,vin,brand,model,year,vehicle_type,transmission,fuel_type,seating_capacity,daily_rate,notes,created_by,status)
 VALUES(upper(btrim(p_details->>'plate_number')),nullif(p_details->>'vin',''),btrim(p_details->>'brand'),btrim(p_details->>'model'),(p_details->>'year')::smallint,p_details->>'vehicle_type',p_details->>'transmission',p_details->>'fuel_type',(p_details->>'seating_capacity')::smallint,(p_details->>'daily_rate')::numeric,nullif(p_details->>'notes',''),auth.uid(),'available') RETURNING id INTO v_id;
 ELSE
 UPDATE public.vehicles SET plate_number=upper(btrim(p_details->>'plate_number')),vin=nullif(p_details->>'vin',''),brand=btrim(p_details->>'brand'),model=btrim(p_details->>'model'),year=(p_details->>'year')::smallint,vehicle_type=p_details->>'vehicle_type',transmission=p_details->>'transmission',fuel_type=p_details->>'fuel_type',seating_capacity=(p_details->>'seating_capacity')::smallint,daily_rate=(p_details->>'daily_rate')::numeric,notes=nullif(p_details->>'notes','') WHERE id=p_id AND status<>'retired' RETURNING id INTO v_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle unavailable or retired'; END IF;
 END IF; RETURN v_id;
END $$;
CREATE FUNCTION public.save_vehicle_photo(p_vehicle uuid,p_path text,p_caption text,p_primary boolean) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,pg_temp AS $$ DECLARE v_id uuid; BEGIN
 IF NOT public.has_role('fleet_manager') OR p_path NOT LIKE p_vehicle::text||'/%' OR p_path LIKE '%..%' OR length(p_caption)>1000 THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.vehicles WHERE id=p_vehicle AND status<>'retired' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle unavailable'; END IF;
 IF EXISTS(SELECT 1 FROM public.vehicle_images WHERE storage_path=p_path) THEN RAISE EXCEPTION 'Use a new photo path'; END IF;
 IF p_primary THEN UPDATE public.vehicle_images SET is_primary=false WHERE vehicle_id=p_vehicle; END IF;
 INSERT INTO public.vehicle_images(vehicle_id,storage_path,caption,is_primary,uploaded_by,sort_order) VALUES(p_vehicle,p_path,p_caption,p_primary,auth.uid(),coalesce((SELECT max(sort_order)+1 FROM public.vehicle_images WHERE vehicle_id=p_vehicle),0)) RETURNING id INTO v_id;
 IF p_primary THEN UPDATE public.vehicles SET primary_image_path=p_path WHERE id=p_vehicle; END IF; RETURN v_id;
END $$;
CREATE FUNCTION public.select_vehicle_photo(p_vehicle uuid,p_photo uuid) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,pg_temp AS $$ DECLARE v_path text; BEGIN
 IF NOT public.has_role('fleet_manager') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.vehicles WHERE id=p_vehicle AND status<>'retired' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle unavailable'; END IF;
 SELECT storage_path INTO v_path FROM public.vehicle_images WHERE id=p_photo AND vehicle_id=p_vehicle; IF NOT FOUND THEN RAISE EXCEPTION 'Photo unavailable'; END IF;
 UPDATE public.vehicle_images SET is_primary=(id=p_photo) WHERE vehicle_id=p_vehicle; UPDATE public.vehicles SET primary_image_path=v_path WHERE id=p_vehicle;
END $$;
CREATE FUNCTION public.prepare_rental_agreement(p_reservation uuid,p_deposit numeric) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$ DECLARE r public.reservations%ROWTYPE; c public.customers%ROWTYPE; v public.vehicles%ROWTYPE; a uuid; terms text; BEGIN
 IF NOT public.has_role('rental_officer') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_deposit IS NULL OR p_deposit<0 OR p_deposit<>round(p_deposit,2) THEN RAISE EXCEPTION 'Valid deposit required'; END IF;
 SELECT * INTO r FROM public.reservations WHERE id=p_reservation FOR UPDATE; IF NOT FOUND OR r.status<>'approved' THEN RAISE EXCEPTION 'Approved reservation required'; END IF;
 SELECT id INTO a FROM public.rental_agreements WHERE reservation_id=r.id; IF FOUND THEN RETURN a; END IF;
 SELECT * INTO c FROM public.customers WHERE id=r.customer_id; SELECT * INTO v FROM public.vehicles WHERE id=r.vehicle_id;
 IF c.verification_status<>'verified' OR c.account_status<>'active' THEN RAISE EXCEPTION 'Verified active customer required'; END IF;
 SELECT value #>> '{}' INTO terms FROM public.system_settings WHERE key='rental_terms'; IF nullif(btrim(terms),'') IS NULL THEN RAISE EXCEPTION 'Rental terms not configured'; END IF;
 INSERT INTO public.rental_agreements(agreement_number,reservation_id,terms_version,terms_snapshot,customer_snapshot,vehicle_snapshot,agreed_daily_rate,start_at,end_at,deposit_amount,status,issued_by)
 VALUES('AGR-'||to_char(now() AT TIME ZONE 'Asia/Manila','YYYY')||'-'||lpad(nextval('public.agreement_seq')::text,6,'0'),r.id,'current',terms,jsonb_build_object('customer_code',c.customer_code,'first_name',c.first_name,'last_name',c.last_name),jsonb_build_object('brand',v.brand,'model',v.model,'year',v.year),r.daily_rate_snapshot,r.pickup_at,r.return_at,p_deposit,'issued',auth.uid()) RETURNING id INTO a; RETURN a;
END $$;
CREATE FUNCTION public.admin_update_account(p_id uuid,p_status text,p_roles text[],p_reason text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,pg_temp AS $$ DECLARE v_role text; BEGIN
 IF NOT public.has_role('administrator') OR p_id=auth.uid() OR p_status NOT IN ('pending','active','suspended','deactivated') OR nullif(btrim(p_reason),'') IS NULL OR cardinality(p_roles) NOT BETWEEN 1 AND 6 THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM unnest(p_roles) r WHERE r NOT IN ('customer','rental_officer','fleet_manager','mechanic','finance_officer','administrator')) THEN RAISE EXCEPTION 'Invalid role'; END IF;
 PERFORM pg_advisory_xact_lock(61012026);
 IF EXISTS(SELECT 1 FROM public.user_roles u JOIN public.roles r ON r.id=u.role_id WHERE u.user_id=p_id AND r.code='administrator') THEN
 IF p_status<>'active' OR NOT ('administrator'=ANY(p_roles)) THEN
 IF (SELECT count(*) FROM public.profiles p JOIN public.user_roles u ON u.user_id=p.id JOIN public.roles r ON r.id=u.role_id WHERE p.status='active' AND r.code='administrator')<=1 THEN RAISE EXCEPTION 'Last active administrator cannot be removed'; END IF;
 END IF; END IF;
 UPDATE public.profiles SET status=p_status,approved_by=CASE WHEN p_status='active' THEN auth.uid() ELSE approved_by END,approved_at=CASE WHEN p_status='active' THEN now() ELSE approved_at END WHERE id=p_id; IF NOT FOUND THEN RAISE EXCEPTION 'Account unavailable'; END IF;
 DELETE FROM public.user_roles WHERE user_id=p_id AND role_id IN (SELECT id FROM public.roles WHERE NOT (code=ANY(p_roles)));
 FOREACH v_role IN ARRAY p_roles LOOP INSERT INTO public.user_roles(user_id,role_id,assigned_by) SELECT p_id,id,auth.uid() FROM public.roles WHERE code=v_role ON CONFLICT(user_id,role_id) DO NOTHING; END LOOP;
 INSERT INTO public.audit_logs(actor_id,action,table_name,record_id,new_data) VALUES(auth.uid(),'UPDATE','profiles',p_id::text,jsonb_build_object('administration_reason',p_reason));
END $$;
CREATE FUNCTION public.save_maintenance_work(p_id uuid,p_vehicle uuid,p_title text,p_description text,p_date date,p_type text,p_mechanic uuid,p_status text,p_notes text) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,pg_temp AS $$ DECLARE r public.maintenance_records%ROWTYPE;v_id uuid;manager boolean:=public.has_role('fleet_manager'); BEGIN
 IF NOT manager AND NOT public.has_role('mechanic') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF nullif(btrim(p_title),'') IS NULL OR p_date IS NULL OR p_type NOT IN ('preventive','corrective') THEN RAISE EXCEPTION 'Valid work details required'; END IF;
 IF p_mechanic IS NOT NULL AND manager AND NOT EXISTS(SELECT 1 FROM public.user_roles u JOIN public.roles ro ON ro.id=u.role_id JOIN public.profiles pr ON pr.id=u.user_id WHERE u.user_id=p_mechanic AND ro.code='mechanic' AND pr.status='active') THEN RAISE EXCEPTION 'Active mechanic required'; END IF;
 IF p_id IS NULL THEN
 IF p_status<>'requested' OR (NOT manager AND p_mechanic IS NOT NULL) THEN RAISE EXCEPTION 'New work must be requested'; END IF;
 INSERT INTO public.maintenance_records(record_code,vehicle_id,maintenance_type,title,description,requested_by,assigned_mechanic,scheduled_date,status,notes) VALUES('MNT-'||to_char(now() AT TIME ZONE 'Asia/Manila','YYYY')||'-'||lpad(nextval('public.maintenance_seq')::text,6,'0'),p_vehicle,p_type,p_title,p_description,auth.uid(),p_mechanic,p_date,'requested',p_notes) RETURNING id INTO v_id;
 ELSE
 SELECT * INTO r FROM public.maintenance_records WHERE id=p_id FOR UPDATE; IF NOT FOUND OR r.status IN ('completed','cancelled') THEN RAISE EXCEPTION 'Work unavailable or locked'; END IF;
 IF manager THEN
 IF p_status NOT IN ('requested','approved','in_progress','cancelled') OR (r.status='in_progress' AND p_status NOT IN ('in_progress','cancelled')) THEN RAISE EXCEPTION 'Invalid status transition'; END IF;
 UPDATE public.maintenance_records SET title=p_title,description=p_description,scheduled_date=p_date,assigned_mechanic=p_mechanic,status=p_status,started_at=CASE WHEN p_status='in_progress' THEN coalesce(started_at,now()) ELSE started_at END,notes=p_notes WHERE id=p_id;
 ELSE
 IF r.assigned_mechanic IS DISTINCT FROM auth.uid() OR r.status NOT IN ('approved','in_progress') OR p_status<>'in_progress' THEN RAISE EXCEPTION 'Assigned approved work required'; END IF;
 UPDATE public.maintenance_records SET status='in_progress',started_at=coalesce(started_at,now()),notes=p_notes WHERE id=p_id;
 END IF; v_id:=p_id;
 END IF; RETURN v_id;
END $$;
CREATE FUNCTION public.save_maintenance_schedule(p_id uuid,p_vehicle uuid,p_task text,p_days integer,p_km integer,p_due date,p_active boolean) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,pg_temp AS $$ DECLARE v_id uuid; BEGIN
 IF NOT public.has_role('fleet_manager') OR nullif(btrim(p_task),'') IS NULL OR (p_days IS NULL AND p_km IS NULL) OR p_days<=0 OR p_km<=0 THEN RAISE EXCEPTION 'Valid Fleet Manager schedule required'; END IF;
 IF p_id IS NULL THEN INSERT INTO public.maintenance_schedules(vehicle_id,task,interval_days,interval_km,next_due_date,active) VALUES(p_vehicle,p_task,p_days,p_km,p_due,p_active) RETURNING id INTO v_id;
 ELSE UPDATE public.maintenance_schedules SET task=p_task,interval_days=p_days,interval_km=p_km,next_due_date=p_due,active=p_active WHERE id=p_id AND vehicle_id=p_vehicle RETURNING id INTO v_id; IF NOT FOUND THEN RAISE EXCEPTION 'Schedule unavailable'; END IF; END IF; RETURN v_id;
END $$;
CREATE FUNCTION public.mark_notification_read(p_id uuid) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,pg_temp AS $$ BEGIN UPDATE public.notifications SET is_read=true WHERE id=p_id AND user_id=auth.uid(); IF NOT FOUND THEN RAISE EXCEPTION 'Notification unavailable'; END IF; END $$;
REVOKE ALL ON FUNCTION public.save_own_profile(text,text),public.save_customer_profile(jsonb),public.review_customer(uuid,text,text,text),public.save_vehicle(uuid,jsonb),public.save_vehicle_photo(uuid,text,text,boolean),public.select_vehicle_photo(uuid,uuid),public.prepare_rental_agreement(uuid,numeric),public.admin_update_account(uuid,text,text[],text),public.save_maintenance_work(uuid,uuid,text,text,date,text,uuid,text,text),public.save_maintenance_schedule(uuid,uuid,text,integer,integer,date,boolean),public.mark_notification_read(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_own_profile(text,text),public.save_customer_profile(jsonb),public.review_customer(uuid,text,text,text),public.save_vehicle(uuid,jsonb),public.save_vehicle_photo(uuid,text,text,boolean),public.select_vehicle_photo(uuid,uuid),public.prepare_rental_agreement(uuid,numeric),public.admin_update_account(uuid,text,text[],text),public.save_maintenance_work(uuid,uuid,text,text,date,text,uuid,text,text),public.save_maintenance_schedule(uuid,uuid,text,integer,integer,date,boolean),public.mark_notification_read(uuid) TO authenticated;
COMMIT;