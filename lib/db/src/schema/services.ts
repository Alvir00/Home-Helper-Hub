import { pgTable, serial, text, real, integer, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const serviceCategoryEnum = pgEnum("service_category", [
  "cleaning",
  "laundry",
  "kitchen",
  "bathroom",
  "coffee",
  "glass",
  // Legacy value retained so existing rows and clients keep working.
  "combined",
]);

export const pricingTypeEnum = pgEnum("pricing_type", ["fixed", "hourly", "per_sqm"]);

export const servicesTable = pgTable("services", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  nameAm: text("name_am"),
  description: text("description").notNull(),
  descriptionAm: text("description_am"),
  // price_per_hour is the hourly_rate for hourly services.
  pricePerHour: real("price_per_hour").notNull(),
  durationHours: real("duration_hours").notNull(),
  category: serviceCategoryEnum("category").notNull(),
  iconUrl: text("icon_url"),
  imageUrl: text("image_url"),
  pricingType: pricingTypeEnum("pricing_type").notNull().default("hourly"),
  basePrice: real("base_price").notNull().default(0),
  estimatedDurationMinutes: integer("estimated_duration_minutes").notNull().default(120),
  minHours: integer("min_hours").notNull().default(2),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const insertServiceSchema = createInsertSchema(servicesTable).omit({ id: true });
export type InsertService = z.infer<typeof insertServiceSchema>;
export type Service = typeof servicesTable.$inferSelect;
