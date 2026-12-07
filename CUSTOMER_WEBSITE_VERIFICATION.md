# FleetRent customer website — implementation and verification

## Completed pages
- Homepage: real illustrative vehicle photograph, search entry, featured-record section (honest empty state), rental benefits/process, company information.
- Vehicle catalog: name/model search; category, transmission, fuel, minimum seats, maximum daily price filters; sorting; 12-record server pagination; vehicle cards and status indicators.
- Vehicle details: record-backed specifications, daily rate, gallery, availability/quote and reservation request form. Missing or restricted records show an unavailable state.
- Contact: marktumoling@gmail.com, 09940098434, San Pedro, Laguna, Philippines; email, telephone and map-area links.
- Customer overview, reservations, reservation details/cancellation, rental history, invoices, invoice detail/items/recorded payments, read-only profile.
- Existing registration, sign-in/out and recovery pages retained, with no authentication/security configuration changes.

## Real database connections
External Supabase FleetRent remains the source of truth. `src/services/catalog.functions.ts` uses a publishable client for public reads and generated authenticated middleware for signed-in reads. `src/services/customer.functions.ts` uses active customer role checks, customer ownership filters and existing RLS.
Reads: vehicles, vehicle_images, customers, profiles, reservations, rentals, invoices, invoice_items, payments. Mutations: existing create_reservation and cancel_reservation RPCs only. Quotes: existing calculate_quote and is_vehicle_available RPCs. No direct business table writes or privileged catalog fallback.
Read-only inspection found zero vehicle records. vehicles and vehicle_images SELECT policies apply only to authenticated users, so public inventory remains blocked even though vehicle image storage is public. No migration or policy changes were applied.

## Main affected files
- Services: src/services/catalog.functions.ts, customer.functions.ts, customer-query.ts.
- UI: src/components/common/CatalogPages.tsx, CustomerPages.tsx, CustomerStatus.tsx.
- Validation/contact: src/lib/customer-schemas.ts, public-contact.ts.
- Public routes: _public.index.tsx, _public.vehicles.tsx, _public.vehicles_.$vehicleId.tsx, _public.contact.tsx.
- Customer routes: _authenticated/portal.index.tsx, portal.bookings.tsx, portal.bookings_.$reservationId.tsx, portal.rentals.tsx, portal.payments.tsx, portal.payments_.$invoiceId.tsx, portal.profile.tsx.
- Layouts/styles: PublicLayout.tsx, PortalLayout.tsx, src/styles.css; vehicle photo asset pointer.
- Tests/dependency: src/test/customer-rules.test.ts; @tanstack/zod-adapter dependency and lockfile.
- Documentation: AGENTS.md, roadmap.md, this report. Route tree regenerated automatically.

## Verified
- Automatic build/typecheck: latest signal `build OK` (no manual build/typecheck run).
- All 48 tests across seven files passed, including existing read-only numeric database helper tests. No test records created.
- Browser: desktop 1440×1000 and mobile 382×720, public homepage/contact/catalog and missing-vehicle state; no horizontal overflow or page errors.
- Home search navigates to catalog with the search term; transmission filter persists in URL; reset clears search; empty state renders.
- Contact email/phone/location read back through UI.
- Portal overview/reservations/rentals/invoices/profile redirect signed-out visitors to sign-in.
- Empty sign-in form displays email validation; forgot-password form opens without sending an email.

## Not completed / unverified
- Anonymous inventory access needs a separately reviewed narrow public read-policy/grant change; no bypass introduced.
- Profile/customer edits and verification document submissions remain unavailable: no approved customer/profile mutation RPC exists.
- Featured vehicles/gallery require actual inventory and associated real photos; no fabricated inventory was inserted.
- Signed-in customer pages, quote/reservation/cancellation readback, invoices/payment records and galleries were not behaviorally verified. External Supabase cannot provide a minted preview session; no test accounts authorized.
- Registration/email confirmation/recovery delivery, six-role behavior, concurrency, storage operations and signed-in System Check remain unverified.
- Existing staff dashboard placeholder remains outside this website task; completed staff review modules preserved.
- No online payment processing introduced: payments are existing finance-recorded payments.
- No database objects, data, M1/M2 migrations, execution grants, RLS or storage settings changed. No temporary accounts, business records or uploaded test files created. The website illustration is a CDN design asset, not an inventory or Supabase test upload.
