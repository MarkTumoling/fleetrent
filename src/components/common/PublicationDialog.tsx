import { Suspense, useState } from "react";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { getVehiclePublication, setVehiclePublication } from "@/services/publication.functions";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { ErrorState } from "./ErrorState";
import { ConfirmDialog } from "./ConfirmDialog";
export function PublicationDialog({ id, onClose }: { id: string; onClose: () => void }) {
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="fr-fleet-publication-dialog max-h-[90vh] overflow-y-auto">
        <DialogTitle>Public vehicle catalog</DialogTitle>
        <DialogDescription>
          Approve vehicle information and public-safe photos for visitors.
        </DialogDescription>
        <Suspense fallback={<LoadingSkeleton />}>
          <PublicationLoader id={id} onClose={onClose} />
        </Suspense>
      </DialogContent>
    </Dialog>
  );
}
function PublicationLoader({ id, onClose }: { id: string; onClose: () => void }) {
  const query = useQuery(
    queryOptions({
      queryKey: ["vehicle-publication", id],
      queryFn: () => getVehiclePublication({ data: { id } }),
      retry: false,
      staleTime: 0,
    }),
  );
  if (query.isPending) return <LoadingSkeleton />;
  if (query.error)
    return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
  return <PublicationContent id={id} onClose={onClose} data={query.data} />;
}
function PublicationContent({
  id,
  onClose,
  data,
}: {
  id: string;
  onClose: () => void;
  data: Awaited<ReturnType<typeof getVehiclePublication>>;
}) {
  const [ids, setIds] = useState(data.approvedIds);
  const save = useServerFn(setVehiclePublication);
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: (publish: boolean) =>
      save({ data: { vehicle: id, publish, photoIds: publish ? ids : [] } }),
    onSuccess: async (_, publish) => {
      await Promise.all(
        ["vehicle-publication", "catalog", "vehicle"].map((key) =>
          qc.invalidateQueries({ queryKey: [key] }),
        ),
      );
      toast.success(publish ? "Vehicle published." : "Vehicle withdrawn from public results.");
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="space-y-5">
      <div>
        <p className="font-semibold">
          {data.vehicle.brand} {data.vehicle.model}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {data.published ? "Published" : "Unpublished"} · {data.vehicle.status}
        </p>
      </div>
      <p className="text-sm">
        Selected photographs and their captions are approved for public display. Existing public
        image URLs remain public after withdrawal.
      </p>
      <div className="space-y-3">
        {data.photos.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No vehicle photos. The catalog will display a photo placeholder.
          </p>
        ) : (
          data.photos.map((p) => (
            <label key={p.id} className="flex items-start gap-3 rounded-lg border p-3">
              <Checkbox
                checked={ids.includes(p.id)}
                onCheckedChange={(checked) =>
                  setIds((old) => (checked ? [...old, p.id] : old.filter((v) => v !== p.id)))
                }
                aria-label={`Approve photo ${p.caption ?? p.id}`}
              />
              <div className="min-w-0">
                <img
                  src={`${import.meta.env["VITE_SUPABASE_URL"]}/storage/v1/object/public/vehicle-images/${p.storage_path.split("/").map(encodeURIComponent).join("/")}`}
                  alt={p.caption ?? "Vehicle photo"}
                  className="mb-2 aspect-video w-full object-cover"
                />
                <span className="break-words text-sm">{p.caption ?? "No caption"}</span>
              </div>
            </label>
          ))
        )}
      </div>
      {data.photos.length > 30 && (
        <p className="text-sm text-warning">
          Only the first 31 photos are shown; approve at most 30.
        </p>
      )}
      {mutation.error && (
        <p role="alert" className="text-sm text-danger">
          {mutation.error.message}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        {data.published && (
          <ConfirmDialog
            title="Withdraw this vehicle?"
            description="It will no longer appear in public catalog results. Public photo URLs remain accessible."
            confirmLabel="Withdraw"
            trigger={
              <Button variant="outline" disabled={mutation.isPending}>
                Withdraw
              </Button>
            }
            onConfirm={async () => {
              await mutation.mutateAsync(false);
            }}
          />
        )}
        <ConfirmDialog
          title="Publish approved vehicle information?"
          description="The vehicle specifications, current rate, availability label and selected photos will be visible to anyone."
          destructive={false}
          confirmLabel="Publish"
          trigger={
            <Button
              disabled={mutation.isPending || data.vehicle.status === "retired" || ids.length > 30}
            >
              {data.published ? "Update publication" : "Publish vehicle"}
            </Button>
          }
          onConfirm={async () => {
            await mutation.mutateAsync(true);
          }}
        />
      </div>
    </div>
  );
}
