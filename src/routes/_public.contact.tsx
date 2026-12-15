import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail, Phone, MapPin, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PUBLIC_CONTACT } from "@/lib/public-contact";
import { pageMeta } from "@/lib/customer-schemas";
export const Route = createFileRoute("/_public/contact")({
  head: () =>
    pageMeta("Contact FleetRent", "Contact the FleetRent rental desk in San Pedro, Laguna."),
  component: ContactPage,
});
function ContactPage() {
  return (
    <div className="fr-content-page fr-contact-page mx-auto max-w-7xl px-5 py-12 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">
        LET’S TALK ABOUT YOUR NEXT TRIP
      </p>
      <h1 className="mt-4 text-4xl font-semibold text-navy sm:text-5xl">Contact FleetRent.</h1>
      <p className="mt-5 max-w-xl leading-7 text-muted-foreground">
        Questions about a vehicle, your reservation, or customer verification? Get in touch with our
        rental desk.
      </p>
      <div className="mt-12 grid gap-8 border-y py-10 md:grid-cols-3">
        <div>
          <Mail className="mb-5 size-7 text-primary" />
          <h2 className="font-semibold">Email us</h2>
          <a
            href={`mailto:${PUBLIC_CONTACT.email}`}
            className="mt-3 block break-all text-sm text-muted-foreground hover:text-primary"
          >
            {PUBLIC_CONTACT.email}
          </a>
        </div>
        <div>
          <Phone className="mb-5 size-7 text-primary" />
          <h2 className="font-semibold">Call the rental desk</h2>
          <a
            href={`tel:${PUBLIC_CONTACT.phoneHref}`}
            className="mt-3 block text-sm text-muted-foreground hover:text-primary"
          >
            {PUBLIC_CONTACT.phone}
          </a>
        </div>
        <div>
          <MapPin className="mb-5 size-7 text-primary" />
          <h2 className="font-semibold">Find us in</h2>
          <p className="mt-3 text-sm text-muted-foreground">{PUBLIC_CONTACT.location}</p>
          <a
            className="mt-3 inline-flex items-center gap-1 text-sm text-primary"
            href="https://www.google.com/maps/search/?api=1&query=San+Pedro+Laguna+Philippines"
            target="_blank"
            rel="noreferrer"
          >
            View area on map <ArrowUpRight className="size-4" />
          </a>
        </div>
      </div>
      <section className="mt-12">
        <h2 className="text-2xl font-semibold text-navy">Already planning your journey?</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          Explore the fleet or check your existing reservations.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/vehicles">
              Browse vehicles <ArrowUpRight />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/portal/bookings">My reservations</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
