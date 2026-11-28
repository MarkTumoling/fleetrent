import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Brand } from "@/components/layouts/Brand";
import { useSession } from "@/components/common/SessionContext";
import { updateRecoveredPassword } from "@/services/auth-client";
export const Route = createFileRoute("/reset-password")({ head: () => ({ meta: [{ title: "Set a new password · FleetRent" }, { name: "description", content: "Recover your FleetRent account password." }, { property: "og:title", content: "Set a new password · FleetRent" }, { property: "og:description", content: "Recover your FleetRent account password." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }), component: ResetPassword });
function ResetPassword() {
  const { recovery } = useSession();
  const [linkRecovery, setLinkRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setLinkRecovery(new URLSearchParams(window.location.hash.replace(/^#/, "")).get("type") === "recovery"); }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError("");
    if (!recovery && !linkRecovery) { setError("Open a valid password-reset email link first."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setBusy(true);
    try { await updateRecoveredPassword(password); setPassword(""); setConfirm(""); setDone(true); toast.success("Password updated."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Password update failed."); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-background px-4 py-8"><section className="mx-auto max-w-md space-y-6"><Brand /><h1 className="text-2xl font-semibold">Set a new password</h1>{done ? <p role="status">Your password has been updated.</p> : <form onSubmit={event => void submit(event)} className="space-y-4"><div className="space-y-2"><label htmlFor="new-password">New password</label><Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} /></div><div className="space-y-2"><label htmlFor="confirm-password">Confirm password</label><Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={event => setConfirm(event.target.value)} /></div>{error && <p role="alert" className="text-sm text-danger">{error}</p>}<Button disabled={busy || (!recovery && !linkRecovery)} type="submit">{busy ? "Saving…" : "Save password"}</Button></form>}<Button asChild variant="outline"><Link to="/auth">Back to sign in</Link></Button></section></main>;
}