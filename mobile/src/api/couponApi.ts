import { apiRequest } from "./client";
import { Coupon, CouponValidation } from "../types";

export const couponApi = {
  getActiveCoupons: () => apiRequest<Coupon[]>("/api/coupons/active").catch(() => []),

  validateCoupon: (code: string, subtotal: number) =>
    apiRequest<CouponValidation>("/api/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code, subtotal }),
    }),
};
