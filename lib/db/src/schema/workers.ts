import { pgTable, serial, text, real, integer, timestamp, pgEnum, primaryKey, index, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { servicesTable } from "./services";

export const workerStatusEnum = pgEnum("worker_status", ["pending", "approved", "suspended"]);

export const verificationStatusEnum = pgEnum("verification_status", [
  "pending",
  "verified",
  "rejected",
  "suspended",
]);

export const workerApplicationStatusEnum = pgEnum("worker_application_status", [
  "pending",
  "approved",
  "rejected",
]);

export const workersTable = pgTable("workers", {
  id: serial("id").primaryKey(),
  // Linked account, when the provider has registered on the platform.
  userId: integer("user_id").references(() => usersTable.id, { onDelete: "set null" }),
  // `name` is the provider's full name.
  name: text("name").notNull(),
  email: text("email"),
  bio: text("bio"),
  phone: text("phone"),
  photoUrl: text("photo_url"),
  area: text("area"),
  // Identity and business documents uploaded during verification.
  idDocumentUrl: text("id_document_url"),
  businessLicenseUrl: text("business_license_url"),
  verificationStatus: verificationStatusEnum("verification_status").notNull().default("pending"),
  isAvailable: boolean("is_available").notNull().default(true),
  rating: real("rating"),
  totalReviews: integer("total_reviews").notNull().default(0),
  // completedBookings is the provider's total_jobs count.
  completedBookings: integer("completed_bookings").notNull().default(0),
  totalEarnings: real("total_earnings").notNull().default(0),
  availableBalance: real("available_balance").notNull().default(0),
  // `status` remains the admin approval flag used by the existing console.
  status: workerStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("IDX_workers_status").on(table.status),
  index("IDX_workers_rating").on(table.rating),
  index("IDX_workers_user").on(table.userId),
  index("IDX_workers_verification").on(table.verificationStatus),
]);

export const workerServicesTable = pgTable("worker_services", {
  workerId: integer("worker_id").notNull().references(() => workersTable.id, { onDelete: "cascade" }),
  serviceId: integer("service_id").notNull().references(() => servicesTable.id, { onDelete: "cascade" }),
}, (table) => [
  primaryKey({ columns: [table.workerId, table.serviceId] }),
  index("IDX_worker_services_service").on(table.serviceId),
]);

/**
 * Public applications from prospective helpers. Approving one creates a row in
 * `workers` and links the chosen services; the application is kept for audit.
 */
export const workerApplicationsTable = pgTable("worker_applications", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  neighborhood: text("neighborhood"),
  bio: text("bio"),
  serviceIds: jsonb("service_ids").$type<number[]>().notNull().default([]),
  status: workerApplicationStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
}, (table) => [
  index("IDX_worker_applications_status").on(table.status, table.createdAt),
]);

export const insertWorkerSchema = createInsertSchema(workersTable).omit({ id: true, createdAt: true });
export type InsertWorker = z.infer<typeof insertWorkerSchema>;
export type Worker = typeof workersTable.$inferSelect;
