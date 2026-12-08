# Published FleetRent vehicle catalog

## Customer publication-boundary correction — 2026-12-08

Migration `20261208051724`, name `c4f4acfd-1116-475e-85bf-63f105dc67fb`, applied successfully in one guarded transaction with no retry or partial change. The original sections below describe the earlier projection rollout; this section supersedes their customer-access and advisory counts.

### Implemented
- `vehicles_read` now retains only the five existing staff roles. Customer-only accounts have no operational vehicle rows; the unchanged `vehicle_images_read` inherits that restriction from its parent vehicle. Table grants, staff write policies, projection policies and storage rules were not broadened or revoked.
- `calculate_quote` requires publication for customer-only calls; `is_vehicle_available` returns false for customer-only unpublished vehicles or reservation exclusions; `create_reservation` checks publication for online creation after its existing vehicle lock. Existing employee-assisted and other staff operations retain their prior rules.
- Added authenticated-only `get_my_booking_vehicles(uuid[])`, `quote_customer_reservation(uuid,timestamptz,timestamptz)`, and `create_customer_reservation(uuid,timestamptz,timestamptz,text)`. They check active customer authority inside the database. Historical identity is owner-scoped and limited to id/brand/model and 100 requested IDs. Dedicated customer booking calls require publication even for multi-role accounts; general staff authority remains the union of active roles.
- Customer browsing/details now share published-only projection reads, including approved photos and no-store responses, with no operational fallback. Reservation list/detail and rental history retrieve vehicle IDs and attach minimal ownership-checked labels without exposing internal columns. Stored rates, totals, dates and cancellation rules remain unchanged.
- Changed `src/services/catalog.functions.ts`, `customer.functions.ts`, `customer-query.ts`; added `src/lib/booking-vehicle.ts` and seven focused tests. Integration regenerated types. Existing pages and staff services were not rebuilt. Catalog cache keys now distinguish the published-only data shape.

### Verification actually performed
- Live preflight matched all three reviewed definition hashes, postgres ownership, execution ACLs and M1 search paths; transactional postconditions succeeded. Live inspection confirmed new active-customer, publication and ownership gates; anonymous execution is denied for all three new RPCs.
- `cancel_reservation` and `correct_maintenance` definition hashes remained `dff277329f4b2a0ce5c6e8d9330ac79c` and `be0d21c6931d1a1a317472385be1d1f2`; their owners, grants and hardened paths remained unchanged.
- Live `vehicles_read` includes Rental Officer, Fleet Manager, Mechanic, Finance Officer and Administrator only. Operational table ACLs remain unchanged and have no anonymous SELECT. Both projection tables retain anonymous SELECT with RLS.
- All ten storage rules were read back; `vehicle-images` remains public, and the three sensitive buckets remain private with existing role/owner restrictions. The SQL changed no storage objects or permissions.
- Anonymous HTTP checks: projection tables return 200/empty lists, operational tables return 401/42501, and all three new RPCs return 401/42501. The anonymous creation request was denied before any function body could create data.
- All **64 tests passed**, including seven new minimal-identity tests and 15 existing live read-only numeric tests. Numeric helper service credentials are not authorization evidence. Latest automatic compilation signal: build OK.
- Fresh browser sessions at 1440×1000 and 502×720 verified homepage, catalog empty state, unavailable detail, and sign-in redirects for reservations, rental history and staff fleet. No page errors or horizontal overflow; screenshots reviewed.
- A temporary before/after text-diff comparison could not run because its earlier temporary baseline file was unavailable. No blanket automated equality claim is made for every policy. Preserved boundaries were checked from applied SQL scope, live metadata and the recorded baseline.

### Remaining advisories and limitations
- Linter now reports **26 database advisories**: 24 intentional authenticated SECURITY DEFINER entry-point warnings and two intentionally policyless login-table notices. Three warnings are new for the customer RPCs, reviewed against the advisor documentation and live role/publication/ownership checks. Required authenticated execution was retained as approved; none of these advisories is claimed cleared.
- Vehicles, projected rows, reservations and rentals remain zero. No accounts, business records or uploaded files were created. Customer-only populated RLS behavior, five staff roles, multi-role flows, own withdrawn/retired history, quote/create readback, publication/withdrawal, concurrency, pickup/return and actual photos remain behaviorally unverified without authorized existing records and sessions.
- Public photo URLs remain public after withdrawal. Replacement must use a new unique path with overwrite/upsert disabled and fresh Fleet Manager selection; this is a recommended operating process, not newly enforced storage immutability.
- Agreement vehicle snapshots remain unrestricted JSON under existing owner/staff access. Future agreement issuance must whitelist legitimate contract fields instead of copying full operational rows; no snapshot schema or access change was included.
- Failure rollback was the guarded transaction. For deployment issues prefer a forward compatibility correction retaining the security boundary; restoring the old customer operational reads would reintroduce the exposure and requires explicit approval and a new migration. No inventory or photo setup, publishing, or authorization tests with test data were performed.

## Applied migration
Version `20261207041637`, migration name `d37436ab-4a5c-4dfa-aa18-9759e649cb96`.
File: `supabase/migrations/20261207041637_d37436ab-4a5c-4dfa-aa18-9759e649cb96.sql`.
The migration ran in BEGIN/COMMIT and succeeded without errors.

## New database objects
- `public_vehicle_catalog`: approved vehicle specifications, rate, coarse available/unavailable label; publication defaults false. No automatic population or publication of existing vehicles.
- `public_vehicle_catalog_photos`: explicitly selected public-safe photo paths/captions; no uploader or operational metadata.
- `set_vehicle_publication(uuid, boolean, uuid[])`: active Fleet Manager role check before vehicle lookup; verifies vehicle eligibility and selected photos belong to it; at most 30 distinct photos; atomically publishes/withdraws and records audit entry.
- `sync_public_vehicle_catalog()`: existing projections synchronize safe vehicle fields, rate and coarse availability on operational updates. Retired vehicles become unpublished. New vehicles are never automatically inserted into the public projection.
- `withdraw_changed_catalog_photo()`: changed photo path, vehicle association or caption removes approval. Sorting updates safely. Deleted source records cascade out of projection.
- Four SELECT policies, two indexes and four triggers. All new functions owned by postgres with hardened search_path. Internal trigger functions have no PUBLIC/anon/authenticated execution grant.

## Permissions verified read-only
- Both new tables RLS enabled. Anon/authenticated have SELECT only; no direct INSERT/UPDATE/DELETE grants. Service-role grants are server-only administrative privileges, not used by public catalog services.
- Anon reads only published entries and photos of published entries. Authenticated readers see published entries; active Fleet Managers additionally see unpublished projections to manage publication.
- Publication RPC execution granted to authenticated, denied to PUBLIC/anon, and authorized inside function only by has_role('fleet_manager').
- Operational vehicles/vehicle_images grants and all seven operational policies unchanged. No anonymous SELECT privilege on either operational table.
- All ten storage policies unchanged; vehicle-images public, other three buckets private.
- cancel_reservation/correct_maintenance owners, ACLs and hardened search paths unchanged. No existing function replaced.

## Frontend files
- `src/services/catalog.functions.ts`: public projection reads only, strict DTO allowlist, approved photos, bounded lists, no privileged fallback; errors are not converted into zero inventory. Public responses marked no-store.
- `src/services/customer-query.ts`: shared presentation DTO typing; authenticated query paths preserved.
- `src/services/publication.functions.ts`: authorized publication read and RPC wrapper.
- `src/lib/public-catalog.ts`: public DTO allowlist and publication validation.
- `src/components/common/PublicationDialog.tsx`: Fleet Manager publish/withdraw confirmations and explicit photo selection; loading/error states.
- `src/components/common/OperationsPage.tsx`: Publication action on fleet rows for actual active Fleet Managers only; existing actions retained.
- `src/components/common/CatalogPages.tsx`: genuine published-inventory empty state, no sign-in requirement for public browsing.
- `src/test/public-catalog.test.ts`, `AGENTS.md`, `roadmap.md`, this report.
- Integration regenerated `src/integrations/supabase/types.ts`; not manually edited.

## Tests and limitations
- All 57 tests passed, including nine public DTO/publication validation tests and existing read-only database numeric tests.
- Latest automatic build/typecheck: build OK.
- Direct anonymous Data API requests: both new projections HTTP 200 with []; both operational tables HTTP 401/42501. No business records created.
- Browser at 1440×1000 and 502×720: homepage, catalog empty state and unavailable vehicle detail; no page errors/overflow. Existing fleet/customer pages redirect signed-out visitors to sign-in.
- Live records remain zero: vehicles, projected catalog rows and approved photos. No accounts, vehicles, reservations or production files created.
- Published-row isolation, actual publish/withdraw readback, synchronization/retirement, changed-photo removal, concurrency and image rendering remain behaviorally unverified: no authorized existing session or test records. Read-only function/policy/trigger inspection is not proof these workflows passed.
- Query cache is invalidated after publication; fresh reads exclude withdrawn vehicles immediately after commit. Already open visitor pages are not live-reloaded; no realtime subscription added.
- The public bucket remains public for known object URLs even after withdrawal. In-place replacement of file bytes at the same path is not detectable by metadata triggers; keep this bucket public-safe only.
- Public availability is a coarse current label, not a guarantee for selected dates; authenticated reservation RPCs remain authoritative.

## Security advisor
23 total advisories: existing 22 plus one intentional authenticated SECURITY DEFINER execution warning for set_vehicle_publication. Reviewed live function: explicit active Fleet Manager role check is first, no anonymous execution, fixed search_path, no dynamic SQL or arbitrary table access. Required authenticated RPC execution is retained to avoid direct-write permissions or a service-role frontend path. This warning is not claimed cleared; signed-in role behavior is untested. Existing 22 advisories were not modified.
