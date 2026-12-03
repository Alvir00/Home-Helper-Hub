import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useListServices, getListServicesQueryKey,
  useListSubscriptionPlans, getListSubscriptionPlansQueryKey,
} from "@workspace/api-client-react";

const STATS = [
  { value: "120+", label: "Vetted workers" },
  { value: "ETB", label: "Fixed hourly prices" },
  { value: "2 min", label: "To book a helper" },
];

const STEPS = [
  { n: "01", title: "Choose a service", body: "Pick what you need and how long you need it." },
  { n: "02", title: "Pick a time", body: "Choose a date, a time slot and a verified helper." },
  { n: "03", title: "Pay after the job", body: "Cash or wallet. No prepayment, no hidden fees." },
];

const QUOTES = [
  { quote: "The apartment was spotless and the helper arrived exactly on time.", name: "Rahel A., Bole" },
  { quote: "Clear pricing and no awkward payment talk afterwards. I just booked again.", name: "Dawit M., Kazanchis" },
];

export default function Home() {
  const { data: services, isLoading: servicesLoading } = useListServices({
    query: { queryKey: getListServicesQueryKey() },
  });
  const { data: plans } = useListSubscriptionPlans({
    query: { queryKey: getListSubscriptionPlansQueryKey() },
  });

  return (
    <div className="flex w-full flex-col">
      {/* Hero */}
      <section className="border-b border-border bg-void">
        <div className="container mx-auto px-4 py-16 text-center md:py-24 md:px-6">
          <p className="meta-label-accent">Home help · Addis Ababa</p>
          <h1 className="display-title mx-auto mt-6 max-w-3xl">A cleaner home starts here.</h1>
          <p className="body-lead mt-6">
            Verified helpers, clear hourly prices, and payment after the job. Book in a couple of minutes.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/app/book">
              <Button size="lg">Book a service</Button>
            </Link>
            <Link href="/app/services">
              <Button variant="ghost" size="lg">See prices</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-border bg-void">
        <div className="container mx-auto grid grid-cols-3 gap-4 px-4 py-6 md:px-6">
          {STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="font-mono text-sm font-medium text-ink">{stat.value}</div>
              <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section className="container mx-auto px-4 py-12 md:px-6 md:py-16">
        <p className="meta-label">Services</p>
        <h2 className="section-title mt-3">What we do</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {servicesLoading
            ? Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-44 w-full rounded-lg bg-panel" />)
            : services?.slice(0, 4).map((service) => (
                <Link key={service.id} href={`/app/book?service=${service.id}`} className="panel-card block p-6 transition-colors duration-150 hover:border-white/20">
                  <p className="meta-label">Service</p>
                  <h3 className="mt-4 text-lg font-medium tracking-[-0.02em] text-ink">{service.name}</h3>
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{service.description}</p>
                  <div className="mt-6 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                      From ETB {service.pricePerHour}/hr
                    </span>
                    <span className="text-sm text-action">View →</span>
                  </div>
                </Link>
              ))}
        </div>
        <div className="mt-6">
          <Link href="/app/services" className="text-sm text-action hover:underline">
            All services →
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border bg-panel/40">
        <div className="container mx-auto px-4 py-12 md:px-6 md:py-16">
          <p className="meta-label">How it works</p>
          <h2 className="section-title mt-3">Three steps, no friction</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.n} className="panel-card p-6">
                <p className="meta-label-accent">{step.n}</p>
                <h3 className="mt-4 text-base font-medium tracking-[-0.02em] text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container mx-auto px-4 py-12 md:px-6 md:py-16">
        <p className="meta-label">Customers</p>
        <h2 className="section-title mt-3">Quietly reliable</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {QUOTES.map((item) => (
            <div key={item.name} className="panel-card p-6">
              <p className="text-sm leading-relaxed text-ink">“{item.quote}”</p>
              <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">{item.name}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Plans teaser */}
      <section className="border-t border-border bg-panel/40">
        <div className="container mx-auto px-4 py-12 md:px-6 md:py-16">
          <p className="meta-label">Subscriptions</p>
          <h2 className="section-title mt-3">Regular help, lower cost</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {plans?.slice(0, 3).map((plan) => (
              <div key={plan.id} className="panel-card p-6">
                <p className="meta-label">{plan.popular ? "Popular" : "Plan"}</p>
                <h3 className="mt-4 text-base font-medium tracking-[-0.02em] text-ink">{plan.name}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{plan.bookingsPerMonth} visits per month</p>
                <p className="mt-5 font-mono text-sm text-ink">ETB {plan.priceMonthly}/mo</p>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <Link href="/app/plans" className="text-sm text-action hover:underline">
              Compare plans →
            </Link>
          </div>
        </div>
      </section>

      {/* Support + final CTA */}
      <section className="container mx-auto px-4 py-12 md:px-6 md:py-16">
        <div className="panel-card flex flex-col items-start justify-between gap-6 p-6 md:flex-row md:items-center">
          <div>
            <p className="meta-label">Support</p>
            <p className="mt-3 text-base font-medium tracking-[-0.02em] text-ink">Questions? Message us on WhatsApp.</p>
            <a href="https://wa.me/251911000001" target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-action hover:underline">
              +251 91 100 0001 →
            </a>
          </div>
          <Link href="/app/book">
            <Button>Book a service</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
