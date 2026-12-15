import { Suspense, useState } from "react";
import { useSuspenseQuery, queryOptions, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { z } from "zod";
import {
  managedInputSchema,
  MANAGED_FIELDS,
  MANAGED_TITLES,
  type ManagedAction,
  type ManagedInput,
} from "@/lib/managed-forms";
import { getManagedContext, saveManagedRecord } from "@/services/manage.functions";
import { ROLES, ROLE_LABELS } from "@/lib/permissions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { ConfirmDialog } from "./ConfirmDialog";
import { ErrorBoundary } from "./ErrorBoundary";
import { LoadingSkeleton } from "./LoadingSkeleton";
type Props = {
  action: ManagedAction;
  id?: string | null;
  initial?: Record<string, unknown>;
  onClose: () => void;
};
function ManagedForm({
  action,
  id = null,
  initial = {},
  onClose,
  options,
}: Props & { options?: Awaited<ReturnType<typeof getManagedContext>> }) {
  const [values, setValues] = useState<Record<string, unknown>>(() => {
    const v: Record<string, unknown> = { ...initial };
    for (const f of MANAGED_FIELDS[action])
      v[f.name] ??=
        f.options?.[0] ?? (f.type === "roles" ? ["customer"] : f.type === "checkbox" ? true : "");
    if (action === "agreement") v["deposit"] ??= "0";
    return v;
  });
  const [error, setError] = useState("");
  const [pending, setPending] = useState<ManagedInput | null>(null);
  const save = useServerFn(saveManagedRecord);
  const client = useQueryClient();
  const selectedRoles = (name: string): string[] => {
    const value = values[name];
    return Array.isArray(value)
      ? value.filter((role): role is string => typeof role === "string")
      : [];
  };
  const set = (name: string, value: unknown) => setValues((prev) => ({ ...prev, [name]: value }));
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        try {
          setPending(managedInputSchema.parse({ action, id, values }));
        } catch (cause) {
          setError(
            cause instanceof z.ZodError
              ? (cause.issues[0]?.message ?? "Check required details.")
              : "Check required details.",
          );
        }
      }}
    >
      {action === "agreement" && (
        <p className="text-sm text-muted-foreground">
          Issue the current rental terms and agreed reservation rate. Existing issued agreements
          remain unchanged.
        </p>
      )}
      {action === "complete" && (
        <p className="text-sm text-muted-foreground">
          The rental must be returned, fully paid and have no open damage assessment.
        </p>
      )}
      {options?.truncated && (
        <p className="text-sm text-muted-foreground">Showing the first 200 eligible vehicles.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {MANAGED_FIELDS[action].map((f) => {
          const choices =
            f.name === "vehicle" && options
              ? options.vehicles.map((v) => ({
                  value: v.id,
                  label: `${v.plate_number} · ${v.brand} ${v.model}`,
                }))
              : f.name === "mechanic" && options
                ? options.mechanics.map((m) => ({ value: m.id, label: m.full_name }))
                : f.options?.map((v) => ({ value: v, label: v.replaceAll("_", " ") }));
          return (
            <div
              key={f.name}
              className={f.type === "textarea" || f.type === "roles" ? "sm:col-span-2" : "min-w-0"}
            >
              <Label htmlFor={`managed-${f.name}`}>{f.label}</Label>
              {f.type === "roles" ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {ROLES.map((role) => (
                    <label key={role} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={selectedRoles(f.name).includes(role)}
                        onCheckedChange={(checked) => {
                          const current = selectedRoles(f.name);
                          set(
                            f.name,
                            checked ? [...current, role] : current.filter((r) => r !== role),
                          );
                        }}
                      />
                      {ROLE_LABELS[role]}
                    </label>
                  ))}
                </div>
              ) : f.type === "checkbox" ? (
                <Checkbox
                  id={`managed-${f.name}`}
                  checked={Boolean(values[f.name])}
                  onCheckedChange={(v) => set(f.name, v === true)}
                />
              ) : choices ? (
                <Select
                  value={String(values[f.name] || "none")}
                  onValueChange={(v) => set(f.name, v === "none" ? "" : v)}
                >
                  <SelectTrigger id={`managed-${f.name}`} aria-label={f.label}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {f.required === false && <SelectItem value="none">Unassigned</SelectItem>}
                    {choices.map((v) => (
                      <SelectItem key={v.value} value={v.value}>
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : f.type === "textarea" ? (
                <Textarea
                  id={`managed-${f.name}`}
                  value={String(values[f.name] ?? "")}
                  onChange={(e) => set(f.name, e.target.value)}
                  required={f.required !== false}
                  className="min-h-24"
                />
              ) : (
                <Input
                  id={`managed-${f.name}`}
                  type={f.type ?? "text"}
                  inputMode={["phone", "contact_phone"].includes(f.name) ? "numeric" : ["id_number", "license_number"].includes(f.name) ? "text" : undefined}
                  maxLength={["phone", "contact_phone"].includes(f.name) ? 11 : f.name === "id_number" ? (values.id_type === "passport" ? 9 : values.id_type === "national_id" ? 16 : values.id_type === "umid" ? 12 : 30) : f.name === "license_number" ? 20 : undefined}
                  step={f.type === "number" ? "0.01" : undefined}
                  value={String(values[f.name] ?? "")}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const next = ["phone", "contact_phone"].includes(f.name) ? raw.replace(/\\D/g, "").slice(0, 11) :
                      f.name === "id_number" && ["national_id", "umid"].includes(String(values.id_type)) ? raw.replace(/\\D/g, "").slice(0, String(values.id_type) === "national_id" ? 16 : 12) :
                      f.name === "id_number" ? raw.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, values.id_type === "passport" ? 9 : 30) :
                      f.name === "license_number" ? raw.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20) : raw;
                    set(f.name, next);
                  }}
                  required={f.required !== false}
                />
              )}
            </div>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Review save</Button>
      </div>
      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title={`Save ${MANAGED_TITLES[action].toLowerCase()}?`}
        description="Save these changes using your authorized FleetRent account."
        confirmLabel="Save"
        destructive={action === "account" || action === "complete"}
        onConfirm={async () => {
          if (!pending) return;
          try {
            await save({ data: pending });
            await client.invalidateQueries();
            toast.success("Saved successfully.");
            onClose();
          } catch (cause) {
            const message = cause instanceof Error ? cause.message : "Not saved.";
            setError(message);
            toast.error(message);
            throw cause;
          }
        }}
      />
    </form>
  );
}

function ContextForm(props: Props) {
  const { data } = useSuspenseQuery(
    queryOptions({
      queryKey: ["managed", props.action, props.id],
      queryFn: () =>
        getManagedContext({
          data: {
            kind: props.action === "vehicle" ? "vehicle" : "maintenance",
            id: props.action === "schedule" ? null : (props.id ?? null),
          },
        }),
    }),
  );

  const record = props.action === "vehicle" ? data.vehicle : data.maintenance;

  const initial = record
    ? props.action === "vehicle"
      ? (() => {
          const { id: _recordId, ...vehicleFields } = record;
          return {
            ...vehicleFields,
            vin: data.vehicle?.vin ?? "",
            notes: data.vehicle?.notes ?? "",
          };
        })()
      : {
          vehicle: data.maintenance?.vehicle_id,
          title: data.maintenance?.title,
          description: data.maintenance?.description ?? "",
          date: data.maintenance?.scheduled_date,
          type: data.maintenance?.maintenance_type,
          mechanic: data.maintenance?.assigned_mechanic ?? "",
          status: data.maintenance?.status,
          notes: data.maintenance?.notes ?? "",
        }
    : props.initial;

  return <ManagedForm {...props} {...(initial ? { initial } : {})} options={data} />;
}

export function ManagedFormDialog(props: Props) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <DialogContent
        className={`fr-staff-dialog max-h-[90dvh] overflow-y-auto sm:max-w-2xl ${props.action === "vehicle" ? "fr-fleet-edit-dialog" : ""}`}
      >
        <DialogHeader>
          <DialogTitle>{MANAGED_TITLES[props.action]}</DialogTitle>
          <DialogDescription>FleetRent authorized record update</DialogDescription>
        </DialogHeader>
        <ErrorBoundary>
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            {["vehicle", "maintenance", "schedule"].includes(props.action) ? (
              <ContextForm {...props} />
            ) : (
              <ManagedForm {...props} />
            )}
          </Suspense>
        </ErrorBoundary>
      </DialogContent>
    </Dialog>
  );
}
