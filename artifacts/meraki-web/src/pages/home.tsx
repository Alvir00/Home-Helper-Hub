import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  useListServices, getListServicesQueryKey,
  useListSubscriptionPlans, getListSubscriptionPlansQueryKey,
} from "@workspace/api-client-react";
import {
  Search, ShieldCheck, CalendarCheck2, Wallet, Tag, ArrowRight,
  CalendarIcon, Clock, Check, Star, BadgeCheck,
} from "lucide-react";
import { serviceImageMap, Price, DealBadge } from "@/components/booking";

const NEIGHBORHOODS = [
  "Bole", "Kazanchis", "CMC", "Old Airport", "Sarbet", "Ayat", "Piassa", "Megenagna",
];
const TIMES = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

const TRUST = [
  { icon: CalendarCheck2, title: "Free cancellation", sub: "Up to 24h before your booking" },
  { icon: ShieldCheck, title: "Verified professionals", sub: "ID-checked & interviewed" },
  { icon: Wallet, title: "Pay after the job", sub: "Cash, Telebirr or card" },
  { icon: Tag, title: "No hidden fees", sub: "The hourly price is the price" },
];

const STEPS = [
  { n: "01", title: "Choose a service", body: "Pick what you need and how long you need it." },
  { n: "02", title: "Pick a time", body: "Choose a date, a time slot and your address." },
  { n: "03", title: "Pay after the job", body: "Cash or wallet. No prepayment, no hidden fees." },
];

const FAQS = [
  {
    q: "How do I book a cleaning?",
    a: "Choose a service, pick a date and time, add your address in Addis Ababa, and confirm. We will email you once your professional is confirmed.",
  },
  {
    q: "When and how do I pay?",
    a: "You pay after the job is done, in cash or by Telebirr/wallet. The price shown at checkout is the full amount — there are no hidden fees.",
  },
  {
    q: "Can I cancel or reschedule?",
    a: "Yes. You can cancel free of charge up to 24 hours before your visit. To change the time, cancel the old booking and create a new one.",
  },
  {
    q: "Are the professionals verified?",
    a: "Every professional is interviewed and ID-checked before joining Meraki. Ratings and reviews after each visit keep the quality high.",
  },
  {
    q: "Which areas do you cover?",
    a: "We serve Addis Ababa, including Bole, Kazanchis, CMC, Old Airport, Sarbet, Piassa and surrounding neighborhoods.",
  },
  {
    q: "Do you offer recurring visits?",
    a: "Yes. Our monthly plans give you regular bookings at a discounted rate. You can compare them below.",
  },
];

function SearchWidget() {
  const [, setLocation] = useLocation();
  const { data: services } = useListServices({ query: { queryKey: getListServicesQueryKey() } });
  const [service, setService] = useState("");
  const [area, setArea] = useState("");
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [dateOpen, setDateOpen] = useState(false);
  const [time, setTime] = useState("10:00");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (service) params.set("service", service);
    if (area) params.set("area", area);
    setLocation(`/app/book?${params.toString()}`);
  };

  return (
    <form onSubmit={submit} className="rounded-lg bg-background p-3 shadow-lg border border-border">
      <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr_1fr_0.8fr_auto] gap-2">
        <Select value={service} onValueChange={setService}>
          <SelectTrigger className="h-12 bg-background text-foreground" aria-label="Service">
            <SelectValue placeholder="What do you need?" />
          </SelectTrigger>
          <SelectContent>
            {services?.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={area} onValueChange={setArea}>
          <SelectTrigger className="h-12 bg-background text-foreground" aria-label="Neighborhood">
            <SelectValue placeholder="Neighborhood" />
          </SelectTrigger>
          <SelectContent>
            {NEIGHBORHOODS.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent>
        </Select>

        <Popover open={dateOpen} onOpenChange={setDateOpen}>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" aria-label="Date"
              className={cn("h-12 w-full justify-between bg-background font-normal", !date && "text-muted-foreground")}>
              {date ? format(date, "MMM d, yyyy") : "Date"}
              <CalendarIcon className="h-4 w-4 opacity-60" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={date}
              onSelect={(d) => { setDate(d); setDateOpen(false); }}
              disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))} initialFocus />
          </PopoverContent>
        </Popover>

        <Select value={time} onValueChange={setTime}>
          <SelectTrigger className="h-12 bg-background text-foreground" aria-label="Time">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TIMES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>

        <Button type="submit" size="lg" className="h-12 px-6 text-base font-bold">
          <Search className="h-5 w-5" /> Search
        </Button>
      </div>
    </form>
  );
}

export default function Home() {
  const { data: services, isLoading: servicesLoading } = useListServices({
    query: { queryKey: getListServicesQueryKey() },
  });
  const { data: plans } = useListSubscriptionPlans({
    query: { queryKey: getListSubscriptionPlansQueryKey() },
  });
  const minPrice = services?.length ? Math.min(...services.map((s) => s.pricePerHour)) : null;

  return (
    <div className="flex flex-col w-full">
      {/* Inviting editorial hero with a floating booking-style search bar */}
      <section className="relative overflow-hidden bg-[#EEF8F2]">
        <div className="container mx-auto px-4 md:px-6 pt-10 pb-16 md:pt-16 md:pb-24">
          <div className="grid items-center gap-8 md:grid-cols-[1.05fr_0.95fr] md:gap-12">
            <div>
              <p className="eyebrow mb-5">Home help · Addis Ababa</p>
              <h1 className="text-left text-4xl font-semibold leading-[1.02] tracking-[-0.03em] md:text-5xl lg:text-[3.5rem]">
                Come home to a cleaner, calmer space.
              </h1>
              <p className="mt-5 max-w-xl text-left text-lg leading-relaxed text-muted-foreground">
                Book trusted cleaning and laundry professionals by the hour. Clear prices in ETB,
                verified helpers, and payment only after the job is done.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/app/book">
                  <Button variant="dark" size="lg">Book a service <ArrowRight className="h-5 w-5" /></Button>
                </Link>
                <Link href="/app/services">
                  <Button variant="outline" size="lg">Explore services</Button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                  <BadgeCheck className="h-5 w-5 text-primary" /> Vetted professionals
                </span>
                <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                  <Star className="h-5 w-5 fill-star text-star" /> 4.9 average rating
                </span>
                {minPrice !== null && (
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                    <Tag className="h-5 w-5 text-primary" /> From ETB {minPrice}/hr
                  </span>
                )}
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-lg">
              <div className="overflow-hidden rounded-2xl border border-white/60 shadow-xl">
                <img
                  src="/hero-interior.jpg"
                  alt="A bright, freshly cleaned Addis Ababa home"
                  width={1200}
                  height={900}
                  className="h-72 w-full object-cover sm:h-96"
                />
              </div>
              <div className="absolute -bottom-5 left-4 right-4 rounded-xl border border-border bg-background/95 p-4 shadow-lg backdrop-blur sm:left-auto sm:right-6 sm:w-64">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand text-xs font-bold text-white">4.9</span>
                  Loved by local households
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Reliable, careful and right on time.</p>
              </div>
            </div>
          </div>

          {/* Booking.com-style search bar, floating over the hero edge */}
          <div className="relative z-10 mx-auto mt-10 max-w-6xl md:-mb-10">
            <p className="mb-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-foreground/70">
              Find your clean — service, area and time
            </p>
            <SearchWidget />
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-border bg-background pt-14 md:pt-20">
        <div className="container mx-auto px-4 md:px-6 pb-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {TRUST.map((t) => {
              const Icon = t.icon;
              return (
                <div key={t.title} className="flex items-start gap-3">
                  <Icon className="h-5 w-5 text-success shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-foreground">{t.title}</div>
                    <div className="text-xs text-muted-foreground">{t.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Our services */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4 md:px-6">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-3">What we do</p>
              <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Our services</h2>
              <p className="mt-2 text-sm text-muted-foreground">Professional cleaning and laundry, booked by the hour. All supplies included.</p>
            </div>
            <Link href="/app/services" className="hidden items-center gap-1 text-sm font-medium text-primary hover:underline sm:inline-flex">
              View all services <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {servicesLoading
              ? Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-72 w-full rounded-lg" />)
              : services?.map((service) => (
                  <Link key={service.id} href={`/app/book?service=${service.id}`}
                    className="hover-lift group overflow-hidden rounded-lg border border-border bg-card">
                    <div className="h-40 overflow-hidden bg-muted">
                      <img src={service.imageUrl ?? serviceImageMap[service.name] ?? "/service-cleaning.jpg"}
                        alt={service.name} width={400} height={160} loading="lazy" decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    </div>
                    <div className="p-5">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium capitalize text-accent-foreground">
                          {service.category}
                        </span>
                        <Price amount={service.pricePerHour} />
                      </div>
                      <h3 className="text-lg font-semibold tracking-tight">{service.name}</h3>
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{service.description}</p>
                      <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> ~{service.durationHours} hrs typical</span>
                        <span>From {service.minHours ?? 2} hr</span>
                      </div>
                    </div>
                  </Link>
                ))}
          </div>
          <div className="mt-6 sm:hidden">
            <Link href="/app/services" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              View all services <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border bg-muted/60 py-12 md:py-16">
        <div className="container mx-auto px-4 md:px-6">
          <p className="eyebrow mb-3 text-center">How it works</p>
          <h2 className="section-title">Three steps, no friction</h2>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.n} className="rounded-lg border border-border bg-background p-6">
                <p className="font-mono text-xs font-semibold tracking-[0.12em] text-primary">{step.n}</p>
                <h3 className="mt-4 text-base font-semibold tracking-tight">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto max-w-3xl px-4 md:px-6">
          <p className="eyebrow mb-3 text-center">Good to know</p>
          <h2 className="section-title">Frequently asked questions</h2>
          <Accordion type="single" collapsible className="mt-8 w-full">
            {FAQS.map((item, index) => (
              <AccordionItem key={item.q} value={`faq-${index}`} className="border-b border-border">
                <AccordionTrigger className="py-5 text-left text-base font-medium tracking-tight hover:no-underline">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Still have a question? <Link href="/app/contact" className="font-medium text-primary underline underline-offset-2">Contact us</Link>
          </p>
        </div>
      </section>

      {/* Plans teaser */}
      <section className="border-t border-border bg-muted/60 py-12 md:py-16">
        <div className="container mx-auto px-4 md:px-6">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-3">Save more</p>
              <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Regular help, lower cost</h2>
              <p className="mt-2 text-sm text-muted-foreground">Monthly plans with bookings at a discounted rate.</p>
            </div>
            <Link href="/app/plans" className="hidden items-center gap-1 text-sm font-medium text-primary hover:underline sm:inline-flex">
              Compare plans <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {plans?.slice(0, 3).map((p) => (
              <div key={p.id} className={cn("rounded-lg border bg-background p-5", p.popular ? "border-primary shadow-md" : "border-border")}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-semibold">{p.name}</span>
                  <DealBadge>Save {p.discountPercent}%</DealBadge>
                </div>
                <div className="mt-3"><Price amount={p.priceMonthly} unit="/month" /></div>
                <p className="mt-1 text-sm text-muted-foreground">{p.bookingsPerMonth} bookings / month</p>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                  {(p.features ?? []).slice(0, 3).map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {feature}
                    </li>
                  ))}
                </ul>
                <Link href="/app/plans" className="mt-5 block">
                  <Button variant={p.popular ? "default" : "outline"} className="w-full">View plan</Button>
                </Link>
              </div>
            ))}
          </div>
          <div className="mt-6 sm:hidden">
            <Link href="/app/plans" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              Compare plans <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="dark-section py-14 md:py-16">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <p className="eyebrow mb-4 text-[#BFEBD4]">Ready when you are</p>
          <h2 className="section-title text-white">Your home deserves a little help.</h2>
          <p className="body-lead mt-5 text-white/70">
            Choose a service, pick a time and relax. We will take care of the rest.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/app/book"><Button size="lg">Book a service <ArrowRight className="h-5 w-5" /></Button></Link>
            <Link href="/app/contact"><Button size="lg" variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10">Ask a question</Button></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
