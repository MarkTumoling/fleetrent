import { Link } from "@tanstack/react-router";
import { Car } from "lucide-react";
export function Brand({ to = "/", inverted = false }: { to?: "/" | "/portal" | "/staff"; inverted?: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground"><Car className="h-4 w-4" /></span>
      <span className={inverted ? "text-sidebar-accent-foreground" : "text-navy"}>FleetRent</span>
    </Link>
  );
}
