BEGIN;
DO $$ DECLARE d text; BEGIN SELECT pg_get_functiondef('public.prepare_rental_agreement(uuid,numeric)'::regprocedure) INTO d; EXECUTE replace(d,'key=''rental_terms''','key=''rental_terms_text'''); END $$;
ALTER FUNCTION public.review_customer(uuid,text,text,text) SECURITY DEFINER;
ALTER FUNCTION public.admin_update_account(uuid,text,text[],text) SECURITY DEFINER;
GRANT USAGE ON SEQUENCE public.maintenance_seq TO authenticated;
CREATE FUNCTION public.get_assignable_mechanics() RETURNS TABLE(id uuid,full_name text) LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$ BEGIN
 IF NOT public.has_role('fleet_manager') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT p.id,p.full_name FROM public.profiles p JOIN public.user_roles u ON u.user_id=p.id JOIN public.roles r ON r.id=u.role_id WHERE p.status='active' AND r.code='mechanic' ORDER BY p.full_name,p.id LIMIT 200;
END $$;
REVOKE ALL ON FUNCTION public.get_assignable_mechanics() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_assignable_mechanics() TO authenticated;
DO $$ DECLARE d text; BEGIN SELECT pg_get_functiondef('public.save_maintenance_work(uuid,uuid,text,text,date,text,uuid,text,text)'::regprocedure) INTO d;
 d:=replace(d,'SELECT 1 FROM public.user_roles u JOIN public.roles ro ON ro.id=u.role_id JOIN public.profiles pr ON pr.id=u.user_id WHERE u.user_id=p_mechanic AND ro.code=''mechanic'' AND pr.status=''active''','SELECT 1 FROM public.get_assignable_mechanics() m WHERE m.id=p_mechanic'); EXECUTE d; END $$;
CREATE FUNCTION public.notify_rental_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$ DECLARE v_customer uuid;v_user uuid;v_title text;v_reference text; BEGIN
 IF TG_TABLE_NAME='reservations' THEN
 IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
 v_customer:=NEW.customer_id;v_reference:=NEW.reservation_code;v_title:='Reservation '||NEW.status;
 ELSIF TG_TABLE_NAME='rentals' THEN
 IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
 v_customer:=NEW.customer_id;v_reference:=NEW.rental_code;v_title:='Rental '||NEW.status;
 ELSE
 IF NEW.status<>'recorded' THEN RETURN NEW; END IF;
 SELECT customer_id INTO v_customer FROM public.invoices WHERE id=NEW.invoice_id;v_reference:=NEW.payment_code;v_title:='Payment recorded';
 END IF;
 SELECT profile_id INTO v_user FROM public.customers WHERE id=v_customer;
 IF v_user IS NOT NULL THEN INSERT INTO public.notifications(user_id,type,title,body,related_table,related_id) VALUES(v_user,'rental_update',v_title,v_reference,TG_TABLE_NAME,NEW.id); END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_rental_event() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER notify_reservation_event AFTER INSERT OR UPDATE OF status ON public.reservations FOR EACH ROW EXECUTE FUNCTION public.notify_rental_event();
CREATE TRIGGER notify_rental_event AFTER INSERT OR UPDATE OF status ON public.rentals FOR EACH ROW EXECUTE FUNCTION public.notify_rental_event();
CREATE TRIGGER notify_payment_event AFTER INSERT ON public.payments FOR EACH ROW EXECUTE FUNCTION public.notify_rental_event();
COMMIT;