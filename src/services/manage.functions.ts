import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { managedInputSchema } from "@/lib/managed-forms";
export const saveManagedRecord=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => managedInputSchema.parse(input)).handler(async({data,context})=>{
 const db=context.supabase;let error;let id:string|null=null;
 switch(data.action){
 case "vehicle":{const r=await db.rpc("save_vehicle",{p_id:data.id ?? "00000000-0000-0000-0000-000000000000",p_details:data.values});error=r.error;id=r.data;break;}
 case "profile":({error}=await db.rpc("save_own_profile",{p_name:data.values.full_name,p_phone:data.values.phone}));break;
 case "customer":{const r=await db.rpc("save_customer_profile",{p_details:data.values});error=r.error;id=r.data;break;}
 case "review":({error}=await db.rpc("review_customer",{p_id:data.id,p_verification:data.values.verification,p_account:data.values.account,p_reason:data.values.reason}));break;
 case "account":({error}=await db.rpc("admin_update_account",{p_id:data.id,p_status:data.values.status,p_roles:data.values.roles,p_reason:data.values.reason}));break;
 case "agreement":{const r=await db.rpc("prepare_rental_agreement",{p_reservation:data.id,p_deposit:data.values.deposit});error=r.error;id=r.data;break;}
 case "terms":({error}=await db.rpc("save_system_terms",{p_terms:data.values.terms,p_reason:data.values.reason}));break;
 case "maintenance":{const v=data.values;const r=await db.rpc("save_maintenance_work",{p_id:data.id ?? "00000000-0000-0000-0000-000000000000",p_vehicle:v.vehicle,p_title:v.title,p_description:v.description,p_date:v.date,p_type:v.type,p_mechanic:v.mechanic ?? "00000000-0000-0000-0000-000000000000",p_status:v.status,p_notes:v.notes});error=r.error;id=r.data;break;}
 case "schedule":{const v=data.values;const r=await db.rpc("save_maintenance_schedule",{p_id:data.id ?? "00000000-0000-0000-0000-000000000000",p_vehicle:v.vehicle,p_task:v.task,p_days:v.days ?? 0,p_km:v.km ?? 0,p_due:v.due,p_active:v.active});error=r.error;id=r.data;break;}
 case "complete":({error}=await db.rpc("complete_returned_rental",{p_id:data.id}));break;
 }
 if(error)throw new Error("The record was not saved. Check your role, required details and the record's current status.");return {saved:true,id};
});
export const getManagedContext=createServerFn({method:"GET"}).middleware([requireSupabaseAuth]).inputValidator(z.object({kind:z.enum(["vehicle","maintenance"]),id:z.uuid().nullable()})).handler(async({data,context})=>{
 const db=context.supabase;const access=await db.rpc("has_any_role",{_roles:data.kind==="vehicle"?["fleet_manager"]:["fleet_manager","mechanic"]});if(access.error||!access.data)throw new Error("Not allowed.");
 let vehicle=null;let maintenance=null;
 if(data.id){if(data.kind==="vehicle"){const r=await db.from("vehicles").select("id,plate_number,vin,brand,model,year,vehicle_type,transmission,fuel_type,seating_capacity,daily_rate,notes").eq("id",data.id).single();if(r.error)throw new Error("Vehicle unavailable.");vehicle=r.data;}else{const r=await db.from("maintenance_records").select("id,vehicle_id,title,description,scheduled_date,maintenance_type,assigned_mechanic,status,notes").eq("id",data.id).single();if(r.error)throw new Error("Maintenance unavailable.");maintenance=r.data;}}
 const manager=await db.rpc("has_role",{_role:"fleet_manager"});
 const [vehicles,mechanics]=await Promise.all([db.from("vehicles").select("id,plate_number,brand,model").neq("status","retired").order("plate_number").limit(201),manager.data?db.rpc("get_assignable_mechanics"):Promise.resolve({data:[],error:null})]);if(vehicles.error||mechanics.error)throw new Error("Work options unavailable.");
 return {vehicle,maintenance,vehicles:(vehicles.data??[]).slice(0,200),mechanics:mechanics.data??[],truncated:(vehicles.data?.length??0)>200};
});
export const getAgreement=createServerFn({method:"GET"}).middleware([requireSupabaseAuth]).inputValidator(z.object({reservation:z.uuid()})).handler(async({data,context})=>{const r=await context.supabase.from("rental_agreements").select("id,agreement_number,status,terms_snapshot,agreed_daily_rate,start_at,end_at,deposit_amount").eq("reservation_id",data.reservation).maybeSingle();if(r.error)throw new Error("Agreement unavailable.");return r.data;});
export const markRead=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.uuid()})).handler(async({data,context})=>{const r=await context.supabase.rpc("mark_notification_read",{p_id:data.id});if(r.error)throw new Error("Notification was not updated.");return {saved:true};});
