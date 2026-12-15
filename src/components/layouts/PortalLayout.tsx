import { useState } from "react";
import { Link, Outlet } from "@tanstack/react-router";
import { Menu, User, LogOut, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Brand } from "./Brand";
import { useSignOut } from "@/components/common/useSignOut";

const LINKS = [
  { to: "/portal", label: "Overview" },
  { to: "/portal/bookings", label: "Reservations" },
  { to: "/portal/rentals", label: "Rental history" },
  { to: "/portal/payments", label: "Invoices & payments" },
  { to: "/portal/profile", label: "Profile" },
] as const;
const linkCls =
  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";
const active = { className: "bg-accent text-accent-foreground" };

export function PortalLayout() {
  const [open, setOpen] = useState(false);
  const signOut = useSignOut();
  return (
    <div className="fr-portal-shell min-h-screen">
      <header className="fr-portal-topbar sticky top-0 z-30 border-b bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="fr-portal-menu-trigger xl:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="fr-portal-mobile-sheet w-72">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <div className="fr-portal-mobile-brand"><Brand to="/portal" /></div>
              <div className="fr-portal-mobile-caption">CUSTOMER WORKSPACE</div>
              <nav className="fr-portal-mobile-nav">
                {LINKS.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    onClick={() => setOpen(false)}
                    className="fr-portal-mobile-link"
                    activeProps={{ className: "fr-portal-mobile-link is-active" }}
                    activeOptions={{ exact: true }}
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>
              <div className="fr-portal-mobile-footer">FleetRent <span>·</span> Customer Portal</div>
            </SheetContent>
          </Sheet>
          <Brand to="/portal" />
          <nav className="ml-1 hidden items-center gap-1 xl:flex">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={linkCls}
                activeProps={active}
                activeOptions={{ exact: true }}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="icon" aria-label="Notifications"><Link to="/notifications"><Bell className="size-5"/></Link></Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="fr-profile-trigger rounded-full"
                  aria-label="Account menu"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-secondary text-navy">
                      <User className="h-4 w-4 !text-slate-950" />
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="fr-profile-menu w-56">
                <DropdownMenuLabel>My account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/portal/profile">Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/portal/bookings">My bookings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/account-settings">Account settings</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="fr-signout-menu-item" onClick={() => void signOut()}>
                  <LogOut className="h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
      <main className="fr-portal-main mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
