export const STAFF_PAGE_SIZE = 20;
export interface StaffSearch { search?: string; status?: string; page?: number; sort?: string; direction?: "asc" | "desc" }
export function validateStaffSearch(raw: Record<string, unknown>): StaffSearch {
  const n = Number(raw["page"]);
  return {
    search: typeof raw["search"] === "string" ? raw["search"].slice(0, 100) : "",
    status: typeof raw["status"] === "string" ? raw["status"].slice(0, 40) : "",
    page: Number.isFinite(n) ? Math.min(100_000, Math.max(1, Math.floor(n))) : 1,
    sort: typeof raw["sort"] === "string" ? raw["sort"] : "",
    direction: raw["direction"] === "asc" ? "asc" : "desc",
  };
}
export function customerInput(s: StaffSearch) { return { ...s, sort: s.sort === "code" || s.sort === "created" ? s.sort : "name" as const }; }
export function inspectionInput(s: StaffSearch) { return { ...s, sort: s.sort === "odometer" ? "odometer" as const : "date" as const }; }
export function userInput(s: StaffSearch) { return { ...s, sort: s.sort === "name" || s.sort === "email" || s.sort === "status" ? s.sort : "created" as const }; }
