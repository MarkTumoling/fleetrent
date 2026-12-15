import { Suspense, useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { INSPECTION_ITEMS, fuelLevelSchema, pickupInputSchema, returnInputSchema } from "@/lib/schemas";
import { fromManilaInput, toManilaInput } from "@/lib/operations";
import { confirmPickup, confirmReturn } from "@/services/rentals.functions";
import { handoverOptions } from "@/services/workspace-query";
import { ConfirmDialog } from "./ConfirmDialog";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { ErrorBoundary } from "./ErrorBoundary";
type Props = { id: string; reference: string; mode: "pickup" | "return"; onClose: () => void };
type Item = z.infer<typeof pickupInputSchema>["checklist"]["items"][number];
type Damage = z.infer<typeof returnInputSchema>["damage"][number];
function HandoverForm({ id, reference, mode, onClose }: Props) {
  const { data: eligibility } = useSuspenseQuery(handoverOptions(id, mode));
  const [odometer, setOdometer] = useState(String(eligibility.odometer));
  const [fuel, setFuel] = useState<z.infer<typeof fuelLevelSchema>>("full");
  const [items, setItems] = useState<Item[]>(INSPECTION_ITEMS.map(item => ({ item, condition: "ok", remarks: "" })));
  const [damage, setDamage] = useState<Damage[]>([]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [returnedAt, setReturnedAt] = useState(toManilaInput(new Date().toISOString()));
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<z.infer<typeof pickupInputSchema> | z.infer<typeof returnInputSchema> | null>(null);
  const pickup = useServerFn(confirmPickup); const returnVehicle = useServerFn(confirmReturn); const client = useQueryClient();
  async function save() {
    if (!pending) return;
    try {
      if ("reservation" in pending) await pickup({ data: pending }); else await returnVehicle({ data: pending });
      await Promise.all([client.invalidateQueries({ queryKey: ["operations"] }), client.invalidateQueries({ queryKey: ["staff-dashboard"] }), client.invalidateQueries({ queryKey: ["handover"] }), client.invalidateQueries({ queryKey: ["staff-inspections"] })]);
      toast.success(mode === "pickup" ? "Pickup confirmed." : "Return confirmed and invoice created."); onClose();
    } catch (cause) { const message = cause instanceof Error ? cause.message : "The handover was not saved."; setError(message); toast.error(message); throw cause; }
  }
  return <form className="space-y-5" onSubmit={e => { e.preventDefault(); setError(""); try {
    if (!odometer.trim()) throw new Error("Enter the odometer reading.");
    const base = { odometer: Number(odometer), fuel, checklist: { items } };
    if (mode === "pickup") setPending(pickupInputSchema.parse({ ...base, reservation: id, checklist: { items, customer_acknowledged: acknowledged } }));
    else { const time = fromManilaInput(returnedAt); if (!time) throw new Error("Enter the actual return time."); setPending(returnInputSchema.parse({ ...base, rental: id, returnedAt: time, damage, checklist: { items, notes } })); }
  } catch (cause) { setError(cause instanceof z.ZodError ? cause.issues[0]?.message ?? "Check your details." : cause instanceof Error ? cause.message : "Check your details."); } }}>
    {!eligibility.eligible && <p role="alert" className="rounded-md border border-destructive p-3 text-sm text-destructive">{mode === "pickup" ? "A valid issued or signed rental agreement is required. Preparation is not available without an approved agreement workflow." : "A recorded pickup and active rental are required."}</p>}
    {eligibility.agreement && <p className="text-sm text-muted-foreground">Agreement: {eligibility.agreement}</p>}
    <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="handover-odometer">Odometer (km)</Label><Input id="handover-odometer" type="number" min={eligibility.odometer} value={odometer} onChange={e => setOdometer(e.target.value)} required /></div><div><Label>Fuel level</Label><Select value={fuel} onValueChange={v => setFuel(fuelLevelSchema.parse(v))}><SelectTrigger aria-label="Fuel level"><SelectValue/></SelectTrigger><SelectContent>{fuelLevelSchema.options.map(v => <SelectItem key={v} value={v}>{v.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select></div></div>
    {mode === "return" && <div><Label htmlFor="actual-return">Actual return time (Manila)</Label><Input id="actual-return" type="datetime-local" step="0.001" value={returnedAt} onChange={e => setReturnedAt(e.target.value)} required /></div>}
    <fieldset className="space-y-3"><legend className="mb-3 font-semibold">Vehicle inspection</legend>{items.map((item, index) => <div key={item.item} className="grid items-center gap-2 border-b pb-3 sm:grid-cols-[100px_150px_1fr]"><Label className="capitalize">{item.item}</Label><Select value={item.condition} onValueChange={v => setItems(items.map((x,i) => i === index ? { ...x, condition: z.enum(["ok", "minor_issue", "damaged"]).parse(v) } : x))}><SelectTrigger aria-label={`${item.item} condition`}><SelectValue/></SelectTrigger><SelectContent>{["ok", "minor_issue", "damaged"].map(v => <SelectItem key={v} value={v}>{v.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select><Input aria-label={`${item.item} remarks`} placeholder="Remarks" value={item.remarks ?? ""} onChange={e => setItems(items.map((x,i) => i === index ? { ...x, remarks: e.target.value } : x))}/></div>)}</fieldset>
    {mode === "pickup" ? <label className="flex items-center gap-3 text-sm"><Checkbox checked={acknowledged} onCheckedChange={v => setAcknowledged(v === true)}/>Customer acknowledged the inspection and release</label> : <><div className="flex items-center justify-between"><h3 className="font-semibold">Damage assessments</h3><Button type="button" size="sm" variant="outline" disabled={damage.length >= 20} onClick={() => setDamage([...damage, { description: "", severity: "minor" }])}><Plus/>Add damage</Button></div>{damage.map((d,index) => <div key={index} className="space-y-3 border-b pb-4"><Textarea aria-label={`Damage ${index+1} description`} placeholder="Damage description" value={d.description} onChange={e => setDamage(damage.map((x,i) => i===index ? {...x,description:e.target.value} : x))}/><div className="flex flex-wrap gap-2"><Select value={d.severity} onValueChange={v => setDamage(damage.map((x,i) => i===index ? {...x,severity:z.enum(["minor","moderate","major"]).parse(v)} : x))}><SelectTrigger aria-label={`Damage ${index+1} severity`} className="w-36"><SelectValue/></SelectTrigger><SelectContent>{["minor","moderate","major"].map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select><Input className="w-40" type="number" min="0" step="0.01" aria-label={`Damage ${index+1} assessed cost`} placeholder="Cost (optional)" value={d.assessed_cost ?? ""} onChange={e => setDamage(damage.map((x,i) => { if(i!==index)return x; const {assessed_cost: _cost,...rest}=x; return e.target.value ? {...rest,assessed_cost:Number(e.target.value)} : rest; }))}/><Button type="button" variant="ghost" size="icon" aria-label={`Remove damage ${index+1}`} onClick={() => setDamage(damage.filter((_,i) => i!==index))}><Trash2/></Button></div></div>)}<Label htmlFor="return-notes">Return notes</Label><Textarea id="return-notes" value={notes} onChange={e=>setNotes(e.target.value)}/></>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!eligibility.eligible}>Review {mode}</Button></div>
    <ConfirmDialog open={Boolean(pending)} onOpenChange={open => { if (!open) setPending(null); }} title={`Confirm ${mode} · ${reference}`} description={mode === "return" ? "Save the return, inspection and damage assessments. The system calculates penalties and issues the invoice." : "Release the vehicle and save the rental and pickup inspection."} confirmLabel={`Confirm ${mode}`} destructive={false} onConfirm={save}/>
  </form>;
}
export function HandoverDialog(props: Props) { return <Dialog open onOpenChange={open=>{if(!open)props.onClose();}}><DialogContent className={`fr-handover-dialog ${props.mode === "return" ? "fr-return-dialog" : "fr-pickup-dialog"} max-h-[90dvh] overflow-y-auto sm:max-w-3xl`}><DialogHeader><DialogTitle>{props.mode === "pickup" ? "Vehicle pickup" : "Vehicle return"}</DialogTitle><DialogDescription>{props.reference}</DialogDescription></DialogHeader><ErrorBoundary><Suspense fallback={<LoadingSkeleton rows={6}/>}><HandoverForm {...props}/></Suspense></ErrorBoundary></DialogContent></Dialog>; }
