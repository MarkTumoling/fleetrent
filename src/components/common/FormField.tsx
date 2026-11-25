import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
export function FormField({ id, label, error, hint, required, children, className }: {
  id: string; label: string; error?: string | undefined; hint?: string | undefined; required?: boolean | undefined; children: ReactNode; className?: string | undefined;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id} className={cn(error && "text-destructive")}>{label}{required && <span className="ml-0.5 text-destructive">*</span>}</Label>
      {children}
      {error ? <p id={`${id}-error`} role="alert" className="text-xs text-destructive">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
