import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard, CalendarCheck, KeyRound, Car, Wrench, ClipboardCheck, Users,
  Wallet, AlertTriangle, BarChart3, UserCog, ScrollText, Settings, ShieldCheck,
} from "lucide-react";

export const ROLES = [
  "customer", "rental_officer", "fleet_manager", "mechanic", "finance_officer", "administrator",
] as const;
export type AppRole = (typeof ROLES)[number];
export type StaffRole = Exclude<AppRole, "customer">;
export const STAFF_ROLES: StaffRole[] = ROLES.filter((r): r is StaffRole => r !== "customer");

export const ROLE_LABELS: Record<AppRole, string> = {
  customer: "Customer",
  rental_officer: "Rental Officer",
  fleet_manager: "Fleet Manager",
  mechanic: "Mechanic",
  finance_officer: "Finance Officer",
  administrator: "Administrator",
};

export type StaffPath =
  | "/staff" | "/staff/reservations" | "/staff/rentals" | "/staff/fleet" | "/staff/maintenance"
  | "/staff/inspections" | "/staff/customers" | "/staff/payments" | "/staff/penalties"
  | "/staff/invoices" | "/staff/reports" | "/staff/users" | "/staff/audit" | "/staff/settings" | "/staff/system-check";

export interface NavItem { label: string; to: StaffPath; icon: LucideIcon; group: string }

export const STAFF_NAV: NavItem[] = [
  { label: "Dashboard", to: "/staff", icon: LayoutDashboard, group: "Overview" },
  { label: "Reservations", to: "/staff/reservations", icon: CalendarCheck, group: "Operations" },
  { label: "Rentals", to: "/staff/rentals", icon: KeyRound, group: "Operations" },
  { label: "Customers", to: "/staff/customers", icon: Users, group: "Operations" },
  { label: "Fleet", to: "/staff/fleet", icon: Car, group: "Fleet" },
  { label: "Maintenance", to: "/staff/maintenance", icon: Wrench, group: "Fleet" },
  { label: "Inspections", to: "/staff/inspections", icon: ClipboardCheck, group: "Fleet" },
  { label: "Payments", to: "/staff/payments", icon: Wallet, group: "Finance" },
  { label: "Invoices", to: "/staff/invoices", icon: Wallet, group: "Finance" },
  { label: "Penalties", to: "/staff/penalties", icon: AlertTriangle, group: "Finance" },
  { label: "Reports", to: "/staff/reports", icon: BarChart3, group: "Finance" },
  { label: "Users & Roles", to: "/staff/users", icon: UserCog, group: "Administration" },
  { label: "Audit Log", to: "/staff/audit", icon: ScrollText, group: "Administration" },
  { label: "Settings", to: "/staff/settings", icon: Settings, group: "Administration" },
  { label: "System Check", to: "/staff/system-check", icon: ShieldCheck, group: "Administration" },
];

/** Which staff pages each role may open. Customers have no staff access. */
export const ROLE_NAV: Record<AppRole, StaffPath[]> = {
  customer: [],
  rental_officer: ["/staff", "/staff/reservations", "/staff/rentals", "/staff/customers", "/staff/inspections"],
  fleet_manager: ["/staff", "/staff/fleet", "/staff/maintenance", "/staff/inspections", "/staff/reports"],
  mechanic: ["/staff", "/staff/maintenance", "/staff/inspections"],
  finance_officer: ["/staff", "/staff/invoices", "/staff/payments", "/staff/penalties", "/staff/reports", "/staff/customers"],
  administrator: STAFF_NAV.map((n) => n.to),
};

export function navForRole(role: AppRole): NavItem[] {
  const allowed = new Set(ROLE_NAV[role]);
  return STAFF_NAV.filter((n) => allowed.has(n.to));
}

export function canAccess(role: AppRole, path: string): boolean {
  const clean = path.replace(/\/+$/, "") || "/";
  return ROLE_NAV[role].some((p) => p === clean);
}

export function navForRoles(roles: readonly AppRole[]): NavItem[] { return STAFF_NAV.filter(item => roles.some(role => canAccess(role, item.to))); }
export function canAccessAny(roles: readonly AppRole[], path: string): boolean { return roles.some(role => canAccess(role, path)); }
