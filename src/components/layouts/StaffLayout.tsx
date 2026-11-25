import { useMemo, useState } from "react";
import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { Bell, ChevronsLeft, ChevronsRight, Menu, Search, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { ROLES, ROLE_LABELS, canAccess, navForRole, type AppRole } from "@/lib/permissions";
import { EmptyState } from "@/components/common/EmptyState";
import { ForbiddenContent } from "@/components/common/Forbidden";
import { Brand } from "./Brand";

// Dev-only preview of role-based navigation. Real roles will come from user_roles / has_role() once sign-in exists.
const IS_DEV = import.meta.env.DEV;
const DEFAULT_ROLE: AppRole = IS_DEV ? "administrator" : "customer";

function SidebarNav({ role, collapsed, onNavigate }: { role: AppRole; collapsed: boolean; onNavigate?: () => void }) {
  const items = navForRole(role);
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
  const [role, setRole] = useState<AppRole>(DEFAULT_ROLE);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const allowed = useMemo(() => canAccess(role, pathname), [role, pathname]);

  return (
    <div className="min-h-screen">
      <aside className={cn("fixed inset-y-0 left-0 z-40 hidden flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex", collapsed ? "w-16" : "w-64")}>
        <div className={cn("flex h-16 items-center border-b border-sidebar-border px-4", collapsed && "justify-center px-0")}>
          {collapsed ? <span className="h-8 w-8 rounded-md bg-primary" aria-hidden /> : <Brand to="/staff" inverted />}
        </div>
        <SidebarNav role={role} collapsed={collapsed} />
        <button type="button" onClick={() => setCollapsed((c) => !c)} className="flex h-12 items-center justify-center gap-2 border-t border-sidebar-border text-sm hover:bg-sidebar-accent" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" />Collapse</>}
        </button>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="flex w-64 flex-col border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-16 items-center border-b border-sidebar-border px-4"><Brand to="/staff" inverted /></div>
          <SidebarNav role={role} collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className={cn("flex min-h-screen flex-col transition-[padding] duration-200", collapsed ? "lg:pl-16" : "lg:pl-64")}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card px-4 sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu className="h-5 w-5" /></Button>
          <div className="relative hidden max-w-md flex-1 sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search reservations, vehicles, customers…" className="bg-background pl-9" aria-label="Global search" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            {IS_DEV && (
              <Select value={role} onValueChange={(v) => setRole(v as AppRole)}>
                <SelectTrigger className="h-9 w-40 border-dashed border-warning bg-warning-soft text-xs sm:w-48" aria-label="Preview as role (development only)">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => <SelectItem key={r} value={r}>Dev: {ROLE_LABELS[r]}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            <Popover>
              <PopoverTrigger asChild><Button variant="ghost" size="icon" aria-label="Notifications"><Bell className="h-5 w-5" /></Button></PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0"><EmptyState icon={Bell} title="No notifications" description="You're all caught up." /></PopoverContent>
            </Popover>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full" aria-label="User menu"><Avatar className="h-8 w-8"><AvatarFallback className="bg-secondary text-navy"><User className="h-4 w-4" /></AvatarFallback></Avatar></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>{ROLE_LABELS[role]}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link to="/staff/settings">Settings</Link></DropdownMenuItem>
                <DropdownMenuItem disabled>Sign out (available after sign-in is set up)</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{allowed ? <Outlet /> : <ForbiddenContent />}</main>
      </div>
    </div>
  );
}
