import { createPayment, verifyPayment } from "../api/store";
import type { AuthResponse, Order, PaymentSession, RazorpayResult } from "../types";

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string };
  theme: { color: string };
  handler: (result: RazorpayResult) => void;
  modal: { ondismiss: () => void };
}

interface RazorpayInstance {
  open: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

let scriptPromise: Promise<void> | undefined;

export function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    const script = existing ?? document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener(
      "error",
      () => {
        scriptPromise = undefined;
        reject(new Error("Unable to load Razorpay. Check your connection and try again."));
      },
      { once: true },
    );
    if (!existing) document.body.appendChild(script);
  });
  return scriptPromise;
}

function openCheckout(
  payment: PaymentSession,
  order: Order,
  user: AuthResponse,
): Promise<RazorpayResult | null> {
  return new Promise((resolve, reject) => {
    if (!window.Razorpay) {
      reject(new Error("Razorpay checkout is unavailable."));
      return;
    }
    let settled = false;
    const finish = (result: RazorpayResult | null) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const instance = new window.Razorpay({
      key: payment.keyId,
      amount: payment.amount,
      currency: payment.currency,
      name: "DRC Krishna Gen Store",
      description: `Grocery order #${order.id}`,
      order_id: payment.razorpayOrderId,
      prefill: { name: user.name, email: user.email },
      theme: { color: "#1f6f50" },
      handler: (result) => finish(result),
      modal: { ondismiss: () => finish(null) },
    });
    instance.open();
  });
}

export async function payForOrder(order: Order, user: AuthResponse): Promise<Order | null> {
  await loadRazorpay();
  const payment = await createPayment(order.id);
  const result = await openCheckout(payment, order, user);
  if (!result) return null;
  return verifyPayment(order.id, result);
}
