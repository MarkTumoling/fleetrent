import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
export function ErrorState({ title = "Something went wrong", message, onRetry }: { title?: string | undefined; message?: string | undefined; onRetry?: (() => void) | undefined }) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger"><AlertCircle className="h-6 w-6" /></div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{message}</p>}
      {onRetry && <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
