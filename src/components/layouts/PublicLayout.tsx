import { useState } from "react";
import { Link, Outlet } from "@tanstack/react-router";
import { Menu, ArrowUpRight, MapPin } from "lucide-react";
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
const linkCls = "fr-nav-link";
const activeCls = { className: "fr-nav-link is-active" };

export function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { user } = useSession();
  const signOut = useSignOut();
  return (
    <div className="fr-public flex min-h-screen flex-col">
      <header className="fr-public-header sticky top-0 z-30">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Brand />
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            {LINKS.map((l) => <Link key={l.to} to={l.to} className={linkCls} activeProps={activeCls} activeOptions={{ exact: true }}>{l.label}</Link>)}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <Button asChild variant="ghost" size="sm" className="fr-nav-account"><Link to={user ? "/account-status" : "/login"}>{user ? "My account" : "Sign in"}</Link></Button>
            {!user && <Button asChild variant="outline" size="sm" className="fr-nav-register"><Link to="/register">Register</Link></Button>}
            {user && <Button variant="ghost" size="sm" className="fr-nav-account" onClick={() => void signOut()}>Sign out</Button>}
            <Button asChild size="sm" className="fr-button-primary"><Link to="/vehicles">Explore vehicles <ArrowUpRight className="size-4" /></Link></Button>
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild><Button variant="ghost" size="icon" className="fr-menu-trigger md:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></Button></SheetTrigger>
            <SheetContent side="right" className="fr-mobile-menu w-72">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <nav className="mt-8 flex flex-col gap-5">
                {LINKS.map((l) => <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={linkCls}>{l.label}</Link>)}
                <Link to={user ? "/account-status" : "/login"} onClick={() => setOpen(false)} className={linkCls}>{user ? "My account" : "Sign in"}</Link>
                {!user && <Link to="/register" onClick={() => setOpen(false)} className={linkCls}>Register</Link>}
                {user && <Button variant="outline" onClick={() => void signOut()}>Sign out</Button>}
                <Button asChild className="fr-button-primary"><Link to="/vehicles" onClick={() => setOpen(false)}>Explore vehicles <ArrowUpRight className="ml-2 size-4" /></Link></Button>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <main className="w-full flex-1"><Outlet /></main>
      <footer className="fr-footer">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:grid-cols-3 sm:px-8">
          <div><p className="fr-footer-brand">FleetRent<span>.</span></p><p className="mt-2 text-sm text-white/55">Your journey. Your way.</p><p className="mt-5 flex items-center gap-2 text-sm text-white/55"><MapPin className="size-4 shrink-0 text-cyan-400" />{PUBLIC_CONTACT.location}</p></div>
          <div className="text-sm"><p className="fr-footer-heading">Explore</p><div className="mt-3 flex flex-col gap-2 text-white/55"><Link to="/vehicles">Vehicles</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link><a href={`mailto:${PUBLIC_CONTACT.email}`} className="break-all">{PUBLIC_CONTACT.email}</a><a href={`tel:${PUBLIC_CONTACT.phoneHref}`}>{PUBLIC_CONTACT.phone}</a></div></div>
          <div className="text-sm"><p className="fr-footer-heading">Account</p><div className="mt-3 flex flex-col gap-2 text-white/55"><Link to={user ? "/account-status" : "/login"}>{user ? "My account" : "Sign in"}</Link>{!user && <Link to="/register">Register</Link>}<Link to="/portal">My bookings</Link></div></div>
        </div>
        <div className="fr-footer-bottom"><span>© {new Date().getFullYear()} FleetRent</span><span>BUILT AROUND YOUR JOURNEY</span></div>
      </footer>
    </div>
  );
}
