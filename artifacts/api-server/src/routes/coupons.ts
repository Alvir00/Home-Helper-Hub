import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { rateLimit } from "../lib/rateLimit";
import { validateCoupon } from "../lib/coupons";

const router = Router();

const couponLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  keyPrefix: "coupon-validate",
  keyGenerator: (req) => String(req.userId ?? req.ip ?? "anonymous"),
  message: "Too many coupon attempts. Please try again later.",
});

router.post("/coupons/validate", requireAuth, couponLimiter, async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const serviceId = Number(body.serviceId);
  const subtotal = Number(body.subtotal);

  if (!code || code.length > 40 || !Number.isInteger(serviceId) || serviceId <= 0 ||
      !Number.isFinite(subtotal) || subtotal <= 0) {
    return res.status(400).json({ error: "validation_error", message: "Invalid coupon request" });
  }

  const result = await validateCoupon(code, serviceId, subtotal);
  if (!result.valid) {
    return res.json({ valid: false, reason: result.reason ?? "Coupon is not valid", discountAmount: 0 });
  }
  return res.json({
    valid: true,
    discountAmount: result.discountAmount,
    code: result.coupon?.code,
    discountType: result.coupon?.discountType,
  });
});

export default router;
