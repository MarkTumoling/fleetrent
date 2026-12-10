import { useState, type ReactNode } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";

export function ConfirmDialog({ trigger, title, description, confirmLabel = "Confirm", destructive = true, onConfirm, open, onOpenChange }: {
  trigger?: ReactNode | undefined; title: string; description?: string | undefined; confirmLabel?: string | undefined; destructive?: boolean | undefined;
  onConfirm: () => void | Promise<void>; open?: boolean | undefined; onOpenChange?: (o: boolean) => void;
}) {
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const [inner, setInner] = useState(false);
  const isOpen = open ?? inner;
  const setOpen = onOpenChange ?? setInner;
  return (
    <AlertDialog open={isOpen} onOpenChange={(o) => !busy && setOpen(o)}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
          {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            className={buttonVariants({ variant: destructive ? "destructive" : "default" })}
            onClick={async (e) => { e.preventDefault(); setFailure(""); setBusy(true); try { await onConfirm(); setOpen(false); } catch (cause) { setFailure(cause instanceof Error ? cause.message : "The change was not saved. Please try again."); } finally { setBusy(false); } }}
          >
            {busy ? "Working…" : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
