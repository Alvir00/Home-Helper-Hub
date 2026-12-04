import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  useListServices,
  getListServicesQueryKey,
  useListWorkers,
  getListWorkersQueryKey,
  useCreateBooking,
  useGetMe,
  getGetMeQueryKey,
  useUpdateMe,
  WorkerStatus,
} from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CalendarIcon, ArrowRight, ArrowLeft, CalendarCheck2, Tag } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { serviceImageMap, RatingBadge, Price } from "@/components/booking";

const ADDIS_NEIGHBORHOODS = [
  "Bole", "Kazanchis", "Piassa", "CMC", "Lideta", "Kirkos", "Yeka", "Kolfe Keranio",
  "Gulele", "Arada", "Addis Ketema", "Nifas Silk-Lafto", "Akaki Kality", "Lemi Kura",
  "Bole Bulbulo", "Sarbet", "Megenagna", "Mexico Square", "Arat Kilo", "Saris",
];

const bookingSchema = z.object({
  serviceId: z.string().min(1, "Please select a service"),
  workerId: z.string().min(1, "Please select a professional"),
  hours: z.number().min(1, "Choose at least one hour").max(24),
  scheduledDate: z.date({ required_error: "Please select a date" }),
  scheduledTime: z.string().min(1, "Please select a time"),
  neighborhood: z.string().min(1, "Please select your neighborhood"),
  addressDetail: z.string().min(2, "Please add your apartment or house number"),
  paymentMethod: z.enum(["cash", "wallet"]),
  couponCode: z.string().optional(),
  notes: z.string().optional(),
});

type BookingValues = z.infer<typeof bookingSchema>;
type AppliedCoupon = { code: string; discountAmount: number };

const STEPS = [
  { n: 1, label: "Service & hours" },
  { n: 2, label: "Date & helper" },
  { n: 3, label: "Address & payment" },
  { n: 4, label: "Review" },
] as const;

function timeSlots() {
  const slots: string[] = [];
  for (let i = 8; i <= 17; i++) {
    slots.push(`${String(i).padStart(2, "0")}:00`, `${String(i).padStart(2, "0")}:30`);
  }
  return slots;
}

export default function Book() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, updateUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState("");

  const urlParams = new URLSearchParams(window.location.search);
  const initialService = urlParams.get("service") || "";
  const initialWorker = urlParams.get("worker") || "";
  const requestedHours = Number(urlParams.get("hours"));
  const initialHours = Number.isFinite(requestedHours) && requestedHours >= 1 && requestedHours <= 24
    ? Math.round(requestedHours)
    : 2;

  const { data: me } = useGetMe({
    query: { queryKey: getGetMeQueryKey(), enabled: isAuthenticated },
  });
  const updateMeMutation = useUpdateMe();

  const savedNeighborhood = (me as any)?.neighborhood || "";
  const savedAddressDetail = me?.address || "";

  const form = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      serviceId: initialService,
      workerId: initialWorker,
      hours: initialHours,
      neighborhood: savedNeighborhood,
      addressDetail: savedAddressDetail,
      paymentMethod: "cash",
      couponCode: "",
      notes: "",
      scheduledTime: "10:00",
    },
  });

  useEffect(() => {
    if (savedNeighborhood) form.setValue("neighborhood", savedNeighborhood);
    if (savedAddressDetail) form.setValue("addressDetail", savedAddressDetail);
  }, [savedNeighborhood, savedAddressDetail]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedServiceId = form.watch("serviceId");
  const selectedWorkerId = form.watch("workerId");
  const selectedDate = form.watch("scheduledDate");
  const hours = form.watch("hours");

  const couponCode = form.watch("couponCode");
  const paymentMethod = form.watch("paymentMethod");

  const { data: services } = useListServices({
    query: { queryKey: getListServicesQueryKey() },
  });

  useEffect(() => {
    const selected = services?.find((s) => s.id.toString() === selectedServiceId);
    const minimum = selected?.minHours ?? 2;
    if (selected && hours < minimum) form.setValue("hours", minimum);
  }, [selectedServiceId, services, hours]); // eslint-disable-line react-hooks/exhaustive-deps
  const { data: workersData } = useListWorkers(
    { serviceId: selectedServiceId ? Number(selectedServiceId) : undefined },
    {
      query: {
        queryKey: getListWorkersQueryKey({ serviceId: selectedServiceId ? Number(selectedServiceId) : undefined }),
        enabled: !!selectedServiceId,
      },
    },
  );

  const createBookingMutation = useCreateBooking();
  const selectedServiceObj = services?.find((s) => s.id.toString() === selectedServiceId);
  const selectedWorkerObj = workersData?.workers.find((w) => w.id.toString() === selectedWorkerId);

  const subtotal = selectedServiceObj ? Math.round(selectedServiceObj.pricePerHour * hours * 100) / 100 : 0;
  const discount = coupon?.discountAmount ?? 0;
  const total = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

  // Clear a stale coupon whenever its inputs change.
  useEffect(() => {
    setCoupon(null);
    setCouponError("");
  }, [selectedServiceId, hours]); // eslint-disable-line react-hooks/exhaustive-deps

  async function applyCoupon() {
    setCouponError("");
    setCoupon(null);
    if (!couponCode?.trim()) {
      setCouponError("Enter a coupon code first.");
      return;
    }
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode, serviceId: Number(selectedServiceId), subtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setCouponError(data.reason ?? "That coupon cannot be used here.");
        return;
      }
      setCoupon({ code: String(data.code ?? couponCode).toUpperCase(), discountAmount: Number(data.discountAmount) });
      toast({ title: "Coupon applied", description: `ETB ${data.discountAmount} off your booking.` });
    } catch {
      setCouponError("Could not check that coupon. Please try again.");
    }
  }

  function onSubmit(values: BookingValues) {
    if (!isAuthenticated) {
      toast({ title: "Authentication required", description: "Please log in to complete your booking." });
      setLocation(`/login?redirect=/app/book`);
      return;
    }
    const minimumHours = selectedServiceObj?.minHours ?? 2;
    if (selectedServiceObj && values.hours < minimumHours) {
      setCouponError("");
      toast({ variant: "destructive", title: "Minimum hours", description: `${selectedServiceObj.name} needs at least ${minimumHours} hours.` });
      setStep(1);
      return;
    }

    const [h, m] = values.scheduledTime.split(":");
    const scheduledDateTime = new Date(values.scheduledDate);
    scheduledDateTime.setHours(parseInt(h, 10), parseInt(m, 10), 0, 0);

    createBookingMutation.mutate(
      {
        data: {
          serviceId: Number(values.serviceId),
          workerId: Number(values.workerId),
          scheduledDate: scheduledDateTime.toISOString(),
          hours: values.hours,
          scheduledTime: values.scheduledTime,
          bookingType: "scheduled",
          address: `${values.neighborhood} — ${values.addressDetail}`,
          area: values.neighborhood,
          paymentMethod: values.paymentMethod,
          couponCode: coupon?.code,
          notes: values.notes,
        },
      },
      {
        onSuccess: (booking) => {
          toast({ title: "Booking received", description: "We are confirming your helper now." });
          if (values.neighborhood !== savedNeighborhood || values.addressDetail !== savedAddressDetail) {
            updateMeMutation.mutate(
              { data: { neighborhood: values.neighborhood, address: values.addressDetail } as any },
              {
                onSuccess: (updated) => {
                  updateUser(updated);
                  queryClient.setQueryData(getGetMeQueryKey(), updated);
                },
              },
            );
          }
          setLocation(`/app/booking-confirmed/${booking.id}`);
        },
        onError: (error) => {
          toast({ variant: "destructive", title: "Booking failed", description: error.message || "An error occurred while booking." });
        },
      },
    );
  }

  const canContinue =
    step === 1 ? !!selectedServiceId && hours >= (selectedServiceObj?.minHours ?? 2) :
    step === 2 ? !!selectedWorkerId && !!selectedDate :
    step === 3 ? !!form.getValues("neighborhood") && form.getValues("addressDetail").length >= 2 :
    true;

  return (
    <>
      <PageHero
        eyebrow="Book a service"
        title="A cleaner home in four simple steps"
        description="Pick a service, choose a helper and a time. Pay after the job is done."
      >
        <div className="flex flex-wrap items-center justify-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s.n} className="flex items-center gap-2">
              <div className={cn(
                "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium",
                step >= s.n ? "bg-brand text-white" : "bg-accent text-primary",
              )}>
                <span className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold",
                  step >= s.n ? "bg-cta text-cta-foreground" : "bg-background/80 text-primary",
                )}>{s.n}</span>
                {s.label}
              </div>
              {i < STEPS.length - 1 && <div className="h-px w-4 bg-border" />}
            </div>
          ))}
        </div>
      </PageHero>

      <div className="container mx-auto px-4 md:px-6 py-8 pb-32 max-w-5xl">
        <div className="grid md:grid-cols-3 gap-6 items-start">
          <div className="md:col-span-2">
            <div className="rounded-lg border border-border bg-card overflow-hidden">
              <Form {...form}>
                <form id="booking-form" onSubmit={form.handleSubmit(onSubmit)}>
                  {/* STEP 1 — SERVICE & HOURS */}
                  {step === 1 && (
                    <div className="p-5 md:p-6">
                      <h2 className="mb-4 text-lg font-bold">Choose a service</h2>
                      <div className="space-y-3">
                        {services?.map((service) => (
                          <div
                            key={service.id}
                            className={cn(
                              "flex cursor-pointer gap-4 rounded-lg border-2 p-4 transition-colors",
                              selectedServiceId === service.id.toString()
                                ? "border-primary bg-accent/60"
                                : "border-border hover:border-primary/40",
                            )}
                            onClick={() => {
                              form.setValue("serviceId", service.id.toString());
                              form.setValue("workerId", "");
                            }}
                          >
                            <img
                              src={service.imageUrl || serviceImageMap[service.name] || "/service-cleaning.jpg"}
                              alt={service.name}
                              width={64}
                              height={64}
                              loading="lazy"
                              decoding="async"
                              className="h-16 w-16 shrink-0 rounded-md object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <h3 className="font-bold">{service.name}</h3>
                              <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{service.description}</p>
                            </div>
                            <div className="shrink-0 text-right">
                              <Price amount={service.pricePerHour} />
                              <div className="mt-1 text-xs text-muted-foreground">from {service.minHours} hr</div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {selectedServiceObj && (
                        <div className="mt-6 rounded-lg border border-border bg-background p-4">
                          <FormField
                            control={form.control}
                            name="hours"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>How many hours?</FormLabel>
                                <Select
                                  value={String(field.value)}
                                  onValueChange={(value) => field.onChange(Number(value))}
                                >
                                  <FormControl>
                                    <SelectTrigger className="h-11">
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {Array.from({ length: 9 }, (_, i) => i + 1)
                                      .filter((n) => n >= (selectedServiceObj.minHours ?? 2))
                                      .map((n) => (
                                        <SelectItem key={n} value={String(n)}>{n} hour{n === 1 ? "" : "s"}</SelectItem>
                                      ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <p className="mt-2 text-sm text-muted-foreground">
                            ETB {selectedServiceObj.pricePerHour} × {hours} hr = <strong className="text-foreground">ETB {subtotal}</strong>
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* STEP 2 — DATE, TIME & HELPER */}
                  {step === 2 && (
                    <div className="p-5 md:p-6">
                      <h2 className="mb-4 text-lg font-bold">Pick a time and helper</h2>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="scheduledDate"
                          render={({ field }) => (
                            <FormItem className="flex flex-col">
                              <FormLabel>Date</FormLabel>
                              <Popover>
                                <PopoverTrigger asChild>
                                  <FormControl>
                                    <Button variant="outline" className={cn("h-11 w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                      {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                    </Button>
                                  </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                  <Calendar
                                    mode="single"
                                    selected={field.value}
                                    onSelect={field.onChange}
                                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                                    initialFocus
                                  />
                                </PopoverContent>
                              </Popover>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="scheduledTime"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Start time</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-11"><SelectValue placeholder="Select a time" /></SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {timeSlots().map((time) => (
                                    <SelectItem key={time} value={time}>{time}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="mt-6">
                        <FormLabel>Available helpers</FormLabel>
                        {!workersData || workersData.workers.length === 0 ? (
                          <p className="mt-3 rounded-lg border border-dashed border-border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
                            No helpers are available for this service right now.
                          </p>
                        ) : (
                          <div className="mt-3 grid gap-3">
                            {workersData.workers
                              .filter((w) => w.status === WorkerStatus.approved)
                              .map((worker) => (
                                <div
                                  key={worker.id}
                                  className={cn(
                                    "flex cursor-pointer items-center gap-4 rounded-lg border-2 p-4 transition-colors",
                                    selectedWorkerId === worker.id.toString()
                                      ? "border-primary bg-accent/60"
                                      : "border-border hover:border-primary/40",
                                  )}
                                  onClick={() => form.setValue("workerId", worker.id.toString())}
                                >
                                  <img
                                    src={worker.photoUrl || "/worker-1.jpg"}
                                    alt={worker.name}
                                    width={56}
                                    height={56}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-14 w-14 shrink-0 rounded-md object-cover"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <h3 className="truncate font-bold">{worker.name}</h3>
                                    <div className="mt-0.5 text-xs text-muted-foreground">{worker.completedBookings} jobs completed</div>
                                  </div>
                                  <RatingBadge score={worker.rating} />
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* STEP 3 — ADDRESS, PAYMENT & COUPON */}
                  {step === 3 && (
                    <div className="space-y-5 p-5 md:p-6">
                      <h2 className="text-lg font-bold">Where should we come?</h2>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="neighborhood"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Area / neighborhood</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-11">
                                    <SelectValue placeholder="Select your neighborhood" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {ADDIS_NEIGHBORHOODS.map((name) => (
                                    <SelectItem key={name} value={name}>{name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="addressDetail"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Apartment / house number</FormLabel>
                              <FormControl>
                                <Input placeholder="e.g., Apt 4B, near Total" className="h-11" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="paymentMethod"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Payment method</FormLabel>
                            <div className="grid grid-cols-2 gap-3">
                              {(["cash", "wallet"] as const).map((method) => (
                                <button
                                  key={method}
                                  type="button"
                                  onClick={() => field.onChange(method)}
                                  className={cn(
                                    "rounded-lg border-2 p-4 text-left transition-colors",
                                    field.value === method ? "border-primary bg-accent/60" : "border-border hover:border-primary/40",
                                  )}
                                >
                                  <div className="font-semibold capitalize">{method === "cash" ? "Cash after the job" : "Meraki wallet"}</div>
                                  <div className="mt-1 text-xs text-muted-foreground">
                                    {method === "cash" ? "Pay the helper directly" : "Pay from your wallet balance"}
                                  </div>
                                </button>
                              ))}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div>
                        <FormLabel>Coupon (optional)</FormLabel>
                        <div className="mt-2 flex gap-2">
                          <FormField
                            control={form.control}
                            name="couponCode"
                            render={({ field }) => (
                              <FormControl>
                                <Input placeholder="e.g., MERAKI10" className="h-11" {...field} />
                              </FormControl>
                            )}
                          />
                          <Button type="button" onClick={applyCoupon} className="shrink-0 gap-2">
                            <Tag className="h-4 w-4" /> Apply
                          </Button>
                        </div>
                        {coupon && <p className="mt-2 text-sm font-medium text-primary">ETB {coupon.discountAmount} off with {coupon.code}</p>}
                        {couponError && <p className="mt-2 text-sm text-destructive">{couponError}</p>}
                      </div>

                      <FormField
                        control={form.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Special instructions (optional)</FormLabel>
                            <FormControl>
                              <Textarea placeholder="E.g., please focus on the kitchen. I have a friendly dog." className="resize-none" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {/* STEP 4 — REVIEW & CONFIRM */}
                  {step === 4 && (
                    <div className="p-5 md:p-6">
                      <h2 className="mb-4 text-lg font-bold">Review your booking</h2>
                      <dl className="divide-y divide-border rounded-lg border border-border">
                        {[
                          ["Service", selectedServiceObj?.name ?? "—"],
                          ["Duration", `${hours} hour${hours === 1 ? "" : "s"}`],
                          ["Helper", selectedWorkerObj?.name ?? "—"],
                          ["When", selectedDate ? `${format(selectedDate, "PPP")} at ${form.getValues("scheduledTime")}` : "—"],
                          ["Address", `${form.getValues("neighborhood")} — ${form.getValues("addressDetail")}`],
                          ["Payment", paymentMethod === "cash" ? "Cash after the job" : "Meraki wallet"],
                          ["Coupon", coupon?.code ?? "None"],
                        ].map(([label, value]) => (
                          <div key={label} className="flex justify-between gap-4 px-4 py-3 text-sm">
                            <dt className="text-muted-foreground">{label}</dt>
                            <dd className="text-right font-medium">{value}</dd>
                          </div>
                        ))}
                        <div className="flex items-center justify-between px-4 py-4">
                          <dt className="font-semibold">Total</dt>
                          <dd className="text-xl font-bold">ETB {total}</dd>
                        </div>
                      </dl>
                      <p className="mt-4 flex items-center gap-2 text-xs font-medium text-primary">
                        <CalendarCheck2 className="h-4 w-4" /> Free cancellation up to 24 hours before your visit.
                      </p>
                    </div>
                  )}
                </form>
              </Form>
            </div>
          </div>

          {/* SUMMARY SIDEBAR */}
          <div className="md:col-span-1">
            <div className="sticky top-24 rounded-lg border border-border bg-card overflow-hidden">
              <div className="border-b border-border px-5 py-4">
                <h2 className="font-bold">Your booking</h2>
              </div>
              <div className="space-y-4 p-5">
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Service</div>
                  <div className="mt-0.5 text-sm font-semibold">{selectedServiceObj?.name ?? "Not selected"}</div>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Helper</div>
                  {selectedWorkerObj ? (
                    <div className="mt-1 flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={selectedWorkerObj.photoUrl || undefined} />
                        <AvatarFallback className="text-[10px]">{selectedWorkerObj.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-semibold">{selectedWorkerObj.name}</span>
                    </div>
                  ) : (
                    <div className="mt-0.5 text-sm italic text-muted-foreground">Not selected</div>
                  )}
                </div>
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Date & time</div>
                  <div className="mt-0.5 text-sm font-semibold">
                    {selectedDate ? `${format(selectedDate, "MMM d, yyyy")} at ${form.watch("scheduledTime")}` : "Not selected"}
                  </div>
                </div>
                <div className="border-t border-border pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Estimated total</span>
                    <span className="text-xl font-bold">{selectedServiceObj ? `ETB ${total}` : "--"}</span>
                  </div>
                  {selectedServiceObj && (
                    <p className="mt-0.5 text-right text-xs text-muted-foreground">
                      {hours} hr · {discount > 0 ? `ETB ${discount} discount · ` : ""}pay after the job
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-primary">
                  <CalendarCheck2 className="h-4 w-4" /> Free cancellation up to 24h before
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky step navigation */}
      <div className="sticky bottom-0 z-20 border-t border-border bg-void/95 backdrop-blur-sm">
        <div className="container mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          {step > 1 ? (
            <Button variant="outline" type="button" onClick={() => setStep((step - 1) as 1 | 2 | 3)} className="gap-2">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          ) : (
            <Link href="/app"><Button variant="ghost" type="button">Cancel</Button></Link>
          )}
          {step < 4 ? (
            <Button
              type="button"
              onClick={() => setStep((step + 1) as 2 | 3 | 4)}
              disabled={!canContinue}
              className="gap-2 px-8 font-bold"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="submit" form="booking-form" disabled={createBookingMutation.isPending} className="px-8 font-bold">
              {createBookingMutation.isPending ? "Confirming..." : "Confirm booking"}
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
