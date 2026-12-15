import { z } from "zod";
import { moneySchema, phPhoneSchema, plateNumberSchema, requiredReasonSchema } from "./schemas";
const text = z.string().trim().min(1).max(2000);
const optionalId = z.string().transform(v => v || null).pipe(z.uuid().nullable());
export const vehicleDetailsSchema = z.object({ plate_number: plateNumberSchema, vin: z.string().max(100), brand: text, model: text, year: z.coerce.number().int().min(1990).max(2100), vehicle_type: z.enum(["sedan","suv","van","pickup","hatchback","luxury"]), transmission: z.enum(["manual","automatic"]), fuel_type: z.enum(["gasoline","diesel","hybrid","electric"]), seating_capacity: z.coerce.number().int().min(1).max(20), daily_rate: moneySchema.refine(v=>v>0,"Daily rate must be positive"), notes: z.string().max(2000) }).strict();
const customerIdNumberSchema = z.string().trim().min(1, "Identification number is required.").max(30);
const customerLicenseNumberSchema = z.string().trim().transform(v => v.toUpperCase().replace(/\\s+/g, "")).pipe(
 z.string().min(8, "Enter a valid driver's license number.").max(20, "License number must not exceed 20 characters.").regex(/^[A-Z0-9-]+$/, "Use only letters, numbers and hyphens.")
);
export const customerDetailsSchema=z.object({first_name:text,last_name:text,birth_date:z.iso.date(),address:text,contact_phone:phPhoneSchema,contact_email:z.union([z.email(),z.literal("")]),id_type:z.enum(["passport","national_id","umid","other"]),id_number:customerIdNumberSchema,license_number:customerLicenseNumberSchema,license_expiry:z.iso.date(),license_image_path:z.string().max(1024).refine(p=>!p.includes("..")&&!p.includes("\\\\")).default("")}).strict().superRefine((v,ctx)=>{
 const valid = v.id_type === "passport" ? /^[A-Z0-9]{9}$/i.test(v.id_number) :
  v.id_type === "national_id" ? /^\\d{16}$/.test(v.id_number) :
  v.id_type === "umid" ? /^\\d{12}$/.test(v.id_number) :
  /^[A-Z0-9-]{1,30}$/i.test(v.id_number);
 if (!valid) ctx.addIssue({code:"custom",path:["id_number"],message:v.id_type === "passport" ? "Passport number must be 9 letters or numbers." : v.id_type === "national_id" ? "Use the 16-digit National ID Card Number (PCN)." : v.id_type === "umid" ? "UMID number must be 12 digits." : "Use up to 30 letters, numbers or hyphens."});
});
export const managedInputSchema=z.discriminatedUnion("action",[
 z.object({action:z.literal("vehicle"),id:z.uuid().nullable(),values:vehicleDetailsSchema}),
 z.object({action:z.literal("profile"),id:z.null(),values:z.object({full_name:z.string().trim().min(2).max(120),phone:z.union([phPhoneSchema,z.literal("")])}).strict()}),
 z.object({action:z.literal("customer"),id:z.null(),values:customerDetailsSchema}),
 z.object({action:z.literal("review"),id:z.uuid(),values:z.object({verification:z.enum(["unverified","pending","verified","rejected"]),account:z.enum(["active","blacklisted","inactive"]),reason:requiredReasonSchema}).strict()}),
 z.object({action:z.literal("account"),id:z.uuid(),values:z.object({status:z.enum(["pending","active","suspended","deactivated"]),roles:z.array(z.enum(["customer","rental_officer","fleet_manager","mechanic","finance_officer","administrator"])).min(1).max(6),reason:requiredReasonSchema}).strict()}),
 z.object({action:z.literal("agreement"),id:z.uuid(),values:z.object({deposit:moneySchema}).strict()}),
 z.object({action:z.literal("terms"),id:z.null(),values:z.object({terms:z.string().trim().min(20).max(20000),reason:requiredReasonSchema}).strict()}),
 z.object({action:z.literal("maintenance"),id:z.uuid().nullable(),values:z.object({vehicle:z.uuid(),title:text,description:z.string().max(2000),date:z.iso.date(),type:z.enum(["preventive","corrective"]),mechanic:optionalId,status:z.enum(["requested","approved","in_progress","cancelled"]),notes:z.string().max(2000)}).strict()}),
 z.object({action:z.literal("schedule"),id:z.uuid().nullable(),values:z.object({vehicle:z.uuid(),task:text,days:z.string().transform(v=>v?Number(v):null).pipe(z.number().int().positive().nullable()),km:z.string().transform(v=>v?Number(v):null).pipe(z.number().int().positive().nullable()),due:z.iso.date(),active:z.boolean()}).strict().refine(v=>v.days!==null||v.km!==null,"Set a day or kilometre interval")}),
 z.object({action:z.literal("complete"),id:z.uuid(),values:z.object({}).strict()}),
]);
export type ManagedAction=z.infer<typeof managedInputSchema>["action"];
export type ManagedInput=z.infer<typeof managedInputSchema>;
export type Field={name:string;label:string;type?:"text"|"number"|"date"|"textarea"|"roles"|"checkbox";options?:readonly string[];required?:boolean};
export const MANAGED_FIELDS:Record<ManagedAction,Field[]>={
 vehicle:[{name:"plate_number",label:"Plate number"},{name:"vin",label:"VIN",required:false},{name:"brand",label:"Brand"},{name:"model",label:"Model"},{name:"year",label:"Year",type:"number"},{name:"vehicle_type",label:"Category",options:vehicleDetailsSchema.shape.vehicle_type.options},{name:"transmission",label:"Transmission",options:["manual","automatic"]},{name:"fuel_type",label:"Fuel",options:["gasoline","diesel","hybrid","electric"]},{name:"seating_capacity",label:"Seats",type:"number"},{name:"daily_rate",label:"Daily rate (PHP)",type:"number"},{name:"notes",label:"Notes",type:"textarea",required:false}],
 profile:[{name:"full_name",label:"Display name"},{name:"phone",label:"Phone",required:false}],
 customer:[{name:"first_name",label:"First name"},{name:"last_name",label:"Last name"},{name:"birth_date",label:"Birth date",type:"date"},{name:"address",label:"Address",type:"textarea"},{name:"contact_phone",label:"Contact phone"},{name:"contact_email",label:"Contact email",required:false},{name:"id_type",label:"Identification type",options:["passport","national_id","umid","other"]},{name:"id_number",label:"Identification number"},{name:"license_number",label:"License number"},{name:"license_expiry",label:"License expiry",type:"date"}],
 review:[{name:"verification",label:"Verification",options:["unverified","pending","verified","rejected"]},{name:"account",label:"Account status",options:["active","blacklisted","inactive"]},{name:"reason",label:"Review reason",type:"textarea"}],
 account:[{name:"status",label:"Account status",options:["pending","active","suspended","deactivated"]},{name:"roles",label:"Assigned roles",type:"roles"},{name:"reason",label:"Change reason",type:"textarea"}],
 agreement:[{name:"deposit",label:"Deposit (PHP)",type:"number"}],terms:[{name:"terms",label:"Rental terms",type:"textarea"},{name:"reason",label:"Change reason",type:"textarea"}],
 maintenance:[{name:"vehicle",label:"Vehicle"},{name:"title",label:"Work title"},{name:"description",label:"Description",type:"textarea",required:false},{name:"date",label:"Scheduled date",type:"date"},{name:"type",label:"Maintenance type",options:["preventive","corrective"]},{name:"mechanic",label:"Assigned mechanic",required:false},{name:"status",label:"Status",options:["requested","approved","in_progress","cancelled"]},{name:"notes",label:"Notes",type:"textarea",required:false}],
 schedule:[{name:"vehicle",label:"Vehicle"},{name:"task",label:"Task"},{name:"days",label:"Interval (days)",type:"number",required:false},{name:"km",label:"Interval (km)",type:"number",required:false},{name:"due",label:"Next due date",type:"date"},{name:"active",label:"Active",type:"checkbox"}],complete:[]
};
export const MANAGED_TITLES:Record<ManagedAction,string>={vehicle:"Vehicle information",profile:"Personal profile",customer:"Customer details",review:"Review customer",account:"Account and roles",agreement:"Prepare rental agreement",terms:"Rental terms",maintenance:"Maintenance work",schedule:"Maintenance schedule",complete:"Complete returned rental"};
