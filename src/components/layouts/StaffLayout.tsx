import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accessQueryOptions } from "@/services/access-query";
import { useSignOut } from "@/components/common/useSignOut";
import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { Bell, ChevronsLeft, ChevronsRight, LogOut, Menu, Search, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { ROLE_LABELS, canAccessAny, navForRoles, type AppRole } from "@/lib/permissions";
import { ForbiddenContent } from "@/components/common/Forbidden";
import { Brand } from "./Brand";

function SidebarNav({ roles, collapsed, onNavigate }: { roles: AppRole[]; collapsed: boolean; onNavigate?: () => void }) {
  const items = navForRoles(roles);
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4">
      {groups.map((g) => (
        <div key={g} className="mb-4">
          {!collapsed && <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider opacity-50">{g}</p>}
          {items.filter((i) => i.group === g).map((i) => (
            <Link key={i.to} to={i.to} onClick={onNavigate} title={collapsed ? i.label : undefined}
              activeOptions={{ exact: true }}
              className={cn("mb-0.5 flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground", collapsed && "justify-center px-0")}
              activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary" }}>
              <i.icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{i.label}</span>}
            </Link>
          ))}
        </div>
      ))}
      {items.length === 0 && !collapsed && <p className="px-3 text-sm opacity-60">No staff pages for this role.</p>}
    </nav>
  );
}

export function StaffLayout() {
  const { data: access } = useSuspenseQuery(accessQueryOptions);
  const roles = access.roles;
  const signOut = useSignOut();
  const [collapsed, setCollapsed] = useState(false);
  const [navigationSearch, setNavigationSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const allowed = canAccessAny(roles, pathname);

  return (
    <div className="fr-staff-shell min-h-screen">
      <aside className={cn("fixed inset-y-0 left-0 z-40 hidden flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex", collapsed ? "w-16" : "w-64")}>
        <div className={cn("flex h-16 items-center border-b border-sidebar-border px-4", collapsed && "justify-center px-0")}>
          {collapsed ? <span className="h-8 w-8 rounded-md bg-primary" aria-hidden /> : <Brand to="/staff" inverted />}
        </div>
        <SidebarNav roles={roles} collapsed={collapsed} />
        <Button type="button" variant="ghost" onClick={() => setCollapsed((c) => !c)} className="flex h-12 rounded-none items-center justify-center gap-2 border-t border-sidebar-border text-sm hover:bg-sidebar-accent" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" />Collapse</>}
        </Button>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="flex w-64 flex-col border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-16 items-center border-b border-sidebar-border px-4"><Brand to="/staff" inverted /></div>
          <SidebarNav roles={roles} collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className={cn("flex min-h-screen flex-col transition-[padding] duration-200", collapsed ? "lg:pl-16" : "lg:pl-64")}>
        <header className="fr-staff-topbar sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card px-4 sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu className="h-5 w-5" /></Button>
          <div className="relative hidden max-w-md flex-1 sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Find a staff page…" value={navigationSearch} onChange={e => setNavigationSearch(e.target.value)} className="bg-background pl-9" aria-label="Find a staff page" />
            {navigationSearch && <div className="absolute inset-x-0 top-full mt-2 max-h-80 overflow-y-auto rounded-lg border bg-card p-2 shadow-elevated">{navForRoles(roles).filter(n => n.label.toLowerCase().includes(navigationSearch.toLowerCase())).map(n => <Link key={n.to} to={n.to} onClick={() => setNavigationSearch("")} className="block rounded-md px-3 py-2 text-sm hover:bg-accent">{n.label}</Link>)}{!navForRoles(roles).some(n => n.label.toLowerCase().includes(navigationSearch.toLowerCase())) && <p className="px-3 py-2 text-sm text-muted-foreground">No matching pages.</p>}</div>}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="icon" aria-label="Notifications"><Link to="/notifications"><Bell className="h-5 w-5" /></Link></Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="fr-profile-trigger rounded-full" aria-label="User menu"><Avatar className="h-8 w-8"><AvatarFallback className="bg-secondary text-navy"><User className="h-4 w-4 !text-slate-950" /></AvatarFallback></Avatar></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="fr-profile-menu w-56">
                <DropdownMenuLabel>{roles.map(role => ROLE_LABELS[role]).join(" · ")}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link to="/account-settings">Account settings</Link></DropdownMenuItem>
                {canAccessAny(roles, "/staff/settings") && <DropdownMenuItem asChild><Link to="/staff/settings">System settings</Link></DropdownMenuItem>}
                <DropdownMenuItem className="fr-signout-menu-item" onClick={() => void signOut()}><LogOut className="mr-2 size-4" />Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{allowed ? <Outlet /> : <ForbiddenContent />}</main>
      </div>
    </div>
  );
}
