BEGIN;
DO $$ DECLARE d text;f text; BEGIN FOREACH f IN ARRAY ARRAY['public.save_vehicle(uuid,jsonb)','public.save_maintenance_work(uuid,uuid,text,text,date,text,uuid,text,text)','public.save_maintenance_schedule(uuid,uuid,text,integer,integer,date,boolean)'] LOOP SELECT pg_get_functiondef(f::regprocedure) INTO d;
 IF f LIKE '%save_vehicle%' THEN d:=replace(d,'BEGIN','BEGIN p_id:=nullif(p_id,''00000000-0000-0000-0000-000000000000''::uuid);');
 ELSIF f LIKE '%save_maintenance_work%' THEN d:=replace(d,'BEGIN','BEGIN p_id:=nullif(p_id,''00000000-0000-0000-0000-000000000000''::uuid); p_mechanic:=nullif(p_mechanic,''00000000-0000-0000-0000-000000000000''::uuid);');
 ELSE d:=replace(d,'BEGIN','BEGIN p_id:=nullif(p_id,''00000000-0000-0000-0000-000000000000''::uuid); p_days:=nullif(p_days,0); p_km:=nullif(p_km,0);'); END IF; EXECUTE d; END LOOP; END $$;
COMMIT;