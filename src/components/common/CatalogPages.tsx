import { useState, Suspense } from "react";
import { Link, useNavigate, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useForm } from "react-hook-form";
import {
  CarFront,
  ArrowUpRight,
  ArrowRight,
  Users,
  Fuel,
  Gauge,
  ShieldCheck,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { CurrencyText } from "./CurrencyText";
import { CustomerStatus as StatusBadge } from "./CustomerStatus";
import { useSession } from "./SessionContext";
import { catalogOptions, vehicleOptions, profileOptions } from "@/services/customer-query";
import { quoteReservation, createCustomerReservation } from "@/services/customer.functions";
import { catalogSchema, manilaInputToISO, type CatalogSearch } from "@/lib/customer-schemas";
import hero from "@/assets/fleet-road-trip.jpg";

type Vehicle = import("@/lib/public-catalog").CatalogVehicle;
export function CustomerPageError({ error }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <ErrorState
      message={error instanceof Error ? error.message : "This page could not be loaded."}
      onRetry={() => void router.invalidate()}
    />
  );
}
export function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="min-w-0 space-y-2">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <Select value={value || "all"} onValueChange={(v) => onChange(v === "all" ? "" : v)}>
        <SelectTrigger className="w-full" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All {label.toLowerCase()}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
export function VehicleCard({ vehicle: v }: { vehicle: Vehicle }) {
  return (
    <article className="fr-vehicle-card overflow-hidden rounded-lg border bg-card shadow-card">
      <Link
        to="/vehicles/$vehicleId"
        params={{ vehicleId: v.id }}
        className="relative block aspect-[16/10] bg-muted"
      >
        {v.image ? (
          <img
            src={v.image}
            alt={`${v.brand} ${v.model}`}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center gap-2 text-muted-foreground">
            <CarFront className="size-8" />
            <span className="text-sm">Photo unavailable</span>
          </div>
        )}
        <div className="absolute left-4 top-4">
          <StatusBadge status={v.status} />
        </div>
      </Link>
      <div className="p-5">
        <p className="fr-vehicle-card__meta text-xs text-muted-foreground">
          {v.year} Â· {v.vehicle_type}
        </p>
        <Link
          to="/vehicles/$vehicleId"
          params={{ vehicleId: v.id }}
          className="fr-vehicle-card__title mt-1 block text-xl font-semibold text-navy"
        >
          {v.brand} {v.model}
        </Link>
        <div className="fr-vehicle-card__specs my-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="size-4" />
            {v.seating_capacity} seats
          </span>
          <span className="flex items-center gap-1">
            <Gauge className="size-4" />
            {v.transmission}
          </span>
          <span className="flex items-center gap-1">
            <Fuel className="size-4" />
            {v.fuel_type}
          </span>
        </div>
        <div className="flex items-center justify-between border-t pt-4">
          <p>
            <CurrencyText
              value={v.daily_rate}
              className="fr-vehicle-card__price text-lg font-semibold"
            />
            <span className="text-xs text-muted-foreground"> / day</span>
          </p>
          <Button asChild variant="outline" size="icon" aria-label={`View ${v.brand} ${v.model}`}>
            <Link to="/vehicles/$vehicleId" params={{ vehicleId: v.id }}>
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
export function Homepage() {
  const { data } = useSuspenseQuery(catalogOptions(catalogSchema.parse({})));
  const [term, setTerm] = useState("");
  const navigate = useNavigate();
  return (
    <>
      <section className="fleet-hero relative isolate min-h-[560px] overflow-hidden bg-navy text-navy-foreground">
        <img
          src={hero}
          alt="White SUV on an open desert road"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="fleet-hero-shade absolute inset-0 -z-10" />
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest">
            <span className="h-px w-8 bg-primary" /> YOUR JOURNEY STARTS HERE
          </p>
          <h1 className="max-w-lg text-5xl font-semibold leading-[1.12] sm:text-6xl">
            FleetRent.
            <br />A better way
            <br />
            to get there.
          </h1>
          <p className="mt-6 max-w-sm text-base leading-7 text-navy-foreground/80">
            From everyday plans to the open road. Find the right vehicle for your next journey.
          </p>
          <Button asChild className="mt-7 h-12 px-6">
            <Link to="/vehicles">
              Explore the fleet <ArrowUpRight className="ml-3" />
            </Link>
          </Button>
          <p className="mt-5 text-xs text-navy-foreground/70">
            Vehicle shown for illustration. Browse our available inventory below.
          </p>
        </div>
      </section>
      <section className="border-b bg-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void navigate({ to: "/vehicles", search: { search: term } });
          }}
          className="mx-auto grid max-w-7xl gap-4 px-5 py-6 sm:grid-cols-[1fr_auto] sm:px-8"
        >
          <div>
            <label
              htmlFor="home-search"
              className="mb-2 block text-xs font-semibold uppercase tracking-widest text-muted-foreground"
            >
              Find your next ride
            </label>
            <Input
              id="home-search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search by brand or model"
              className="h-12 bg-background"
            />
          </div>
          <Button type="submit" className="h-12 self-end px-7">
            <Search /> Find a vehicle
          </Button>
        </form>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">
              THE FLEET
            </p>
            <h2 className="text-3xl font-semibold text-navy">Find your perfect match.</h2>
          </div>
          <Button asChild variant="link">
            <Link to="/vehicles">
              View all vehicles <ArrowRight />
            </Link>
          </Button>
        </div>
        {data.rows.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.rows.slice(0, 3).map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        ) : (
          <div className="border-y py-8">
            <EmptyState
              title="The next journey is worth the wait."
              description="There are no vehicles available to display right now."
            />
            <div className="text-center">
              <Button asChild variant="outline">
                <Link to="/vehicles">
                  Browse vehicle catalog <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        )}
      </section>
      <section className="border-y bg-card">
        <div className="mx-auto grid max-w-7xl gap-9 px-5 py-12 sm:grid-cols-3 sm:px-8">
          {[
            {
              Icon: CarFront,
              title: "A vehicle for your plans",
              text: "Compare vehicle specifications and daily rental rates.",
            },
            {
              Icon: ShieldCheck,
              title: "Clear terms. No guesswork.",
              text: "Review your dates and estimated rental price before submitting.",
            },
            {
              Icon: CalendarDays,
              title: "Your rentals, in one place",
              text: "Keep track of reservations, rental history and recorded payments.",
            },
          ].map((b) => (
            <div key={b.title}>
              <b.Icon className="mb-4 size-7 text-primary" />
              <h3 className="text-lg font-semibold text-navy">{b.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{b.text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            LESS PLANNING. MORE GOING.
          </p>
          <h2 className="mt-3 text-3xl font-semibold text-navy">
            Your next trip,
            <br />
            in three simple steps.
          </h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            ["01", "Choose your vehicle", "Find the right fit for your dates and plans."],
            ["02", "Request your reservation", "Sign in with a verified customer account."],
            ["03", "Get ready to go", "Once approved, arrange your pickup with the rental desk."],
          ].map(([n, title, text]) => (
            <div key={n} className="border-t pt-4">
              <span className="text-sm font-semibold text-primary">{n}</span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="border-b bg-card">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-primary">
            WHY CUSTOMERS RENT WITH US
          </p>
          <h2 className="mt-3 text-center text-3xl font-semibold text-navy">
            Trusted by drivers across Laguna.
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                quote:
                  "Reservation was approved the same day and the car was spotless. Pickup took less than ten minutes at the desk.",
                name: "Miguel S.",
                detail: "Weekend trip to Tagaytay",
              },
              {
                quote:
                  "The team walked me through verification once, and every rental since has been quick and hassle-free.",
                name: "Andrea R.",
                detail: "Monthly business rentals",
              },
              {
                quote:
                  "Clear pricing and a well-maintained van for the whole family. The return inspection was fair and fast.",
                name: "Jerome D.",
                detail: "Family out-of-town trip",
              },
            ].map((t) => (
              <figure key={t.name} className="flex flex-col rounded-xl border bg-background p-6">
                <blockquote className="flex-1 text-sm leading-6 text-foreground">
                  â€œ{t.quote}â€
                </blockquote>
                <figcaption className="mt-5 border-t pt-4">
                  <p className="text-sm font-semibold text-navy">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.detail}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
      <section className="bg-navy text-navy-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-12 sm:px-8">
          <div>
            <p className="text-xs uppercase tracking-widest opacity-70">ABOUT FLEETRENT</p>
            <h2 className="mt-3 text-2xl font-semibold">Built around your journey.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 opacity-75">
              FleetRent brings vehicle selection, reservations and your rental account together,
              with clear pricing and a straightforward rental process.
            </p>
          </div>
          <Button asChild variant="secondary">
            <Link to="/contact">
              Get in touch <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
export function CatalogPage({
  search,
  onChange,
}: {
  search: CatalogSearch;
  onChange: (patch: Partial<CatalogSearch>) => void;
}) {
  const { user, ready } = useSession();
  const categories = ["sedan", "suv", "van", "hatchback", "pickup", "motorcycle"];
  return (
    <div className="fr-catalog-page mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">
        FIND YOUR NEXT RIDE
      </p>
      <h1 className="mt-3 text-4xl font-semibold text-navy">The FleetRent fleet.</h1>
      <p className="mt-3 text-muted-foreground">The right vehicle. The right journey.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[230px_1fr]">
        <aside className="space-y-5">
          <div>
            <label
              htmlFor="catalog-search"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Search vehicles
            </label>
            <Input
              id="catalog-search"
              value={search.search}
              onChange={(e) => onChange({ search: e.target.value, page: 1 })}
              placeholder="Brand or model"
            />
          </div>
          <FilterSelect
            label="Category"
            value={search.category}
            options={categories.map((v) => ({ value: v, label: v.toUpperCase() }))}
            onChange={(v) => onChange({ category: v, page: 1 })}
          />
          <FilterSelect
            label="Transmission"
            value={search.transmission}
            options={["automatic", "manual"].map((v) => ({ value: v, label: v }))}
            onChange={(v) => onChange({ transmission: v, page: 1 })}
          />
          <FilterSelect
            label="Fuel type"
            value={search.fuel}
            options={["gasoline", "diesel", "hybrid", "electric"].map((v) => ({
              value: v,
              label: v,
            }))}
            onChange={(v) => onChange({ fuel: v, page: 1 })}
          />
          <div>
            <label htmlFor="seats" className="mb-2 block text-xs font-medium text-muted-foreground">
              Minimum seats
            </label>
            <Input
              id="seats"
              type="number"
              min="0"
              max="50"
              value={search.seats || ""}
              onChange={(e) =>
                onChange({
                  seats: Math.max(0, Math.min(50, Math.floor(Number(e.target.value) || 0))),
                  page: 1,
                })
              }
            />
          </div>
          <div>
            <label
              htmlFor="min-price"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Minimum daily price (PHP)
            </label>
            <Input
              id="min-price"
              type="number"
              min="0"
              max="99999999"
              value={search.minPrice || ""}
              onChange={(e) =>
                onChange({
                  minPrice: Math.max(0, Math.min(99999999, Number(e.target.value) || 0)),
                  page: 1,
                })
              }
            />
          </div>
          <div>
            <label
              htmlFor="max-price"
              className="mb-2 block text-xs font-medium text-muted-foreground"
            >
              Maximum daily price (PHP)
            </label>
            <Input
              id="max-price"
              type="number"
              min="0"
              value={search.maxPrice || ""}
              onChange={(e) =>
                onChange({
                  maxPrice: Math.max(0, Math.min(99999999, Number(e.target.value) || 0)),
                  page: 1,
                })
              }
            />
          </div>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => onChange(catalogSchema.parse({}))}
          >
            Reset filters
          </Button>
        </aside>
        <div className="min-w-0">
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Vehicle catalog</p>
            <Select
              value={search.sort}
              onValueChange={(v) => onChange({ sort: catalogSchema.shape.sort.parse(v), page: 1 })}
            >
              <SelectTrigger className="w-44" aria-label="Sort vehicles">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Name: Aâ€“Z</SelectItem>
                <SelectItem value="price_asc">Price: low to high</SelectItem>
                <SelectItem value="price_desc">Price: high to low</SelectItem>
                <SelectItem value="seats">Most seats</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Suspense fallback={<LoadingSkeleton />}>
            <CatalogResults search={search} customer={ready && !!user} onChange={onChange} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
function CatalogResults({
  search,
  customer,
  onChange,
}: {
  search: CatalogSearch;
  customer: boolean;
  onChange: (patch: Partial<CatalogSearch>) => void;
}) {
  const { data } = useSuspenseQuery(catalogOptions(search, customer));
  return (
    <>
      <p className="mb-5 text-sm text-muted-foreground">{data.total} vehicles</p>
      {data.rows.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.rows.map((v) => (
            <VehicleCard key={v.id} vehicle={v} />
          ))}
        </div>
      ) : (
        <div className="border-y py-12">
          <EmptyState
            title="No vehicles to display"
            description={
              customer
                ? "No vehicles match your selection. Try changing the filters."
                : "No published vehicles match your selection. Try changing the filters."
            }
          />
        </div>
      )}
      <div className="mt-6 flex items-center justify-between border-t pt-5 text-sm text-muted-foreground">
        <span>
          Page {search.page} of {Math.max(1, Math.ceil(data.total / 12))}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={search.page === 1}
            onClick={() => onChange({ page: search.page - 1 })}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={search.page * 12 >= data.total}
            onClick={() => onChange({ page: search.page + 1 })}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </>
  );
}
export function VehiclePage({ id }: { id: string }) {
  const { user, ready } = useSession();
  return (
    <div className="fr-vehicle-detail mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <Button asChild variant="link" className="mb-6 px-0">
        <Link to="/vehicles">
          <ChevronLeft /> Back to fleet
        </Link>
      </Button>
      <Suspense fallback={<LoadingSkeleton />}>
        <VehicleContent id={id} customer={ready && !!user} />
      </Suspense>
    </div>
  );
}
function VehicleContent({ id, customer }: { id: string; customer: boolean }) {
  const { data } = useSuspenseQuery(vehicleOptions(id, customer));
  const [selected, setSelected] = useState<string | null>(null);
  const v = data.vehicle;
  if (!v)
    return (
      <EmptyState
        title="Vehicle unavailable"
        description="This vehicle cannot currently be displayed. Please browse the fleet or sign in to check availability."
      />
    );
  const images = data.images.filter((p) => p.url);
  const active = selected ?? v.image ?? images[0]?.url;
  return (
    <>
      <div className="mb-7">
        <p className="text-sm text-muted-foreground">
          {v.year} Â· {v.vehicle_type}
        </p>
        <h1 className="mt-2 text-4xl font-semibold text-navy">
          {v.brand} {v.model}
        </h1>
      </div>
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="aspect-[16/10] overflow-hidden rounded-lg bg-muted">
            {active ? (
              <img
                src={active}
                alt={`${v.brand} ${v.model}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center gap-3 text-muted-foreground">
                <CarFront />
                Photo unavailable
              </div>
            )}
          </div>
          {images.length > 0 && (
            <div className="mt-3 flex gap-3 overflow-x-auto">
              {images.map((p) => (
                <Button
                  key={p.id}
                  variant="outline"
                  className="h-20 w-28 shrink-0 p-0"
                  onClick={() => setSelected(p.url)}
                  aria-label={p.caption ?? "View vehicle photo"}
                >
                  {p.url && (
                    <img
                      src={p.url}
                      alt={p.caption ?? "Vehicle photo"}
                      className="h-full w-full object-cover"
                    />
                  )}
                </Button>
              ))}
            </div>
          )}
          <h2 className="mb-5 mt-9 text-xl font-semibold">Vehicle specifications</h2>
          <dl className="grid grid-cols-2 gap-5 border-y py-6 sm:grid-cols-3">
            {[
              ["Transmission", v.transmission],
              ["Fuel", v.fuel_type],
              ["Seats", String(v.seating_capacity)],
              ["Category", v.vehicle_type],
              ["Year", String(v.year)],
              ["Availability", v.status],
            ].map(([k, val]) => (
              <div key={k}>
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="mt-2 font-medium capitalize">{val}</dd>
              </div>
            ))}
          </dl>
        </div>
        <aside>
          <StatusBadge status={v.status} />
          <p className="mt-5">
            <CurrencyText value={v.daily_rate} className="text-3xl font-semibold text-navy" />
            <span className="ml-2 text-sm text-muted-foreground">per day</span>
          </p>
          <p className="my-5 text-sm leading-6 text-muted-foreground">
            Reservations are subject to approval and availability for your selected dates.
          </p>
          {customer ? (
            <CustomerReservationGate vehicle={id} />
          ) : (
            <Button asChild className="fr-reservation-signin-button w-full">
              <Link to="/login">
                Sign in to reserve <ArrowRight />
              </Link>
            </Button>
          )}
        </aside>
      </div>
    </>
  );
}
function CustomerReservationGate({ vehicle }: { vehicle: string }) {
  const { data } = useSuspenseQuery(profileOptions);
  const c = data.customer;

  const requiredFields = [
    c?.first_name,
    c?.last_name,
    c?.birth_date,
    c?.address,
    c?.contact_phone,
    c?.id_type,
    c?.id_number,
    c?.license_number,
    c?.license_expiry,
  ];

  const isComplete = requiredFields.every(
    (value) => typeof value === "string" && value.trim().length > 0,
  );
  const isVerified = c?.verification_status === "verified";

  if (!isComplete || !isVerified) {
    const needsProfile = !isComplete;
    const hasLicenseDocument = Boolean(c?.license_image_path);

    return (
      <section className="relative isolate overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_20px_55px_-35px_rgba(15,23,42,0.45)] dark:border-slate-700 dark:bg-slate-950 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-amber-300/20 blur-3xl dark:bg-amber-400/10"
        />
        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-amber-300 shadow-sm dark:bg-amber-300 dark:text-slate-950">
              <ShieldCheck className="size-6" />
            </div>
            <span className="inline-flex max-w-[65%] items-center rounded-full bg-amber-100 px-3 py-1.5 text-right text-[10px] font-bold uppercase tracking-[0.12em] text-amber-950 dark:bg-amber-300/15 dark:text-amber-200">
              {needsProfile ? "Profile incomplete" : "Verification pending"}
            </span>
          </div>

          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            FleetRent customer requirements
          </p>
          <h2 className="mt-2 text-xl font-bold leading-tight tracking-tight text-slate-950 dark:text-white sm:text-2xl">
            {needsProfile
              ? "Complete your profile to continue"
              : "Your identity needs to be verified"}
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            {needsProfile
              ? "Add your personal details, valid ID information, and driver's license details. The rental desk must verify your customer profile before you can submit a reservation."
              : "Your required profile details are complete. The FleetRent rental desk must review and verify your identity before you can submit a reservation."}
          </p>

          <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-100">
                1
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Customer details
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  {needsProfile
                    ? "Complete all required personal and identification fields."
                    : "Your required profile information has been provided."}
                </p>
              </div>
              {isComplete && <CheckCircle2 className="ml-auto mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />}
            </div>
            <div className="h-px bg-slate-200 dark:bg-slate-800" />
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-900 dark:bg-amber-300/15 dark:text-amber-200">
                2
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Driver's license review
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  {hasLicenseDocument
                    ? "Your license document is uploaded and can be reviewed by the rental desk."
                    : "Upload a clear JPEG or PNG image of your driver's license from your profile."}
                </p>
              </div>
            </div>
            <div className="h-px bg-slate-200 dark:bg-slate-800" />
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-100">
                3
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Rental desk verification
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  Reservation requests become available after your customer identity is verified.
                </p>
              </div>
            </div>
          </div>

          <Button
            asChild
            className="mt-5 h-12 w-full justify-between rounded-xl bg-slate-900 px-5 font-semibold text-white shadow-sm hover:bg-slate-800 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
          >
            <Link to="/portal/profile">
              {needsProfile ? "Complete customer profile" : "View profile & verification"}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <p className="mt-4 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Your personal and identification details are handled securely.
          </p>
        </div>
      </section>
    );
  }

  return <ReservationForm vehicle={vehicle} />;
}
function ReservationForm({ vehicle }: { vehicle: string }) {
  const { register, handleSubmit, watch } = useForm<{
    pickup: string;
    returnAt: string;
    notes: string;
  }>();
  const quoteFn = useServerFn(quoteReservation);
  const reserveFn = useServerFn(createCustomerReservation);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [quotedInput, setQuotedInput] = useState("");
  const current = JSON.stringify(watch());
  const quote = useMutation({
    mutationFn: async (values: { pickup: string; returnAt: string; notes: string }) =>
      quoteFn({
        data: {
          vehicle,
          pickup: manilaInputToISO(values.pickup),
          returnAt: manilaInputToISO(values.returnAt),
          notes: values.notes,
        },
      }),
    onSuccess: () => setQuotedInput(current),
    onError: (e) => toast.error(e.message),
  });
  const reserve = useMutation({
    mutationFn: async () => {
      const v = watch();
      return reserveFn({
        data: {
          vehicle,
          pickup: manilaInputToISO(v.pickup),
          returnAt: manilaInputToISO(v.returnAt),
          notes: v.notes,
        },
      });
    },
    onSuccess: async (id) => {
      await qc.invalidateQueries({ queryKey: ["customer-reservations"] });
      await qc.invalidateQueries({ queryKey: ["customer-overview"] });
      toast.success("Reservation submitted for approval.");
      await navigate({ to: "/portal/bookings/$reservationId", params: { reservationId: id } });
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <form className="fr-reservation-form space-y-5" onSubmit={handleSubmit((v) => quote.mutate(v))}>
      <div className="fr-reservation-field">
        <label htmlFor="pickup" className="mb-2 block text-sm">
          Pickup (Manila time)
        </label>
        <Input
          className="fr-reservation-input"
          id="pickup"
          type="datetime-local"
          required
          {...register("pickup", { required: true })}
        />
      </div>
      <div className="fr-reservation-field">
        <label htmlFor="return" className="mb-2 block text-sm">
          Return (Manila time)
        </label>
        <Input
          className="fr-reservation-input"
          id="return"
          type="datetime-local"
          required
          {...register("returnAt", { required: true })}
        />
      </div>
      <div className="fr-reservation-field">
        <label htmlFor="notes" className="mb-2 block text-sm">
          Notes (optional)
        </label>
        <Input
          className="fr-reservation-input"
          id="notes"
          maxLength={2000}
          {...register("notes")}
        />
      </div>
      <Button
        type="submit"
        variant="outline"
        className="fr-reservation-quote-button w-full"
        disabled={quote.isPending}
      >
        {quote.isPending ? "Checkingâ€¦" : "Check availability & price"}
      </Button>
      {quote.error && (
        <p role="alert" className="text-sm text-danger">
          {quote.error.message}
        </p>
      )}
      {quote.data && quotedInput === current && (
        <div className="fr-reservation-quote space-y-3">
          <p className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="size-4" />
            {quote.data.available ? "Available for these dates" : "Unavailable for these dates"}
          </p>
          {quote.data.quote && (
            <p>
              {quote.data.quote.rental_days} days Â·{" "}
              <CurrencyText value={quote.data.quote.subtotal} /> rental subtotal
            </p>
          )}
          <Button
            className="fr-reservation-submit w-full"
            type="button"
            disabled={!quote.data.available || reserve.isPending}
            onClick={() => reserve.mutate()}
          >
            {reserve.isPending ? "Submittingâ€¦" : "Request reservation"}
            <ArrowRight />
          </Button>
          <p className="text-xs text-muted-foreground">
            A verified customer profile and valid license are required. This is a request, not a
            confirmed booking.
          </p>
        </div>
      )}
      {reserve.error && (
        <p role="alert" className="text-sm text-danger">
          {reserve.error.message}
        </p>
      )}
    </form>
  );
}
