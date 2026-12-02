import { db } from "@workspace/db";
import { couponsTable } from "@workspace/db";
import { and, eq, gte, lte } from "drizzle-orm";

export interface CouponResult {
  valid: boolean;
  reason?: string;
  discountAmount: number;
  coupon?: typeof couponsTable.$inferSelect;
}

/**
 * Coupon rules live in one place so checkout and the public validate endpoint
 * always agree. Discounts are rounded to cents (2 decimals).
 */
export async function validateCoupon(
  rawCode: string | undefined,
  serviceId: number,
  subtotal: number,
): Promise<CouponResult> {
  const noDiscount = { valid: false, discountAmount: 0 };
  if (!rawCode?.trim()) return noDiscount;

  const code = rawCode.trim().toUpperCase();
  const now = new Date();
  const [coupon] = await db
    .select()
    .from(couponsTable)
    .where(
      and(
        eq(couponsTable.code, code),
        eq(couponsTable.isActive, true),
        lte(couponsTable.validFrom, now),
        gte(couponsTable.validUntil, now),
      ),
    )
    .limit(1);

  if (!coupon) return { ...noDiscount, reason: "Coupon not found or expired" };

  const serviceIds = coupon.applicableServices ?? [];
  if (serviceIds.length > 0 && !serviceIds.includes(serviceId)) {
    return { ...noDiscount, reason: "Coupon does not apply to this service", coupon };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      ...noDiscount,
      reason: `Minimum order is ETB ${coupon.minOrderAmount}`,
      coupon,
    };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { ...noDiscount, reason: "Coupon has reached its usage limit", coupon };
  }

  const rawDiscount =
    coupon.discountType === "percentage"
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  const discount = Math.min(
    Math.round(rawDiscount * 100) / 100,
    coupon.maxDiscount ?? Number.POSITIVE_INFINITY,
    subtotal,
  );

  return { valid: true, discountAmount: Math.round(discount * 100) / 100, coupon };
}
