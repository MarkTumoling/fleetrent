import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { decideOperation } from "@/services/operations.functions";
import { operationDecisionSchema } from "@/lib/schemas";
import type { OperationRow } from "@/lib/operations";
import { ConfirmDialog } from "./ConfirmDialog";

export type OperationAction = z.infer<typeof operationDecisionSchema>["action"];
const LABELS: Record<OperationAction, string> = { approve: "Approve reservation", reject: "Reject reservation", cancel: "Cancel reservation", availability: "Set availability", void: "Void payment", waive: "Waive penalty" };
export function OperationActionDialog({ row, action, onClose }: { row: OperationRow; action: OperationAction; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState<"available" | "unavailable" | "retired">("unavailable");
  const [pending, setPending] = useState<z.infer<typeof operationDecisionSchema> | null>(null);
  const [error, setError] = useState("");
  const decide = useServerFn(decideOperation);
  const queryClient = useQueryClient();
  async function save() {
    if (!pending) return;
    try {
      await decide({ data: pending });
      await queryClient.invalidateQueries({ queryKey: ["operations"] });
      toast.success("Change saved."); onClose();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "The change was not saved.";
      setError(message); toast.error(message); throw cause;
    }
  }
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className={action === "availability" ? "fr-fleet-availability-dialog" : undefined}>
    <DialogHeader><DialogTitle>{LABELS[action]}</DialogTitle><DialogDescription>{row.reference}</DialogDescription></DialogHeader>
    <form className="space-y-4" onSubmit={event => {
      event.preventDefault(); setError("");
      const parsed = operationDecisionSchema.safeParse({ id: row.id, action, reason: action === "approve" ? "Reservation approved" : reason, ...(action === "availability" ? { status } : {}) });
      if (parsed.success) setPending(parsed.data);
      else { const message = parsed.error.issues[0]?.message ?? "Check your details."; setError(message); toast.error(message); }
    }}>
      {action === "availability" && <div className="space-y-2"><Label>Availability</Label><Select value={status} onValueChange={value => { if (value === "available" || value === "unavailable" || value === "retired") setStatus(value); }}><SelectTrigger aria-label="Availability"><SelectValue /></SelectTrigger><SelectContent>{["available", "unavailable", "retired"].map(value => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></div>}
      {action !== "approve" && <div className="space-y-2"><Label htmlFor="operation-reason">Reason</Label><Textarea id="operation-reason" value={reason} onChange={event => setReason(event.target.value)} maxLength={2000} required /></div>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Close</Button><Button type="submit"><Check />{LABELS[action]}</Button></div>
    </form>
    <ConfirmDialog open={Boolean(pending)} onOpenChange={open => { if (!open) setPending(null); }} title={`${LABELS[action]}?`} description={action === "approve" ? row.reference : reason} confirmLabel="Confirm" destructive={action !== "approve"} onConfirm={save} />
  </DialogContent></Dialog>;
}