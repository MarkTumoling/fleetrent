# Published FleetRent vehicle catalog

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
