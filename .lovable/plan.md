# FleetRent customer publication-boundary correction

## Investigation complete; implementation not approved
No application files, database objects, permissions, policies or migrations changed. No accounts, records or uploads created. The full investigation and exact proposed SQL are attached separately; SQL has NOT been applied and has no migration version.

## Verified findings
- Active customer-only accounts can directly retrieve all 18 `vehicles` columns for every non-retired vehicle: id, plate_number, vin, brand, model, year, vehicle_type, transmission, fuel_type, seating_capacity, daily_rate, odometer_km, status, primary_image_path, notes, created_by, created_at, updated_at.
- They can also retrieve related `vehicle_images` columns: id, vehicle_id, storage_path, caption, sort_order, is_primary, uploaded_by, created_at.
- Table-wide SELECT grants plus customer RLS permit this; frontend column selection is not a security boundary.
- General quote/availability and new reservation RPCs do not require publication. They are SECURITY DEFINER, so narrowing table RLS alone would not fix them.
- Anonymous operational reads remain denied. Published projections already provide the safe browsing boundary.
- Reservation lists/details and rental history currently embed `vehicles(brand,model)`. Removing customer vehicle visibility without replacing these reads would remove labels.
- All eight existing views are security-invoker; they cannot bypass narrowed source RLS.
- Live reservation, rental and agreement counts are zero. No populated-data or signed-in behavior was verified.

## Ordered implementation after explicit approval
1. Recheck exact live signatures, owners, grants, function definitions, SELECT policies, dependencies and M1/M2 baselines. Stop on drift; no permission workaround.
2. Apply one guarded transaction through the migration tool, as specified in the attached SQL: narrow customer operational reads, add minimal own-booking identity reads, harden the three business functions, add customer-context quote/create RPCs.
3. Coordinate customer service deployment: published projections for browsing, dedicated customer RPCs, bounded owner-scoped history reads; regenerate types through the integration.
4. Verify database metadata and unchanged staff/storage permissions; run targeted tests and signed-out browser checks. Keep real signed-in, concurrency and image tests explicitly unverified until authorized existing data/sessions are available.

## Exact affected database objects
**Change only:**
- `vehicles_read` on `public.vehicles`: remove customer-only branch; retain Rental Officer, Fleet Manager, Mechanic, Finance Officer and Administrator reads.
- `calculate_quote(uuid,timestamptz,timestamptz)`: require publication for customer-only calls before reading the rate.
- `is_vehicle_available(uuid,timestamptz,timestamptz,uuid)`: false for customer-only unpublished/missing vehicles or non-null reservation exclusions; staff behavior unchanged.
- `create_reservation(uuid,uuid,timestamptz,timestamptz,text)`: require publication for online customer creation after the existing vehicle lock; employee-assisted staff behavior unchanged.

**Add only:**
- `get_my_booking_vehicles(uuid[])`: at most 100 IDs, verified caller-owned reservation/rental relationship, returns only id/brand/model including withdrawn or retired vehicles.
- `quote_customer_reservation(uuid,timestamptz,timestamptz)`: customer-context publication gate, then existing availability/calculation rules.
- `create_customer_reservation(uuid,timestamptz,timestamptz,text)`: caller-owned customer ID, vehicle lock, publication recheck, then existing creation rules.

**Unchanged dependencies:** `vehicle_images_read` already requires a visible operational parent, so customer-only image enumeration closes automatically. Keep all table grants and vehicle/image write policies. Keep public projection policies, publication/photo/synchronization functions, staff operational functions, owner booking/finance policies, constraints, triggers, M1/M2 and all storage rules. No new table, broader anonymous access or service-role workaround.

## Permission matrix: before → after
Active single-role accounts; keep authenticated grants because all six roles share that database role.

| Role | Operational vehicles/photo metadata | Quote/availability | New reservations | Existing booking information | Publish/withdraw |
|---|---|---|---|---|---|
| Customer | All fields of non-retired vehicles → no operational rows | Unpublished allowed → published-only | Eligible unpublished allowed → published-only | Own records with vehicle join → same own records plus minimal identity RPC, including withdrawn/retired | Denied → denied |
| Rental Officer | All reads → unchanged | Operational inventory → unchanged | Employee-assisted, publication not required → unchanged | Existing authorized reads → unchanged | Denied → denied |
| Fleet Manager | Reads and existing writes → unchanged | Operational inventory → unchanged | No creation role → unchanged | Existing authorized reads → unchanged | Allowed → unchanged |
| Mechanic | All vehicle/photo reads → unchanged | Operational inventory → unchanged | Denied → denied | No extra booking access → unchanged | Denied → denied |
| Finance Officer | All reads → unchanged | Operational inventory → unchanged | Denied → denied | Existing authorized reads → unchanged | Denied → denied |
| Administrator | All reads → unchanged | Operational inventory → unchanged | Denied without additional Officer/Customer role → unchanged | Existing authorized reads → unchanged | Denied without Fleet Manager role → unchanged |

Anonymous visitors remain published-projection-only with no operational access or business RPC execution. Multi-role staff access remains the union of actual active roles. Dedicated customer-context RPCs require publication even for multi-role accounts; legitimate general staff operations remain allowed. Customer + Officer retains existing employee-assisted classification when existing creation logic runs.

## Customer and staff impact
- Customer and public browsing use only published specifications/rates and approved photo metadata, with no operational fallback.
- Preserve rate snapshots, totals, dates, invoices/payments, cancellation and return rules. Own historical identity is available without publication and without another customer's records or internal vehicle fields.
- Replace three history vehicle embeds with IDs and one bounded identity RPC per page, retaining existing presentation shape and owner filters.
- Historical identity gives current brand/model, not an immutable booking-time snapshot; agreements remain the contract record.
- Withdrawal and creation serialize on the vehicle lock. A booking admitted before withdrawal remains valid and readable; withdrawal is not automatic cancellation. A quote alone is not a booking guarantee.
- Rental Officers retain unpublished assisted bookings, approvals and pickup/return. Fleet Managers retain inventory, photo and publication authority.

## Application files affected after approval
- `src/services/catalog.functions.ts`: published-only public/customer catalog and detail paths.
- `src/services/customer.functions.ts`: customer quote/create RPCs and safe booking identity reads.
- `src/services/customer-query.ts`: affected cache invalidation and preserved URL/list state.
- `src/components/common/CatalogPages.tsx`: only necessary history labels/unavailable-detail handling.
- `src/lib/public-catalog.ts`, focused existing/new tests: types and concrete decision rules as needed.
- Integration-generated Supabase types, verification report and architecture rule; no manual generated-type edits.
No staff page/service rewrite.

## Exact SQL and migration safeguards
The attached SQL contains the complete proposed transaction. It pins the three reviewed function hashes, owners, ACLs, hardened paths and current SELECT policy, and refuses overlapping policies/conflicting new signatures. Guarded body insertions preserve other original business logic, defaults, ownership and execution grants. Postconditions verify all six RPCs are postgres-owned SECURITY DEFINER functions with authenticated-only application execution and fixed search paths. The three new callable definers will add expected advisories that require review, not automatic clearance.

## Photo replacement recommendation
Upload only public-safe content at a new unique path with overwrite/upsert disabled; create new image metadata; Fleet Manager explicitly approves the replacement and removes the old photo from the approved set. Known old URLs remain public, even after withdrawal, and downloaded/cached copies cannot be recalled. Deleting an obsolete object is not a guarantee of retroactive revocation. This is a recommended process, not database-enforced path immutability; no storage changes are proposed.

## Rollback and remaining risks
- A migration failure aborts the whole transaction. Capture exact old definitions/owners/ACLs/policies before implementation and recheck before retrying.
- Coordinate migration/service rollout: old history joins may lose labels after RLS tightening. Do not report that mismatch as complete.
- Prefer a forward compatibility fix retaining protections. Restoring customer operational reads or removing publication guards would recreate exposure and needs explicit approval plus a new compensating migration. Never drop RPCs still used by deployed services. No record restoration is needed.
- **Medium:** own agreement `vehicle_snapshot` is unrestricted JSON. No agreements or application issuer/reader exist. Future issuance must whitelist legitimate contract fields, not copy a full vehicle row; this proposal does not claim snapshots are sanitized or change agreement access.
- **Medium:** same-path byte replacement is not detected by metadata approval triggers. Enforce new-path practice during setup or approve a separate mandatory storage design.
- **Low:** quotes/in-flight or already-open pages may show prior data; fresh reads and locked creation—not erasure—define withdrawal.
- **Informational:** no actual customer/staff records or sessions exist for full behavioral tests.

## Verification criteria
Customer-only direct operational reads return no rows; unpublished quote/create calls denied; unpublished availability false; public published reads work; arbitrary historical IDs cannot return unrelated identities; own history survives withdrawal/retirement. Verify all five staff roles retain prior visibility/writes, Officer operational workflows ignore publication as before, and FM publication remains database-enforced. Verify unchanged M1/M2 ownership/grants/paths and all four buckets/ten storage policies. Unit/static checks are not proof of RLS or concurrent behavior; those tests remain pending without authorized existing records/sessions.

**Approval requested:** implementation of this correction only, not inventory/photo setup. No SQL or application changes until explicit approval.
