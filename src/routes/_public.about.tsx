import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Building2, Car, MapPin, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PUBLIC_CONTACT } from "@/lib/public-contact";
import { pageMeta } from "@/lib/customer-schemas";

export const Route = createFileRoute("/_public/about")({
  head: () =>
    pageMeta(
      "About FleetRent",
      "Learn how FleetRent serves students, organizations and businesses in San Pedro, Laguna.",
    ),
  component: AboutPage,
});

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Safety first",
    body: "Every vehicle passes a documented pre-rental and post-rental inspection by our maintenance team before it returns to the fleet.",
  },
  {
    icon: Users,
    title: "Customer care",
    body: "A dedicated rental desk helps you choose the right vehicle, complete verification, and get on the road without friction.",
  },
  {
    icon: Car,
    title: "A fleet for every trip",
    body: "From compact city cars to family vans, our published fleet covers daily errands, weekend getaways, and group travel.",
  },
];

function AboutPage() {
  return (
    <div className="fr-content-page fr-about-page mx-auto max-w-7xl px-5 py-12 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">
        ABOUT FLEETRENT
      </p>
      <h1 className="mt-4 max-w-2xl text-4xl font-semibold text-navy sm:text-5xl">
        Reliable vehicles, straightforward rentals.
      </h1>
      <p className="mt-5 max-w-2xl leading-7 text-muted-foreground">
        FleetRent is a vehicle rental company based in {PUBLIC_CONTACT.location}. We keep the
        process simple: browse a published, up-to-date fleet; request a reservation; complete
        customer verification once; and drive away with a vehicle our mechanics have personally
        checked.
      </p>

      <div className="mt-12 grid gap-8 border-y py-10 md:grid-cols-3">
        {VALUES.map((v) => (
          <div key={v.title}>
            <v.icon className="mb-5 size-7 text-primary" />
            <h2 className="font-semibold text-navy">{v.title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{v.body}</p>
          </div>
        ))}
      </div>

      <section className="mt-12">
        <h2 className="text-2xl font-semibold text-navy">How a rental works</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-4">
          {[
            { icon: Building2, title: "Create an account", body: "Register online with your name and email." },
            { icon: ShieldCheck, title: "Get verified", body: "Submit your license once; our team approves it." },
            { icon: Car, title: "Reserve a vehicle", body: "Request the dates that suit your trip." },
            { icon: MapPin, title: "Pick up and drive", body: "Collect the keys at our rental desk." },
          ].map((step, i) => (
            <li key={step.title} className="rounded-xl border bg-card p-5">
              <span className="text-xs font-semibold text-primary">STEP {i + 1}</span>
              <step.icon className="mt-3 mb-3 size-6 text-primary" />
              <h3 className="font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14 rounded-2xl bg-navy px-6 py-12 text-center text-navy-foreground sm:px-12">
        <h2 className="text-3xl font-semibold">Ready to get on the road?</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 opacity-80">
          Browse the fleet to see what is available today, or create an account and request your
          first reservation in minutes.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link to="/vehicles">
              Browse vehicles <ArrowUpRight />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-navy-foreground/30 bg-transparent text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground"
          >
            <Link to="/register">Create an account</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
