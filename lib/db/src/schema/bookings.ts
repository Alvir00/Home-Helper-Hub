import { pgTable, serial, integer, text, timestamp, real, pgEnum, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { workersTable } from "./workers";
import { servicesTable } from "./services";

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
  "disputed",
]);

export const bookingTypeEnum = pgEnum("booking_type", ["instant", "scheduled"]);

/**
 * Payment state for a booking. Even when money changes hands in cash or via
 * Telebirr outside the app, the admin console needs to record whether the job
 * was paid so revenue can be reconciled.
 */
export const paymentStatusEnum = pgEnum("payment_status", [
  "unpaid",
  "paid",
  "refunded",
]);

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  // Stable human-facing reference, e.g. MRK-20261129-1042.
  bookingNumber: text("booking_number"),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  workerId: integer("worker_id").notNull().references(() => workersTable.id),
  serviceId: integer("service_id").notNull().references(() => servicesTable.id),
  // Denormalised snapshots keep old bookings readable if a name changes later.
  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  providerName: text("provider_name"),
  serviceName: text("service_name"),
  serviceCategory: text("service_category"),
  scheduledDate: timestamp("scheduled_date").notNull(),
  scheduledTime: text("scheduled_time"),
  bookingType: bookingTypeEnum("booking_type").notNull().default("scheduled"),
  address: text("address").notNull(),
  area: text("area"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  notes: text("notes"),
  status: bookingStatusEnum("status").notNull().default("pending"),
  baseAmount: real("base_amount"),
  discountAmount: real("discount_amount").notNull().default(0),
  // totalPrice is the final total_amount charged to the customer.
  totalPrice: real("total_price").notNull(),
  paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
  paymentMethod: text("payment_method"),
  couponCode: text("coupon_code"),
  paidAt: timestamp("paid_at"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  cancelledAt: timestamp("cancelled_at"),
  cancellationReason: text("cancellation_reason"),
  // Legacy rating/review fields are kept for the existing review flow; the
  // canonical review lives in `reviews` and is joined by bookingId.
  rating: integer("rating"),
  review: text("review"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("IDX_bookings_user_created").on(table.userId, table.createdAt),
  index("IDX_bookings_worker_date").on(table.workerId, table.scheduledDate),
  index("IDX_bookings_status").on(table.status),
  index("IDX_bookings_created").on(table.createdAt),
  index("IDX_bookings_number").on(table.bookingNumber),
]);

export const reviewsTable = pgTable("reviews", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull().references(() => bookingsTable.id, { onDelete: "cascade" }).unique(),
  customerId: integer("customer_id").references(() => usersTable.id, { onDelete: "cascade" }),
  providerId: integer("provider_id").references(() => workersTable.id, { onDelete: "set null" }),
  serviceName: text("service_name"),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  isFlagged: integer("is_flagged").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertBookingSchema = createInsertSchema(bookingsTable).omit({ id: true, createdAt: true });
export const insertReviewSchema = createInsertSchema(reviewsTable).omit({ id: true, createdAt: true });
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Booking = typeof bookingsTable.$inferSelect;
export type Review = typeof reviewsTable.$inferSelect;
