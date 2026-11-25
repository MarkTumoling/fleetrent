import { Link } from "@tanstack/react-router";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
export function ForbiddenContent() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger"><ShieldX className="h-7 w-7" /></div>
      <p className="text-sm font-semibold text-primary">403</p>
      <h1 className="mt-1 text-2xl font-semibold text-foreground">You don't have access to this page</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">Your role doesn't include this section. Contact an administrator if you need access.</p>
      <Button asChild className="mt-6"><Link to="/">Go home</Link></Button>
    </div>
  );
}
