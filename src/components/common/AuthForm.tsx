import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye, EyeOff, Loader2, LogIn, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signIn } from "@/services/auth.functions";
import { acceptSession, registerAccount, requestPasswordReset } from "@/services/auth-client";
import { accessQueryOptions } from "@/services/access-query";
import { signInSchema, signUpSchema, safeDestination } from "@/lib/auth-schemas";
import { canAccessAny } from "@/lib/permissions";
import { emailSchema } from "@/lib/schemas";
import { useSession } from "./SessionContext";
import { useSignOut } from "./useSignOut";

export function AuthForm({ redirect, initialMode }: { redirect?: string | undefined; initialMode?: "signin" | "signup" | "forgot" }) {
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(initialMode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const login = useServerFn(signIn);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, ready } = useSession();
  const signOut = useSignOut();
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setNotice(""); setBusy(true);
    try {
      if (mode === "forgot") {
        const parsed = emailSchema.safeParse(email);
        if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Enter your email.");
        await requestPasswordReset(parsed.data);
        setNotice("If an account exists, a password-reset link will be sent to that email.");
        return;
      }
      const parsed = (mode === "signup" ? signUpSchema : signInSchema).safeParse({ email, password, fullName });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check your details.");
      if (mode === "signup") {
        const hasSession = await registerAccount({ email, password, fullName });
        setPassword("");
        if (!hasSession) { setNotice("Check your email to confirm your account. Account approval is required before rental access."); return; }
      } else { await acceptSession(await login({ data: { email, password } })); setPassword(""); }
      const access = await queryClient.fetchQuery(accessQueryOptions);
      const requested = safeDestination(redirect);
      const requestedPath = requested?.split(/[?#]/, 1)[0] ?? "";
      const requestedIsStaff = requestedPath === "/staff" || requestedPath.startsWith("/staff/");
      const requestedIsPortal = requestedPath === "/portal" || requestedPath.startsWith("/portal/");
      const requestedAllowed = Boolean(requested) && (
        requestedIsStaff ? canAccessAny(access.roles, requestedPath) :
        requestedIsPortal ? access.roles.includes("customer") :
        true
      );
      const defaultDestination = access.roles.some(role => role !== "customer") ? "/staff" :
        access.roles.includes("customer") ? "/portal" : "/account-status";
      const destination = access.profile.status !== "active" ? "/account-status" :
        requestedAllowed ? requested! : defaultDestination;
      await navigate({ to: destination, replace: true });
      toast.success("Signed in.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "This request could not be completed.";
      setError(message); toast.error(message);
    } finally { setBusy(false); }
  }
  const title = mode === "signup" ? "Create an account" : mode === "forgot" ? "Reset your password" : "Sign in";
  return <section className="fr-auth-form mx-auto w-full max-w-md py-6 sm:py-12">
    <p className="fr-auth-eyebrow mb-2 text-sm font-semibold text-primary">FleetRent ACCOUNT</p>
    <h1 className="fr-auth-title mb-6 text-2xl font-semibold text-foreground">{title}</h1>
    {ready && user ? <div className="space-y-4"><p className="text-sm text-muted-foreground">You are signed in.</p><Button asChild><Link to="/account-status">My account</Link></Button><Button variant="outline" className="fr-signout-button" onClick={() => void signOut()}><LogOut className="mr-2 size-4" />Sign out</Button></div> : <>
      <form onSubmit={event => void submit(event)} className="fr-auth-fields space-y-5" noValidate>
        {mode === "signup" && <div className="fr-auth-field space-y-2"><label htmlFor="full-name" className="text-sm font-medium">Full name</label><Input className="fr-auth-input" id="full-name" autoComplete="name" value={fullName} maxLength={120} onChange={event => setFullName(event.target.value)} disabled={busy} /></div>}
        <div className="fr-auth-field space-y-2"><label htmlFor="email" className="text-sm font-medium">Email</label><Input className="fr-auth-input" id="email" type="email" autoComplete="email" value={email} maxLength={255} onChange={event => setEmail(event.target.value)} disabled={busy} /></div>
        {mode !== "forgot" && <div className="fr-auth-field space-y-2"><label htmlFor="password" className="text-sm font-medium">Password</label><div className="relative"><Input id="password" className="fr-auth-input pr-12" type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} maxLength={256} onChange={event => setPassword(event.target.value)} disabled={busy} /><Button type="button" variant="ghost" size="icon" className="fr-auth-password-toggle absolute right-0 top-0" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff /> : <Eye />}</Button></div></div>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {notice && <p role="status" className="text-sm text-success">{notice}</p>}
        <Button type="submit" className="fr-auth-submit w-full" disabled={busy || !ready}>{busy ? <Loader2 className="animate-spin" /> : <LogIn />}{busy ? "Please wait…" : title}</Button>
      </form>
      <div className="fr-auth-links mt-5 flex flex-wrap justify-between gap-2"><Button variant="link" className="fr-auth-link px-0" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setError(""); setNotice(""); }}>{mode === "signup" ? "Already have an account?" : "Create an account"}</Button><Button variant="link" className="px-0" onClick={() => { setMode(mode === "forgot" ? "signin" : "forgot"); setError(""); setNotice(""); }}>{mode === "forgot" ? "Back to sign in" : "Forgot password?"}</Button></div>
    </>}
  </section>;
}