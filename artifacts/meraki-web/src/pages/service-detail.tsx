import { useState } from "react";
import { Link, useParams } from "wouter";
import {
  useGetService, getGetServiceQueryKey,
  useListWorkers, getListWorkersQueryKey,
  WorkerStatus,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Price } from "@/components/booking";
import {
  ArrowLeft, ArrowRight, Check, X, Clock, ShieldCheck,
  CalendarCheck2, Wallet, Minus, Plus, Users,
} from "lucide-react";

const INCLUDED: Record<string, string[]> = {
  cleaning: [
    "Dusting and wiping all reachable surfaces",
    "Vacuuming, sweeping and mopping floors",
    "Kitchen counters, sink and appliance exteriors",
    "Bathroom fixtures, mirrors and tidy-up",
    "Bed linen change on request",
  ],
  kitchen: [
    "Stovetop, sink and counter deep clean",
    "Cabinet fronts and appliance exteriors",
    "Degreasing and sanitising high-touch areas",
    "Floor scrubbing and final tidy-up",
  ],
  laundry: [
    "Sorting, washing and drying your clothes",
    "Folding and careful ironing",
    "Separation of whites and colours",
    "Neatly packed and returned to you",
  ],
  bathroom: [
    "Toilet, shower and sink sanitisation",
    "Tile and grout scrubbing",
    "Mirror and fixture polishing",
    "Floor cleaning and odour control",
  ],
  coffee: [
    "Coffee machine and equipment cleaning",
    "Cup, saucer and utensil washing",
    "Counter and prep area wipe-down",
    "Waste removal and tidy-up",
  ],
  glass: [
    "Interior window and glass panel cleaning",
    "Frame and sill wipe-down",
    "Streak-free finish",
    "Safe handling of reachable panes only",
  ],
  combined: [
    "Full home cleaning from the cleaning service",
    "Wash, dry, fold and iron from the laundry service",
    "One professional, one visit",
  ],
};

const NOT_INCLUDED = [
  "Moving heavy furniture or appliances",
  "Exterior windows and high-reach areas",
  "Specialist stain or mould treatment",
  "Pet grooming or animal care",
];

export default function ServiceDetail() {
  const { id } = useParams();
  const serviceId = Number(id);
  const { data: service, isLoading } = useGetService(serviceId, {
    query: { queryKey: getGetServiceQueryKey(serviceId) },
  });
  const { data: workersData } = useListWorkers(
    { serviceId },
    { query: { queryKey: getListWorkersQueryKey({ serviceId }), enabled: !!serviceId } },
  );

  const minHours = service?.minHours ?? 2;
  const [hours, setHours] = useState(Math.max(2, minHours));

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-10">
        <Skeleton className="h-8 w-48" />
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div>
            <Skeleton className="h-72 w-full rounded-xl" />
            <Skeleton className="mt-6 h-10 w-2/3" />
            <Skeleton className="mt-4 h-24 w-full" />
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Service not found</h1>
        <p className="mt-2 text-muted-foreground">This service may no longer be available.</p>
        <Link href="/app/services" className="mt-6 inline-block">
          <Button>Browse all services</Button>
        </Link>
      </div>
    );
  }

  const included = INCLUDED[service.category] ?? INCLUDED.cleaning;
  const total = Math.round(service.pricePerHour * hours * 100) / 100;
  const available = (workersData?.workers ?? []).filter((w) => w.status === WorkerStatus.approved).length;
  const image = service.imageUrl ?? "/service-cleaning.jpg";

  const hoursControl = (
    <div className="rounded-lg border border-border bg-background p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-foreground">How many hours do you need?</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Minimum {minHours} hours · typical visit {service.durationHours} hours
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Reduce hours"
            onClick={() => setHours(Math.max(minHours, hours - 1))}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border transition-colors hover:bg-accent disabled:opacity-40"
            disabled={hours <= minHours}
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-8 text-center text-lg font-bold text-foreground">{hours}</span>
          <button
            type="button"
            aria-label="Add hours"
            onClick={() => setHours(Math.min(24, hours + 1))}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border transition-colors hover:bg-accent disabled:opacity-40"
            disabled={hours >= 24}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mt-4 flex items-end justify-between border-t border-border pt-4">
        <div className="text-sm text-muted-foreground">Estimated total</div>
        <Price amount={total} />
      </div>
      <p className="mt-1 text-right text-xs text-muted-foreground">Pay after the job is done</p>
    </div>
  );

  return (
    <div className="w-full bg-background">
      <div className="container mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10">
        <Link href="/app/services" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" /> All services
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
          <div>
            <div className="overflow-hidden rounded-xl border border-border bg-muted">
              <img src={image} alt={service.name} width={1200} height={700}
                className="h-64 w-full object-cover md:h-80" />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium capitalize text-accent-foreground">
                {service.category}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                <ShieldCheck className="h-4 w-4" /> Vetted professionals
              </span>
              {available > 0 && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Users className="h-4 w-4" /> {available} available
                </span>
              )}
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">{service.name}</h1>
            {service.nameAm && <p className="mt-1 text-sm text-muted-foreground">{service.nameAm}</p>}
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">{service.description}</p>
            {service.descriptionAm && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{service.descriptionAm}</p>
            )}

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-card p-5">
                <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
                  <Check className="h-5 w-5 text-success" /> What's included
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                  {included.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-border bg-card p-5">
                <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
                  <X className="h-5 w-5 text-muted-foreground" /> Not included
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                  {NOT_INCLUDED.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/60" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { icon: Clock, title: "Typical visit", body: `${service.durationHours} hours` },
                { icon: CalendarCheck2, title: "Cancellation", body: "Free up to 24h before" },
                { icon: Wallet, title: "Payment", body: "Cash or wallet, after" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="rounded-lg bg-muted/60 p-4">
                    <Icon className="h-5 w-5 text-primary" />
                    <p className="mt-3 text-sm font-semibold text-foreground">{item.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{item.body}</p>
                  </div>
                );
              })}
            </div>

            {/* Mobile hours selector */}
            <div className="mt-8 lg:hidden">{hoursControl}</div>
          </div>

          {/* Desktop sticky booking panel */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-xl border border-border bg-card p-5 shadow-lg">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">Hourly rate</p>
                  <Price amount={service.pricePerHour} />
                </div>
                <span className="text-xs text-muted-foreground">min {minHours} hr</span>
              </div>
              <div className="mt-5">{hoursControl}</div>
              <Link href={`/app/book?service=${service.id}&hours=${hours}`} className="mt-5 block">
                <Button size="lg" className="w-full gap-2">
                  Continue to booking <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                You'll choose a date, time and helper next.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile sticky bottom bar */}
      <div className="sticky bottom-0 z-20 border-t border-border bg-background/95 p-4 backdrop-blur lg:hidden">
        <div className="container mx-auto flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground">{hours} hours · estimated</p>
            <p className="text-lg font-bold text-foreground">ETB {total}</p>
          </div>
          <Link href={`/app/book?service=${service.id}&hours=${hours}`}>
            <Button className="gap-2">Continue <ArrowRight className="h-4 w-4" /></Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
