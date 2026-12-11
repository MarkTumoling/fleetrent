# Project memory

## Product intent & audience

- FleetRent: academic vehicle rental management platform serving customers and rental company staff; must feel like a production-ready rental SaaS.
- Six preserved roles with role-scoped dashboards: Customer, Rental Officer, Fleet Manager, Mechanic, Finance Officer, Administrator. No new roles; never bypass existing role restrictions.
- Public site: Home, Vehicle Catalog, Vehicle Details, About, Contact, Login, Registration. Catalog shows only published/publicly-available vehicles.

## Brand personality & voice

- Professional, premium, restrained SaaS tone; no fake metrics, no fabricated confirmation of saved data.
- Customer-facing copy is editorial (e.g., testimonials are quotes, not data-driven).

## Visual design & UX direction

- Clean, modern SaaS-dashboard aesthetic; consistent typography/spacing; well-designed cards and tables; premium vehicle photography; attractive but restrained colors; no heavy gradients or overloaded dashboards.
- Every interactive element must have a meaningful action: working nav, search/filters/sorting, validation, confirmation dialogs, loading/empty/error states, success feedback.
- Responsive layouts throughout (public header includes mobile menu).

## Decisions, constraints & rationale

- Stack (preserve, do not migrate): React, TypeScript, TanStack Start, TanStack Router, Vite, Tailwind v4, shadcn/ui, existing folder/service/component architecture.
- Zod v4 is standard across 20+ files (v4-only syntax); `@tanstack/zod-adapter` required Zod v3 → removed the adapter and replaced with a local shim `src/lib/zod-validator.ts` exporting `zodValidator`; all route files re-pointed. TanStack Router accepts standard-schema validators natively.
- Bun is the canonical package manager (`bun.lock`); removed stale npm `overrides` block and `package-lock.json` (npm arborist crashed on the peer graph). No `--force`/`--legacy-peer-deps` without explicit user approval.
- Backend protection (hard constraint): no Supabase project creation, schema changes, migrations, RLS/trigger/function/storage-policy edits, no mock services replacing real ones, no removal of existing auth logic, no secret exposure.
- Staff write actions that lack approved secure backend actions (customer verification, role changes, settings saves) stay gated — do not fake them. Contact page is info-only; no form without a real submission path.
- Reservation/availability actions must not invent availability or confirm without backend confirmation.
- Baseline verified after changes: build passes (client + SSR), 0 TS errors, 59 tests pass (15 intentionally skipped). Route tree regenerates via TanStack router plugin on dev/build.

## Open questions & assumptions

- Supabase integration/backend config will be handled separately by the user in VS Code.
- Contact form and staff write modules await a backend submission/action path.
- Frontend is considered a complete foundation; a separate visual polish phase follows.