<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Routing uses TanStack file routes: public `_public` pages and managed `_authenticated` portal/staff children preserving existing URLs. Why: server loaders must run behind the client-session gate.
- Reusable UI lives in `src/components/common` (barrel `index.ts`); layouts in `src/components/layouts`. Why: one shared kit across all three apps.
- Staff navigation/page access use `src/lib/permissions.ts` with actual active roles from database RPCs; multi-role access is the union. Why: no client-controlled role preview may authorize access.
- Database calls live in `src/services`; authenticated server functions reuse generated middleware, and business mutations call PostgreSQL RPCs. Why: consistent server authorization and transactional logic.
- Generated client/types are reused; the compatibility type file only re-exports them. Why: duplicate clients and schema copies drift.
- Completed maintenance corrections execute as an isolated non-login role with column grants and role-scoped RLS; no membership is granted to application users. Why: direct table edits cannot bypass the correction function.
- The correction identity helper is SECURITY INVOKER and reads only verified request claims, matching the generated auth identity lookup. Why: the isolated role cannot resolve the auth schema and must not acquire account-table privileges.
- Read-only database tests may use service credentials only for numeric internal helpers, never as evidence of RLS. Why: authorization verification requires actual caller contexts.
- Shared Zod validators live in `src/lib/schemas.ts`; PHP/Asia-Manila formatting in `src/lib/format.ts`.
- Operational screens share typed list DTOs and paginated authenticated service queries; mutations call existing database RPCs. Why: real rows, bounded reads, and unchanged RLS remain the source of truth.
- Restricted-owner function migrations temporarily assume the existing owner and restore schema privileges afterward. Why: function replacement must not require persistent application-role schema creation rights.

- Staff review modules keep write actions unavailable when no approved mutation RPC exists; customer summaries use masked identifiers and the existing masked RPC for restricted roles. Why: frontend integration must not invent privileged write paths.
- Staff review list state lives in validated URL search parameters and Query-backed route loaders. Why: navigation preserves filters without duplicate pages or session-independent caches.

- Customer reads use owner-scoped services and existing reservation RPCs; public inventory uses a publishable client reading published-only projection tables with no privileged fallback. Why: operational inventory permissions must stay separate from publication.
- Customer browsing shares published projections; customer booking RPCs enforce publication, while own historical vehicle labels use a bounded ownership-checked identity RPC. Why: operational RLS must not expose fleet fields or erase legitimate booking history.
- Customer URL filters use Zod-validated search and Query loaders; detail pages unnest from list routes. Why: filter history is preserved and list pages need not render child outlets.

- Vehicle publication is managed only through the authorized publication RPC; safe vehicle fields synchronize, retirement withdraws, and changed photo paths/captions require reapproval. Why: new or changed media must not silently become public catalog content.

- Workspace summaries and secondary dialog reads live in authenticated workspace services; counts use exact head reads and handovers/payments call existing RPCs. Why: empty production data must never become fake metrics or a privileged write fallback.
- Operational list routes own Zod-validated URL search and prime Query caches; dialogs use a local error boundary. Why: filters survive navigation and secondary read failures do not trap users.
- Managed save forms validate explicit field allowlists and call role-checked PostgreSQL RPCs; invoker functions retain existing RLS and definer functions authorize before privileged lookup. Why: finishing workflows must not create generic privileged writes.
- Photo uploads use unique vehicle-scoped paths with overwrite disabled and separate metadata/publication approval; private documents retain private Storage policies. Why: replacement media must not inherit public approval.
