import { Suspense, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { toast } from "sonner";
import { Save, CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { maintenanceRecordQueryOptions } from "@/services/operations-query";
import { accessQueryOptions } from "@/services/access-query";
import { correctMaintenance, completeMaintenance } from "@/services/maintenance.functions";
import { maintenanceCorrectionSchema, maintenanceCompletionSchema } from "@/lib/schemas";
import { fromManilaInput, toManilaInput } from "@/lib/operations";
import { ConfirmDialog } from "./ConfirmDialog";
import { LoadingSkeleton } from "./LoadingSkeleton";

export function MaintenanceDialog({ id, onClose }: { id: string; onClose: () => void }) {
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader><DialogTitle>Maintenance record</DialogTitle><DialogDescription>FleetRent work order</DialogDescription></DialogHeader>
      <Suspense fallback={<LoadingSkeleton rows={5} />}><MaintenanceForm id={id} onClose={onClose} /></Suspense>
    </DialogContent>
  </Dialog>;
}

function MaintenanceForm({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: record } = useSuspenseQuery(maintenanceRecordQueryOptions(id));
  const { data: access } = useSuspenseQuery(accessQueryOptions);
  const queryClient = useQueryClient();
  const correct = useServerFn(correctMaintenance);
  const complete = useServerFn(completeMaintenance);
  const [pendingCorrection, setPendingCorrection] = useState<z.infer<typeof maintenanceCorrectionSchema> | null>(null);
  const [pendingCompletion, setPendingCompletion] = useState<z.infer<typeof maintenanceCompletionSchema> | null>(null);
  const [error, setError] = useState("");
  const canCorrect = record.status === "completed" && access.roles.includes("fleet_manager");
  const canComplete = record.status === "in_progress" && (access.roles.includes("fleet_manager") || (access.roles.includes("mechanic") && record.assigned_mechanic === access.profile.id));

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "");
    try {
      if (canComplete) {
        const parsed = maintenanceCompletionSchema.parse({ id, cost: value("cost"), notes: value("notes") });
        setPendingCompletion(parsed); return;
      }
      if (!canCorrect) return;
      const fields = {
        title: value("title"), description: value("description") || null, service_provider: value("service_provider") || null,
        scheduled_date: value("scheduled_date"), started_at: fromManilaInput(value("started_at")),
        completed_at: fromManilaInput(value("completed_at")), cost: value("cost") === "" ? null : Number(value("cost")),
        odometer_km: value("odometer_km") === "" ? null : Number(value("odometer_km")), notes: value("notes") || null,
      };
      if (fields.started_at && fields.completed_at && fields.completed_at < fields.started_at) throw new Error("Completion cannot be before the actual start time.");
      const changes = Object.fromEntries(Object.entries(fields).filter(([key, value]) => {
        const old = record[key as keyof typeof fields];
        const normalized = (key === "started_at" || key === "completed_at") && typeof old === "string" ? new Date(old).toISOString() : old;
        return value !== normalized;
      }));
      setPendingCorrection(maintenanceCorrectionSchema.parse({ id, reason: value("reason"), changes }));
    } catch (cause) {
      const message = cause instanceof z.ZodError ? cause.issues[0]?.message ?? "Check correction details" : cause instanceof Error ? cause.message : "Check correction details";
      setError(message); toast.error(message);
    }
  }

  async function save() {
    try {
      if (pendingCorrection) await correct({ data: pendingCorrection });
      else if (pendingCompletion) await complete({ data: pendingCompletion });
      else return;
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["operations"] }), queryClient.invalidateQueries({ queryKey: ["maintenance-record", id] })]);
      toast.success(pendingCorrection ? "Maintenance correction saved." : "Maintenance completed.");
      onClose();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "The change was not saved.";
      setError(message); toast.error(message); throw cause;
    }
  }

  return <>
    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"><span className="font-semibold">{record.record_code}</span><span className="capitalize text-muted-foreground">{record.status.replaceAll("_", " ")}</span></div>
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      {[['Vehicle ID', record.vehicle_id], ['Maintenance type', record.maintenance_type], ['Assigned mechanic', record.assigned_mechanic ?? "Unassigned"], ['Schedule ID', record.schedule_id ?? "None"]].map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="break-all">{value}</dd></div>)}
    </dl>
    <form onSubmit={submit} className="mt-4 space-y-4" key={record.updated_at} noValidate>
      <div className="space-y-2"><Label htmlFor="maintenance-title">Title</Label><Input id="maintenance-title" name="title" defaultValue={record.title} disabled={!canCorrect} maxLength={2000} /></div>
      <div className="space-y-2"><Label htmlFor="maintenance-description">Description</Label><Textarea id="maintenance-description" name="description" defaultValue={record.description ?? ""} disabled={!canCorrect} maxLength={2000} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="maintenance-provider">Service provider</Label><Input id="maintenance-provider" name="service_provider" defaultValue={record.service_provider ?? ""} disabled={!canCorrect} maxLength={2000} /></div>
        <div className="space-y-2"><Label htmlFor="maintenance-date">Scheduled date</Label><Input id="maintenance-date" name="scheduled_date" type="date" defaultValue={record.scheduled_date} disabled={!canCorrect} /></div>
        <div className="space-y-2"><Label htmlFor="maintenance-start">Actual start · Manila</Label><Input id="maintenance-start" name="started_at" type="datetime-local" step="0.001" defaultValue={toManilaInput(record.started_at)} disabled={!canCorrect} className="min-w-0" /></div>
        <div className="space-y-2"><Label htmlFor="maintenance-end">Actual completion · Manila</Label><Input id="maintenance-end" name="completed_at" type="datetime-local" step="0.001" defaultValue={toManilaInput(record.completed_at)} disabled={!canCorrect} className="min-w-0" /></div>
        <div className="space-y-2"><Label htmlFor="maintenance-cost">Cost · PHP</Label><Input id="maintenance-cost" name="cost" type="number" min="0" step="0.01" defaultValue={record.cost ?? ""} disabled={!canCorrect && !canComplete} /></div>
        <div className="space-y-2"><Label htmlFor="maintenance-odometer">Odometer · km</Label><Input id="maintenance-odometer" name="odometer_km" type="number" min="0" step="1" defaultValue={record.odometer_km ?? ""} disabled={!canCorrect} /></div>
      </div>
      <div className="space-y-2"><Label htmlFor="maintenance-notes">Notes</Label><Textarea id="maintenance-notes" name="notes" defaultValue={record.notes ?? ""} disabled={!canCorrect && !canComplete} maxLength={2000} /></div>
      {canCorrect && <div className="space-y-2"><Label htmlFor="maintenance-reason">Correction reason</Label><Textarea id="maintenance-reason" name="reason" required maxLength={2000} /></div>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Close</Button>{(canCorrect || canComplete) && <Button type="submit">{canCorrect ? <Save /> : <CheckCircle2 />}{canCorrect ? "Save correction" : "Complete maintenance"}</Button>}</div>
    </form>
    <ConfirmDialog open={Boolean(pendingCorrection || pendingCompletion)} onOpenChange={open => { if (!open) { setPendingCorrection(null); setPendingCompletion(null); } }} title={pendingCorrection ? "Save maintenance correction?" : "Complete maintenance?"} description={pendingCorrection ? pendingCorrection.reason : record.record_code} confirmLabel="Save" destructive={false} onConfirm={save} />
  </>;
}