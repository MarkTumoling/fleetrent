# FleetRent — remaining Phase 2 implementation plan

## Scope and approval boundary

**Plan only. Wait for approval; no app/database/storage changes made.**

Baseline: audited 30 tables, 16 migrations, eight views/sequences, 28 functions, RLS everywhere, six roles, nine settings, four buckets/ten policies. Recheck live definitions.

Preserve tables/data/migrations, Phase 1/style/URLs, constraints/sequences/security fixes. Amend functions/policies in place via new approved migrations; no drop/recreation. Reuse generated client/types/middleware. No module interfaces.


## Ordered implementation

### 1. Establish contracts and safety prerequisites
Recheck live definitions against Parts 2/3 and audit. Capture a preservation baseline and six-role table/RPC permission matrix. Resolve omitted tax/discount bases/order, lockout duration/window, and maintenance-correction authority/fields before dependent migrations; do not invent rules. Confirm backup and safe test environment.

### 2. Fix vehicle-status synchronization first
Amend `sync_vehicle_status_rental`, `sync_vehicle_status_maint`, and protection logic without duplicating triggers. Automatic actions never clear retired/manual unavailable. Reject pickup during maintenance/conflicting rental; reject maintenance commencement during active/overdue rental. Return/cancellation/completion cannot release a vehicle still rented, under maintenance, retired, or unavailable. Use consistent vehicle-first locking, revalidate after locks, retain exclusion/unique guards, and log each actual transition once. No client-settable authorization flag.

### 3. Implement the finalized late-fee rule once
Your rule supersedes Part 3:

```text
actual_late_minutes = elapsed minutes(returned_at - expected_return_at)
chargeable_late_minutes = max(0, actual_late_minutes - 60)
late_fee = round(150 × chargeable_late_minutes / 60, 2)
```

- PostgreSQL numeric arithmetic preserves fractional minutes from timestamp seconds; no minute/hour ceiling, daily-rate percentage, or superseded cap.
- Add a shared database calculation helper. Return processing uses it; invoices consume the authoritative penalty, not independently recomputed fees.
- Preserve grace 60, hourly rate 150, all other settings and terms.
- Proposed narrow migration: widen existing integer `rental_returns.late_minutes` to suitable numeric precision for fractional minutes. Preserve the table/column; verify compatibility and regenerate types normally.
- Keep penalty, invoice item, penalty totals, subtotal, payments and balance consistent; prevent repeated return from duplicating fees.

**Concrete tests:** total late minutes 59/60 → ₱0.00; 61 → ₱2.50; 75 → ₱37.50; 90 → ₱75.00; 120 → ₱150.00; 121 → ₱152.50; 60 minutes 1 second → ₱0.04. Read back matching penalty, invoice item and totals.

### 4. Implement the ten missing business functions
All functions validate inputs/transitions and active database roles, lock rows, run atomically, and write history/audit using existing sequences/code formats.

| Function | Required contract |
|---|---|
| `confirm_pickup` | Rental Officer; approved reservation/valid agreement; rental, pickup, pre-inspection; convert safely. |
| `confirm_return` | Rental Officer; valid active/overdue return; inspection, penalties, invoice and safe status atomically. |
| `void_payment` | Finance Officer; reason, actor/time and locked invoice recalculation; safe repeats. |
| `waive_penalty` | Confirm Finance authority; reason; reconcile invoice without rewriting payments/invalid balance. |
| `set_vehicle_availability` | Fleet Manager; reason/allowed transition; no conflicting use override. |
| `complete_maintenance` | Confirm Fleet Manager/assigned Mechanic authority; cost/details, schedule/history, safe release. |
| `correct_maintenance` | Confirm role/field allowlist; audited correction only; direct completed edits/deletes blocked. |
| `expire_pending_reservations` | Scheduler only; eligible pending rows, 24-hour setting, history/system actor, repeat-safe. |
| `mark_overdue_rentals` | Scheduler only; eligible active rentals, history/safe status, repeat-safe. |
| `fn_check_login_allowed` | Trusted auth service; lockout evaluation/outcome recording; no account disclosure. |

Enforce 24-hour minimum/30-day maximum in `create_reservation`; review existing quote/reservation/availability/finance RPC authorization and locks. Secure internal helpers.


### 5. Complete scoped operational RLS and RPC grants
Cover all 30 tables with owner/role-scoped access from Parts 2/3: own customer records, assigned mechanic work, staff operational responsibilities, and specified admin powers—not an assumed universal operational bypass. Keep lifecycle/finance mutations RPC-only; protect approvals/roles, completed rows and immutable history/audit.

Preserve scoped role-list fix. Do not expose raw customer/profile PII to fix masked-view dependencies; use a narrowly authorized masked projection if needed. Match explicit grants to policies. Revoke private/mutation RPCs from PUBLIC/anon; authenticated RPCs recheck active roles; scheduler/internal helpers are unavailable to users. Review SECURITY DEFINER search paths/caller checks and FORCE RLS applicability. No broad authenticated or anonymous private-record access.

### 6. Resolve damage-photo owner access
Add owner-only rental SELECT policy/grant for `dp_read`; other customers/anon cannot read private rentals. Validate folder matching. Preserve ten storage policies and public images/private other buckets; any necessary narrow amendment needs approval.


### 7. Integrate real authentication and protected routes
Reuse profiles/roles/signup trigger/client/types/middleware; no duplicate profile schema or client. Implement email/password login, confirmation-aware signup, recovery/reset, and sign-out. Keep confirmation settings; verify external Supabase origin redirects.

Use trusted server-owned login/outcome recording for custom lockout, not browser-only checks. Never store passwords; direct Supabase Auth remains governed by provider controls, so custom app lockout does not replace provider protection.

One shared session and actual active database roles; pending/inactive users cannot enter operations. First-admin bootstrap requires explicit authorization. Move portal/staff under managed `_authenticated`, preserving public URLs; public pages/auth/recovery stay outside. Each RPC separately authenticates/authorizes. Actual roles, including multi-role users, drive `permissions.ts`; dev selector cannot grant access. Sign-out cancels queries, clears private cache, signs out, and replaces history.

### 8. Add administrator-only System Check
`/staff/system-check`: existing components, real reachability/status, `has_role()` and safe `system_check` diagnostics. Guard page/endpoint; honest query states, metadata/admin navigation.


### 9. Execute verification and report evidence
- **Structure:** still 30 tables, zero RLS-disabled tables; original migration history, expected constraints/indexes/triggers/views/grants/settings retained.
- **Database:** duplicate plates/licenses/codes, overlaps, one-active-rental, histories/completed locks, ten functions, exact monetary examples and transaction rollback.
- **Authorization:** six roles, multi-role, pending/inactive, anon, owner/non-owner, direct RPC bypass, protected columns, audit UPDATE/DELETE/TRUNCATE denial.
- **Concurrency:** separate sessions race approvals, pickups/returns, maintenance vs pickup, payments/voids/waivers; prove invariants and deadlock handling.
- **Storage:** real isolated files test public/private download, owner/non-owner signed URLs, active Fleet Manager writes, wrong-role/inactive denial; recheck four buckets/ten policies.
- **Application:** existing/new focused tests, real login → System Check → sign-out, desktop/mobile layouts, automatic build/typecheck signals and production-compatible server boundaries.

## Affected objects and application files
**Database:** new migration-tool-managed migrations; amend existing status/protection/reservation/invoice/payment functions in place; ten missing functions; late-fee helper; narrow `rental_returns.late_minutes` numeric widening; table policies/grants and RPC privileges; rental-owner SELECT dependency; optional SQL-only cron jobs. Preserve existing tables, data, buckets, views, sequences, constraints and migrations.

**Existing app:** `src/routes/__root.tsx`, `src/router.tsx`, `src/lib/{permissions,schemas}.ts`, `src/components/layouts/{PublicLayout,PortalLayout,StaffLayout}.tsx`, login and portal/staff route files (moves preserving URLs), relevant tests, `roadmap.md`, `AGENTS.md`. Preserve `src/start.ts` middleware; amend only a verified gap. Never hand-edit generated client/types/auth files.

**New app:** `src/services/{auth,rentals,finance,maintenance,storage,system}.functions.ts` and server-only helpers/query definitions; shared auth/session components; public auth/recovery routes compatible with managed `/auth`; managed `_authenticated` gate/children; System Check; focused app and DB/concurrency/storage tests. If needed, `src/types/database.types.ts` only re-exports generated types; no duplicate client/schema.

## Dependencies and risks
- Approval before changes. Hold omitted tax/discount bases, lockout duration/window, and maintenance correction authority/fields until resolved; preserve settings.
- Real sessions and approved admin/test-account setup required; verify confirmation/delivery/redirects.
- Concurrency/Auth/storage tests need isolation or approved cleaned-up fixtures; otherwise NOT TESTED.
- Verify `pg_cron` support; prefer approved SQL-only jobs with honest system history attribution. No Cloud conversion or unsupported callbacks.
- Protect timestamp precision, repeat operations, invoice adjustments after payment, and deadlock handling.
- Published tests need deployment approval/URL. No unrelated security changes.
