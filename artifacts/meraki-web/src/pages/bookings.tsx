import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useListBookings, getListBookingsQueryKey, useReviewBooking, BookingStatus, type Booking } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Clock, ArrowRight, Calendar, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { PageHero } from "@/components/page-hero";

const UPCOMING: BookingStatus[] = [
  BookingStatus.pending,
  BookingStatus.confirmed,
  BookingStatus.assigned,
  BookingStatus.in_progress,
];
const PAST: BookingStatus[] = [BookingStatus.completed, BookingStatus.disputed];

function statusColor(status: BookingStatus) {
  switch (status) {
    case BookingStatus.confirmed:
    case BookingStatus.assigned:
      return "bg-accent text-primary";
    case BookingStatus.completed:
      return "border border-action/30 bg-action/10 text-action";
    case BookingStatus.pending:
      return "border border-border bg-panel text-muted-foreground";
    case BookingStatus.in_progress:
      return "border border-border bg-panel text-ink";
    case BookingStatus.cancelled:
      return "border border-destructive/30 bg-destructive/10 text-destructive";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export default function Bookings() {
  const [activeTab, setActiveTab] = useState("upcoming");
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [reason, setReason] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bookingsData, isLoading } = useListBookings(
    { limit: 100 },
    { query: { queryKey: getListBookingsQueryKey({ limit: 100 }) } },
  );

  const reviewMutation = useReviewBooking();

  const groups = useMemo(() => {
    const all = bookingsData?.bookings ?? [];
    return {
      upcoming: all.filter((b) => UPCOMING.includes(b.status)),
      past: all.filter((b) => PAST.includes(b.status)),
      cancelled: all.filter((b) => b.status === BookingStatus.cancelled),
    };
  }, [bookingsData]);

  const visible = groups[activeTab as keyof typeof groups] ?? [];

  async function cancelBooking() {
    if (!cancelTarget) return;
    try {
      const res = await fetch(`/api/bookings/${cancelTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled", cancellationReason: reason }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message ?? "Could not cancel booking");
      }
      toast({ title: "Booking cancelled", description: "Your cancellation has been recorded." });
      queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
      setCancelTarget(null);
      setReason("");
    } catch (err) {
      toast({ variant: "destructive", title: "Cancellation failed", description: (err as Error).message });
    }
  }

  function submitReview() {
    if (!reviewTarget) return;
    reviewMutation.mutate(
      { id: reviewTarget.id, data: { rating, comment } },
      {
        onSuccess: () => {
          toast({ title: "Thank you for your review!" });
          queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
          setReviewTarget(null);
          setComment("");
          setRating(5);
        },
        onError: (err) => toast({ variant: "destructive", title: "Could not save review", description: err.message }),
      },
    );
  }

  return (
    <>
      <PageHero
        eyebrow="Your bookings"
        title="My bookings"
        description="Manage your past and upcoming service appointments."
      />
      <div className="container mx-auto px-4 py-10 max-w-5xl">
        <div className="mb-6 flex justify-end">
          <Link href="/app/book"><Button>Book a service</Button></Link>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-8 grid w-full grid-cols-3 md:w-[420px]">
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-0">
            {isLoading ? (
              <div className="space-y-4">
                {Array(3).fill(0).map((_, i) => (
                  <Card key={i} className="p-6"><Skeleton className="h-24 w-full" /></Card>
                ))}
              </div>
            ) : visible.length > 0 ? (
              <div className="space-y-4">
                {visible.map((booking) => (
                  <Card key={booking.id} className="overflow-hidden">
                    <div className="flex flex-col md:flex-row">
                      <div className="flex flex-col items-center justify-center border-b border-border bg-accent/40 p-6 text-center md:w-56 md:border-b-0 md:border-r">
                        <div className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
                          {format(new Date(booking.scheduledDate), "MMM")}
                        </div>
                        <div className="mb-1 text-4xl font-bold">{format(new Date(booking.scheduledDate), "dd")}</div>
                        <div className="mb-4 text-sm text-muted-foreground">
                          {format(new Date(booking.scheduledDate), "EEEE, h:mm a")}
                        </div>
                        <Badge variant="outline" className={`border-none ${statusColor(booking.status)}`}>
                          {booking.status.replace("_", " ")}
                        </Badge>
                      </div>

                      <div className="flex-1 p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="text-xl font-bold">{booking.service?.name ?? "Service"}</h3>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                              <Clock className="h-4 w-4" /> {booking.service?.durationHours ?? "—"} hours
                              <span>•</span>
                              <span className="font-medium text-foreground">ETB {booking.totalPrice}</span>
                              {booking.bookingNumber && (
                                <><span>•</span><span className="font-mono text-xs">{booking.bookingNumber}</span></>
                              )}
                            </div>
                          </div>
                          <Link href={`/app/bookings/${booking.id}`}>
                            <Button variant="ghost" size="sm">Details <ArrowRight className="ml-2 h-4 w-4" /></Button>
                          </Link>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-muted/40 p-4">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={booking.worker?.photoUrl || undefined} />
                              <AvatarFallback>{booking.worker?.name?.charAt(0) ?? "?"}</AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="text-sm font-medium">{booking.worker?.name ?? "Helper to be confirmed"}</div>
                              <div className="text-xs text-muted-foreground">{booking.paymentMethod === "wallet" ? "Wallet" : "Cash after the job"}</div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {UPCOMING.includes(booking.status) && booking.status !== BookingStatus.in_progress && (
                              <Button variant="outline" size="sm" onClick={() => setCancelTarget(booking)}>Cancel</Button>
                            )}
                            {booking.status === BookingStatus.completed && !booking.review && (
                              <Button size="sm" onClick={() => setReviewTarget(booking)}>
                                <Star className="mr-2 h-4 w-4" /> Leave review
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-border bg-accent/20 py-20 text-center">
                <Calendar className="mx-auto mb-4 h-12 w-12 opacity-40" />
                <h3 className="mb-2 text-xl font-bold">No bookings found</h3>
                <p className="mx-auto mb-6 max-w-md text-muted-foreground">
                  You don't have any {activeTab} bookings at the moment.
                </p>
                <Link href="/app/book"><Button>Book a service</Button></Link>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={!!cancelTarget} onOpenChange={(open) => !open && setCancelTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this booking?</DialogTitle>
            <DialogDescription>Tell us why so we can improve the service. Free cancellation applies up to 24 hours before the visit.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="cancel-reason">Reason</Label>
            <Input id="cancel-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g., Plans changed" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>Keep booking</Button>
            <Button onClick={cancelBooking}>Cancel booking</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!reviewTarget} onOpenChange={(open) => !open && setReviewTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>How was your service?</DialogTitle>
            <DialogDescription>Your review helps other households choose a trusted helper.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Rating</Label>
              <div className="mt-2 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`}>
                    <Star className={`h-7 w-7 ${n <= rating ? "fill-star text-star" : "text-muted-foreground/30"}`} />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="review-comment">Comment (optional)</Label>
              <Textarea id="review-comment" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What went well?" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewTarget(null)}>Not now</Button>
            <Button onClick={submitReview} disabled={reviewMutation.isPending}>Submit review</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
