# Roadmap
## Phase 2 – Database foundation
- [x] Migrations 01–13 applied (incl. storage policies + seed)
- [x] Seed roles + all 9 system settings
- [ ] Protect vehicle states and exact prorated late-fee calculation
- [ ] Invoice order: discount eligible rental/additional charges (max 10%), add 12% tax, then untaxed/undiscounted penalties, then payments
- [ ] Account lockout: five account-based failures in 15 minutes, lock 15 minutes; reset after success/window expiry, preserve login audit
- [ ] Completed maintenance: Fleet Manager-only allowlisted corrections with reason and immutable old/new audit; no direct edit/delete
- [ ] Ten missing business functions; resolve invoice, correction and lockout contracts
- [ ] Scoped operational RLS/RPC grants and damage-photo owner dependency
- [ ] Real authentication, protected routes, services and administrator System Check
- [ ] Database, six-role authorization, concurrency, storage and application verification
