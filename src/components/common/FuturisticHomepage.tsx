import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight, ArrowUpRight, CarFront, CheckCircle2, Compass, Fuel,
  Gauge, Search, ShieldCheck, Sparkles, Users, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "./EmptyState";
import { VehicleCard } from "./CatalogPages";
import { catalogOptions } from "@/services/customer-query";
import { catalogSchema } from "@/lib/customer-schemas";
import hero from "@/assets/fleet-road-trip.jpg";
import { InteractiveCarScene } from "./InteractiveCarScene";
import "./interactive-car-scene.css";

export function FuturisticHomepage() {
  const { data } = useSuspenseQuery(catalogOptions(catalogSchema.parse({})));
  const [term, setTerm] = useState("");
  const navigate = useNavigate();

  return (
    <div className="fr-home">
      <section className="fr-hero">
        <img className="fr-hero__image" src={hero} alt="SUV on an open desert road" fetchPriority="high" />
        <div className="fr-hero__veil" />
        <div className="fr-hero__grid" aria-hidden="true" />
        <div className="fr-hero__content">
          <div className="fr-eyebrow"><span /> THE ROAD IS YOURS TO EXPLORE</div>
          <h1>Move beyond<br /><span>the ordinary.</span></h1>
          <p className="fr-hero__copy">Find the right ride for every plan. Explore the FleetRent lineup and take the next turn with confidence.</p>
          <div className="fr-hero__actions">
            <Button asChild className="fr-button-primary h-12 px-6">
              <Link to="/vehicles">Explore vehicles <ArrowUpRight className="ml-2 size-4" /></Link>
            </Button>
            <a className="fr-text-link" href="#fr-fleet">Discover the fleet <ArrowRight className="size-4" /></a>
          </div>
          <div className="fr-hero__note"><span className="fr-live-dot" /> VEHICLE IMAGE FOR ILLUSTRATION · INVENTORY BELOW</div>
        </div>
        <div className="fr-hero__coordinates" aria-hidden="true">FLEETRENT / DRIVE YOUR NEXT STORY</div>
        <div className="fr-hero__index" aria-hidden="true"><span>01</span> — 03</div>
      </section>

      <section className="fr-search-wrap" aria-label="Search vehicles">
        <form className="fr-search" onSubmit={(e) => { e.preventDefault(); void navigate({ to: "/vehicles", search: { search: term } }); }}>
          <div className="fr-search__label"><Search className="size-4" /> FIND YOUR NEXT RIDE</div>
          <label className="sr-only" htmlFor="fr-home-search">Search by brand or model</label>
          <Input id="fr-home-search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by brand or model" className="fr-search__input" />
          <Button type="submit" className="fr-button-primary h-12 px-6">Find a vehicle <ArrowUpRight className="ml-2 size-4" /></Button>
        </form>
      </section>

      <section className="fr-3d-showcase" aria-labelledby="fr-3d-heading">
        <div className="fr-3d-showcase__layout">
          <div className="fr-3d-showcase__copy">
            <p className="fr-kicker">DESIGNED TO BE EXPLORED / 01</p>
            <h2 id="fr-3d-heading">Take a closer<br /><span>look around.</span></h2>
            <p>Explore a detailed sport sedan in 3D. Drag to rotate it and take a closer look from every angle.</p>
          </div>
          <div className="fr-3d-showcase__viewer"><InteractiveCarScene /><p className="fr-3d-credit">3D model: Sport Sedan by <a href="https://vinish.dev/free-3d-models/realistic-cars" target="_blank" rel="noreferrer">vinish.dev</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></p></div>
        </div>
      </section>

      <section className="fr-section fr-fleet" id="fr-fleet">
        <div className="fr-section-heading">
          <div><p className="fr-kicker">THE FLEET / 01</p><h2>Find your <span>perfect match.</span></h2><p className="fr-section-copy">Explore the vehicles currently published in our fleet.</p></div>
          <Button asChild variant="outline" className="fr-outline-button"><Link to="/vehicles">View all vehicles <ArrowUpRight className="ml-2 size-4" /></Link></Button>
        </div>
        {data.rows.length ? (
          <div className="fr-vehicle-grid">{data.rows.slice(0, 3).map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} />)}</div>
        ) : (
          <div className="fr-empty"><EmptyState title="The next journey is worth the wait." description="There are no vehicles available to display right now." /><div className="mt-5 text-center"><Button asChild variant="outline" className="fr-outline-button"><Link to="/vehicles">Browse vehicle catalog <ArrowRight className="ml-2 size-4" /></Link></Button></div></div>
        )}
      </section>

      <section className="fr-feature-band">
        <div className="fr-feature-band__intro"><p className="fr-kicker">A BETTER WAY TO GET THERE / 02</p><h2>Everything you need.<br /><span>Nothing in your way.</span></h2></div>
        <div className="fr-feature-grid">
          <article className="fr-feature"><span className="fr-feature__icon"><CarFront /></span><h3>Explore with clarity</h3><p>Compare vehicle types, specifications, seating and daily rental rates.</p></article>
          <article className="fr-feature"><span className="fr-feature__icon"><ShieldCheck /></span><h3>Know before you request</h3><p>Review your rental dates and estimated price before submitting a reservation request.</p></article>
          <article className="fr-feature"><span className="fr-feature__icon"><CheckCircle2 /></span><h3>Stay in the loop</h3><p>Access your account to follow reservation status and rental information.</p></article>
        </div>
      </section>

      <section className="fr-section fr-process">
        <div className="fr-section-heading"><div><p className="fr-kicker">THE PROCESS / 03</p><h2>Three steps.<br /><span>One less thing to worry about.</span></h2></div><p className="fr-section-copy fr-process__side">A straightforward way to browse, request and prepare for your rental.</p></div>
        <div className="fr-steps">
          <article><span>01</span><Compass /><h3>Choose your ride</h3><p>Browse the published fleet and find a vehicle that fits your plans.</p></article>
          <article><span>02</span><Zap /><h3>Send a request</h3><p>Sign in, select your dates, review the quote and submit your reservation request.</p></article>
          <article><span>03</span><CheckCircle2 /><h3>Prepare to go</h3><p>Follow your reservation status and coordinate next steps after approval.</p></article>
        </div>
      </section>

      <section className="fr-cta">
        <div className="fr-cta__orb" aria-hidden="true" />
        <div><p className="fr-kicker">YOUR NEXT CHAPTER STARTS HERE</p><h2>Ready when<br /><span>you are.</span></h2><p>Explore the available fleet and find the vehicle for your next journey.</p></div>
        <Button asChild className="fr-button-primary h-12 px-6"><Link to="/vehicles">Explore the fleet <ArrowUpRight className="ml-2 size-4" /></Link></Button>
      </section>
      <div className="fr-bottom-line"><span>FLEETRENT</span><span>BUILT AROUND YOUR JOURNEY</span><span><Users className="inline size-3" /> DRIVER FIRST</span></div>
    </div>
  );
}
