import { createFileRoute, Link } from "@tanstack/react-router";
import { CreditCard, KeyRound, ShieldCheck } from "lucide-react";
import { AuthForm } from "@/components/common/AuthForm";
import { pageMeta } from "@/lib/customer-schemas";

export const Route = createFileRoute("/_public/register")({
  head: () => pageMeta("Create your FleetRent account", "Register as a FleetRent customer to request reservations and manage your rentals."),
  component: RegisterPage,
});

const STEPS = [
  { icon: ShieldCheck, title: "Create your account", body: "Register with your name, email and a password. It takes less than a minute." },
  { icon: CreditCard, title: "Get verified", body: "Submit your contact details and a valid driver's license. Our team reviews it quickly." },
  { icon: KeyRound, title: "Reserve and drive", body: "Pick a vehicle, request a reservation, and collect the keys at our rental desk." },
];

function RegisterPage() {
  return (
    <div className="fr-content-page fr-register-page mx-auto max-w-7xl px-5 py-12 sm:px-8">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            JOIN FLEETRENT
          </p>
          <h1 className="mt-4 text-4xl font-semibold text-navy sm:text-5xl">
            One account for every journey.
          </h1>
          <p className="mt-5 max-w-xl leading-7 text-muted-foreground">
            A customer account lets you request reservations, follow approvals, keep your rental
            history in one place, and settle invoices — all from your own dashboard.
          </p>
          <ol className="mt-10 space-y-8">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-5">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <step.icon className="size-6" />
                </span>
                <div>
                  <h2 className="font-semibold text-navy">
                    {i + 1}. {step.title}
                  </h2>
                  <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-2xl border bg-card p-8 shadow-sm">
          <RegisterFormPanel />
        </div>
      </div>
    </div>
  );
}

function RegisterFormPanel() {
  return (
    <div>
      <h2 className="text-2xl font-semibold text-navy">Create an account</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Staff accounts are issued internally and cannot be self-registered.
      </p>
      <div className="mt-6">
        <AuthForm initialMode="signup" />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Sign in instead
        </Link>
      </p>
    </div>
  );
}
