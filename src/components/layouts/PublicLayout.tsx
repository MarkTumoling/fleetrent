import { useState } from "react";
import { Link, Outlet } from "@tanstack/react-router";
import { Menu, ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Brand } from "./Brand";
import { useSession } from "@/components/common/SessionContext";
import { useSignOut } from "@/components/common/useSignOut";

import { PUBLIC_CONTACT } from "@/lib/public-contact";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/vehicles", label: "Vehicles" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;
const linkCls = "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";
const activeCls = { className: "text-foreground" };

export function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { user } = useSession();
  const signOut = useSignOut();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Brand />
          <nav className="hidden items-center gap-6 md:flex">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={linkCls}
                activeProps={activeCls}
                activeOptions={{ exact: true }}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <Button asChild variant="ghost" size="sm">
              <Link to={user ? "/account-status" : "/login"}>
                {user ? "My account" : "Sign in"}
              </Link>
            </Button>
            {!user && (
              <Button asChild variant="outline" size="sm">
                <Link to="/register">Register</Link>
              </Button>
            )}
            {user && (
              <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                Sign out
              </Button>
            )}
            <Button asChild size="sm">
              <Link to="/vehicles">
                Explore vehicles <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <nav className="mt-8 flex flex-col gap-4">
                {LINKS.map((l) => (
                  <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={linkCls}>
                    {l.label}
                  </Link>
                ))}
                <Link
                  to={user ? "/account-status" : "/login"}
                  onClick={() => setOpen(false)}
                  className={linkCls}
                >
                  {user ? "My account" : "Sign in"}
                </Link>
                {!user && (
                  <Link to="/register" onClick={() => setOpen(false)} className={linkCls}>
                    Register
                  </Link>
                )}
                {user && (
                  <Button variant="outline" onClick={() => void signOut()}>
                    Sign out
                  </Button>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <main className="w-full flex-1">
        <Outlet />
      </main>
      <footer className="bg-navy text-navy-foreground">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-3 sm:px-6">
          <div>
            <p className="font-semibold">FleetRent</p>
            <p className="mt-2 text-sm opacity-70">Your journey. Your way.</p>
            <p className="mt-4 flex items-center gap-2 text-sm opacity-70">
              <MapPin className="size-4 shrink-0" />
              {PUBLIC_CONTACT.location}
            </p>
          </div>
          <div className="text-sm">
            <p className="font-medium">Explore</p>
            <div className="mt-2 flex flex-col gap-1 opacity-70">
              <Link to="/vehicles">Vehicles</Link>
              <Link to="/about">About</Link>
              <Link to="/contact">Contact</Link>
              <a href={`mailto:${PUBLIC_CONTACT.email}`} className="break-all">
                {PUBLIC_CONTACT.email}
              </a>
              <a href={`tel:${PUBLIC_CONTACT.phoneHref}`}>{PUBLIC_CONTACT.phone}</a>
            </div>
          </div>
          <div className="text-sm">
            <p className="font-medium">Account</p>
            <div className="mt-2 flex flex-col gap-1 opacity-70">
              <Link to={user ? "/account-status" : "/login"}>
                {user ? "My account" : "Sign in"}
              </Link>
              {!user && <Link to="/register">Register</Link>}
              <Link to="/portal">My bookings</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-sidebar-border py-4 text-center text-xs opacity-60">
          © {new Date().getFullYear()} FleetRent
        </div>
      </footer>
    </div>
  );
}
