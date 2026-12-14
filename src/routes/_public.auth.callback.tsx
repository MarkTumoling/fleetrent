import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/layouts/Brand";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_public/auth/callback")({
  head: () => ({
    meta: [
      { title: "Email confirmation · FleetRent" },
      { name: "description", content: "Confirm your FleetRent email address." },
    ],
  }),
  component: EmailCallbackPage,
});

function EmailCallbackPage() {
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setStatus("error");
      } else if (data.session) {
        setStatus("success");
      } else {
        const params = new URLSearchParams(window.location.search);
        setStatus(params.has("error") || params.has("error_description") ? "error" : "error");
      }
    };

    void checkSession();

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) setStatus("success");
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-md space-y-7 rounded-2xl border bg-card p-8 text-center shadow-sm">
        <div className="flex justify-center">
          <Brand />
        </div>

        {status === "loading" ? (
          <>
            <Loader2 className="mx-auto size-12 animate-spin text-primary" />
            <h1 className="text-2xl font-semibold text-navy">Confirming your email</h1>
            <p className="text-sm text-muted-foreground">
              Please wait while we securely verify your FleetRent account.
            </p>
          </>
        ) : status === "success" ? (
          <>
            <CheckCircle2 className="mx-auto size-14 text-success" />
            <h1 className="text-2xl font-semibold text-navy">Email confirmed!</h1>
            <p className="text-sm leading-6 text-muted-foreground">
              Your email address has been verified. You can now sign in and continue with your
              account registration.
            </p>
            <Button asChild className="w-full">
              <Link to="/login">Continue to sign in</Link>
            </Button>
          </>
        ) : (
          <>
            <MailCheck className="mx-auto size-14 text-muted-foreground" />
            <h1 className="text-2xl font-semibold text-navy">Confirmation unavailable</h1>
            <p className="text-sm leading-6 text-muted-foreground">
              This confirmation link may have expired or already been used. Please sign in or
              request a new confirmation email.
            </p>
            <Button asChild className="w-full">
              <Link to="/login">Back to sign in</Link>
            </Button>
          </>
        )}
      </section>
    </main>
  );
}
