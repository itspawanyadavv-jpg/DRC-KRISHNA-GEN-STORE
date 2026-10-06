import { apiRequest } from "./client";
import { Order, PaymentSession, RazorpayResult } from "../types";

export const paymentApi = {
  createPayment: (orderId: number) =>
    apiRequest<PaymentSession>(`/api/payments/create/${orderId}`, {
      method: "POST",
    }),

  verifyPayment: (orderId: number, result: RazorpayResult) =>
    apiRequest<Order>("/api/payments/verify", {
      method: "POST",
      body: JSON.stringify({
        orderId,
        razorpayOrderId: result.razorpay_order_id,
        razorpayPaymentId: result.razorpay_payment_id,
        razorpaySignature: result.razorpay_signature,
      }),
    }),
};
