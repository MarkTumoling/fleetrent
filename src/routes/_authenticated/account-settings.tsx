import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, KeyRound, ShieldCheck, LogOut } from "lucide-react";
import { toast } from "sonner";
import { passwordSchema } from "@/lib/auth-schemas";
import { pageMeta } from "@/lib/customer-schemas";
import { changeAccountPassword, requestAccountPasswordReauthentication } from "@/services/auth-client";
import { useSession } from "@/components/common/SessionContext";
import { useSignOut } from "@/components/common/useSignOut";
import { accessQueryOptions } from "@/services/access-query";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/account-settings")({
  head: () => pageMeta("Account settings", "Manage your FleetRent account password and session."),
  component: Page,
});

function Page() {
  const { user } = useSession();
  const { data: access } = useSuspenseQuery(accessQueryOptions);
  const backTo = access.roles.includes("customer") ? "/portal" : "/staff";
  const signOut = useSignOut();
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");

  return (
    <main className="fr-account-page mx-auto max-w-4xl">
      <Button asChild variant="outline" className="fr-page-back mb-5">
        <Link to={backTo}><ArrowLeft className="mr-2 h-4 w-4" />Back to dashboard</Link>
      </Button>

      <section className="fr-settings-hero">
        <div className="fr-settings-hero-icon"><ShieldCheck className="h-7 w-7" /></div>
        <div className="min-w-0">
          <p className="fr-settings-eyebrow">PERSONAL SECURITY</p>
          <h1>Account settings</h1>
          <p>Manage your sign-in credentials and keep your FleetRent account secure.</p>
          <span className="fr-settings-email">{user?.email ?? "Signed-in account"}</span>
        </div>
      </section>

      <section className="fr-settings-panel">
        <div className="fr-settings-section-heading">
          <span className="fr-settings-section-icon"><KeyRound className="h-5 w-5" /></span>
          <div><h2>Change password</h2><p>Choose a strong password that you don't use elsewhere.</p></div>
        </div>
        <form className="fr-settings-form" onSubmit={e => {
          e.preventDefault();
          setError("");
          const parsed = passwordSchema.safeParse(password);
          if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your password."); return; }
          if (!currentPassword) { setError("Enter your current password."); return; }
          if (password !== confirm) { setError("Passwords do not match."); return; }
          setPending(true);
        }}>
          <div className="fr-settings-field"><Label htmlFor="current-password">Current password</Label><Input id="current-password" type="password" autoComplete="current-password" value={currentPassword} disabled={otpSent} onChange={e => setCurrentPassword(e.target.value)} required /></div>
          <div className="fr-settings-field"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" autoComplete="new-password" value={password} disabled={otpSent} onChange={e => setPassword(e.target.value)} required /></div>
          <div className="fr-settings-field"><Label htmlFor="confirm-password">Confirm new password</Label><Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} disabled={otpSent} onChange={e => setConfirm(e.target.value)} required /></div>
          {error && <p role="alert" className="fr-settings-error">{error}</p>}
          <div className="fr-settings-form-actions"><Button type="submit" disabled={otpSent}><KeyRound className="mr-2 h-4 w-4" />Continue</Button></div>
        </form>
        {otpSent && (
          <form className="fr-settings-form mt-6 border-t pt-6" onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            setVerifying(true);
            try {
              await changeAccountPassword(password, currentPassword, verificationCode);
              setPassword(""); setConfirm(""); setCurrentPassword(""); setVerificationCode(""); setOtpSent(false);
              toast.success("Password changed successfully.");
            } catch (cause) {
              const message = cause instanceof Error ? cause.message : "Password could not be changed.";
              setError(message); toast.error(message);
            } finally {
              setVerifying(false);
            }
          }}>
            <div>
              <h3 className="font-semibold">Verify your email</h3>
              <p className="mt-1 text-sm text-muted-foreground">We sent a 6-digit verification code to your registered email address. Enter it below to confirm your password change.</p>
            </div>
            <div className="fr-settings-field">
              <Label htmlFor="password-verification-code">Email verification code</Label>
              <Input id="password-verification-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" value={verificationCode} onChange={e => setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))} required />
            </div>
            {error && <p role="alert" className="fr-settings-error">{error}</p>}
            <div className="fr-settings-form-actions"><Button type="submit" disabled={verifying || verificationCode.length !== 6}>{verifying ? "Verifying..." : "Verify & change password"}</Button></div>
          </form>
        )}
      </section>

      <section className="fr-settings-panel fr-settings-session">
        <div className="fr-settings-section-heading">
          <span className="fr-settings-section-icon"><LogOut className="h-5 w-5" /></span>
          <div><h2>Session</h2><p>Sign out of your FleetRent account on this device.</p></div>
        </div>
        <Button variant="outline" className="fr-signout-button" onClick={() => void signOut()}><LogOut className="mr-2 h-4 w-4" />Sign out</Button>
      </section>

      <ConfirmDialog open={pending} onOpenChange={setPending} title="Verify before changing password" description="We will send a one-time verification code to your registered email address." confirmLabel="Send verification code" destructive={false} onConfirm={async () => {
        try {
          await requestAccountPasswordReauthentication();
          setOtpSent(true);
          setVerificationCode("");
          toast.success("Verification code sent to your email.");
        } catch (cause) {
          const message = cause instanceof Error ? cause.message : "Verification email could not be sent.";
          setError(message); toast.error(message); throw cause;
        }
      }} />
    </main>
  );
}
