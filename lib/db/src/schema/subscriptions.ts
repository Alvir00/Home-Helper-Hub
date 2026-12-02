import { pgTable, serial, integer, text, real, timestamp, pgEnum, boolean, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { paymentStatusEnum } from "./bookings";

export const subscriptionStatusEnum = pgEnum("subscription_status", ["active", "cancelled", "expired"]);
export const planFrequencyEnum = pgEnum("plan_frequency", ["weekly", "biweekly", "monthly"]);

export const subscriptionPlansTable = pgTable("subscription_plans", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  priceMonthly: real("price_monthly").notNull(),
  // bookingsPerMonth is the visits_per_month count used by the UI.
  bookingsPerMonth: integer("bookings_per_month").notNull(),
  // discountPercent is the discount_percentage value.
  discountPercent: integer("discount_percent").notNull().default(0),
  features: text("features").array().notNull().default([]),
  // `popular` is the is_popular flag.
  popular: boolean("popular").notNull().default(false),
  frequency: planFrequencyEnum("frequency").notNull().default("monthly"),
  hoursPerVisit: integer("hours_per_visit").notNull().default(2),
  isActive: boolean("is_active").notNull().default(true),
});

export const userSubscriptionsTable = pgTable("user_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  planId: integer("plan_id").notNull().references(() => subscriptionPlansTable.id),
  status: subscriptionStatusEnum("status").notNull().default("active"),
  startDate: timestamp("start_date").notNull().defaultNow(),
  endDate: timestamp("end_date").notNull(),
  bookingsUsed: integer("bookings_used").notNull().default(0),
  paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
  paymentMethod: text("payment_method"),
  paidAt: timestamp("paid_at"),
}, (table) => [
  index("IDX_user_subscriptions_user_status").on(table.userId, table.status),
]);

export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlansTable).omit({ id: true });
export const insertUserSubscriptionSchema = createInsertSchema(userSubscriptionsTable).omit({ id: true });
export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;
export type InsertUserSubscription = z.infer<typeof insertUserSubscriptionSchema>;
export type SubscriptionPlan = typeof subscriptionPlansTable.$inferSelect;
export type UserSubscription = typeof userSubscriptionsTable.$inferSelect;
