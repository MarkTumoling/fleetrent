# Roadmap
## Remaining-system implementation
- [ ] Add constrained save RPCs for agreements, inventory/photos, customer profiles, administration and maintenance
- [ ] Connect all new saves to existing validated forms and authorized pages
- [ ] Correct signed-in password change without changing password recovery
- [ ] Add owner notification actions and event notifications without claiming email delivery
- [ ] Test safe fixtures, live read-only checks, all route metadata and responsive gates
- [ ] Update completion documentation and classify current live advisories
- [ ] Actual signed-in lifecycle/concurrency/storage testing: blocked without isolated backend or authorized real accounts
- [ ] Automated payment email delivery: blocked without owned sender domain/provider configuration
## Final development phase
- [x] Audit routes, shared UI, services, live authorization and notification capabilities
- [x] Replace staff placeholder dashboard with role-scoped real summaries
- [x] Connect existing pickup/return and finance RPCs to validated, confirmed forms
- [x] Finish safe customer account settings, staff invoices and notification reads
- [x] Improve catalog price filters and operational URL-backed loading/navigation
- [x] Verify 74 tests, signed-out desktop/tablet/mobile flows and build diagnostics
- [x] Write comprehensive completion report with individual advisory classification and deployment limitations
- [x] Keep marktumoling@gmail.com as public contact; explain Gmail cannot replace an owned app-email sender domain
- [ ] Inventory/photos/profile/user/settings/maintenance writes and agreement preparation without approved RPCs: blocked pending explicit database design approval
- [ ] Signed-in/populated lifecycle, publication and storage verification: no existing accounts or records; no test data authorized
- [ ] App email sending and automatic event notifications: no owned sender domain or approved notification-generation RPC
## Approved customer publication-boundary correction
- [x] Recheck live signatures, owners, grants and publication policy; apply guarded transaction
- [x] Switch customer browsing/quotes/reservations/history to safe database paths
- [x] Verify metadata, 64 tests and signed-out desktop/mobile flows; document remaining limitations
- [ ] Populated six-role/history/concurrency/photo verification: no authorized existing accounts or records
## Next phase – Controlled live integration
- [x] Verify correction-role schema/ownership privileges and persist exact before/after audit rows
- [x] Review ten business functions without writes or fixtures
- [x] Connect maintenance correction/completion and core operations lists to real data
- [x] Signed-out route gates verified; administrator System Check exists (signed-in readback untested)
- [x] Run safe unit/read-only checks; document affected files and unverified flows
## Phase 2 – Database foundation
- [x] Migrations 01–13 applied (incl. storage policies + seed)
- [x] Seed roles + all 9 system settings
- [x] Protected-state functions and exact prorated late-fee helper; behavioral state tests blocked by no-test-record requirement
- [x] Invoice order and 10% limit; live numeric tests passed
- [x] Account-based temporary lockout and login audit functions; real attempt tests blocked by no-test-record requirement
- [x] Fleet Manager-only completed-maintenance correction function and immutable old/new audit
- [x] Ten missing business functions and hourly SQL-only expiry/overdue jobs
- [x] Scoped operational RLS/RPC grants and owner rental read dependency; all ten storage policies retained
- [x] Real authentication forms, protected routes, service wrappers and administrator-only System Check
- [x] 31 tests passed, signed-out desktop/mobile protection verified, automatic build clean
- [ ] Real sign-in, signup/recovery delivery and six-role authorization: no accounts/test records authorized
- [ ] First administrator bootstrap and authenticated System Check readback: needs explicitly authorized real account
- [ ] Lifecycle/invoice readback, correction/lockout and concurrency tests: no test records authorized
- [ ] Actual file operations: no test files authorized; bucket/policy configuration verified
- [ ] Published-origin auth/deployment verification: requires authorized real account; deployment not performed
- [x] Correction identity lookup uses a non-privileged verified-request helper; new advisor warning resolved and final linter returned existing 22 findings only

## Remaining staff modules
- [x] Customers: real role-scoped records and masked identifiers
- [x] Inspections: real inspections and checklist readback
- [x] Reports: fleet, recorded collections, outstanding invoices, due maintenance
- [x] Users & Roles: administrator-only real accounts and role assignments
- [x] Settings: existing values and update dates
- [x] Verify focused tests, route gates, and automatic build signal
- [ ] Customer verification/account edits, user/role edits, settings saves: blocked by missing approved mutation RPCs; no database changes authorized
- [ ] Signed-in readback and six-role behavior: no accounts or test records authorized

## Customer-facing website
- [x] Public homepage, catalog, vehicle details and contact
- [x] Customer overview, reservations/details, rental history, invoices/payments, read-only profile
- [x] Existing auth preserved, reservation RPC integration; 48 tests and signed-out browser flows passed
- [x] Anonymous inventory access through approved published-only projections; operational tables remain private
- [ ] Profile editing: blocked by missing approved profile/customer mutation RPC
- [x] Display supplied public email, phone and San Pedro, Laguna location

- [ ] Signed-in customer readback, reservation creation/cancellation, invoice/gallery flows: no existing session available; no test accounts/records authorized

## Approved public catalog projection
- [x] Published-only tables, secure Fleet Manager publication RPC and safe synchronization
- [x] Public catalog services and empty/error states; staff publication/photo approval control
- [x] Read-only grants/RLS checks, anonymous reads, 57 tests and desktop/mobile checks; report saved
- [ ] Populated publication/withdrawal and authenticated behavior: no accounts or records authorized
