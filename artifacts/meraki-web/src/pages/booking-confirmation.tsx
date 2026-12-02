import { Link, useLocation } from "wouter";
import { Check, CalendarCheck2 } from "lucide-react";
import { format } from "date-fns";
import { useGetBooking, getGetBookingQueryKey } from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHero } from "@/components/page-hero";

export default function BookingConfirmation() {
  const [location] = useLocation();
  const params = new URLSearchParams(location.split("?")[1] ?? "");
  const id = Number(params.get("id") ?? window.location.pathname.split("/").pop());
  const { data: booking, isLoading } = useGetBooking(id, {
    query: { enabled: Number.isInteger(id) && id > 0, queryKey: getGetBookingQueryKey(id) },
  });

  return (
    <>
      <PageHero
        eyebrow="Booking received"
        title="Your helper is being confirmed"
        description="We have your request. You will get an in-app notification as soon as an admin confirms your helper."
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-cta text-cta-foreground">
          <Check className="h-8 w-8" />
        </div>
      </PageHero>

      <div className="container mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-lg border border-border bg-card p-6">
          {isLoading ? (
            <div className="space-y-4"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></div>
          ) : booking ? (
            <>
              <p className="text-sm text-muted-foreground">Booking number</p>
              <p className="mt-1 font-mono text-lg font-semibold">{booking.bookingNumber ?? `#${booking.id}`}</p>
              <dl className="mt-6 divide-y divide-border border-t border-border text-sm">
                {[
                  ["Service", booking.service?.name ?? "—"],
                  ["Helper", booking.worker?.name ?? "To be confirmed"],
                  ["When", `${format(new Date(booking.scheduledDate), "PPP")} at ${booking.scheduledTime ?? "—"}`],
                  ["Where", booking.address],
                  ["Payment", booking.paymentMethod === "wallet" ? "Meraki wallet" : "Cash after the job"],
                  ["Total", `ETB ${booking.totalPrice}`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-3">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="text-right font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 flex items-center gap-2 text-xs font-medium text-primary">
                <CalendarCheck2 className="h-4 w-4" /> Free cancellation up to 24 hours before your visit.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">We could not load this booking. Check My bookings for its status.</p>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/app/bookings" className="flex-1">
            <Button className="w-full">View my bookings</Button>
          </Link>
          <Link href="/app" className="flex-1">
            <Button variant="outline" className="w-full">Back to home</Button>
          </Link>
        </div>
      </div>
    </>
  );
}
