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
- Routing uses TanStack Router file routes (the template's fixed router); layout groups are `_public.tsx` (/), `portal.tsx` (/portal), `staff.tsx` (/staff). Why: React Router is not supported in this stack.
- Reusable UI lives in `src/components/common` (barrel `index.ts`); layouts in `src/components/layouts`. Why: one shared kit across all three apps.
- Staff navigation and page access derive only from `src/lib/permissions.ts`. Why: single source for role → nav; real roles will come from user_roles/has_role().
- The staff role selector renders only when `import.meta.env.DEV`. Why: client-side roles must never be trusted in production.
- Shared Zod validators live in `src/lib/schemas.ts`; PHP/Asia-Manila formatting in `src/lib/format.ts`.
