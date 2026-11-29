import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, CheckCircle2, CreditCard, MapPin, ShieldCheck, Tag, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  checkDelivery,
  getActiveCoupons,
  getAddresses,
  getCart,
  placeOrder,
  validateCoupon,
} from "../api/store";
import { ErrorState, LoadingState } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";
import { formatMoney } from "../lib/format";
import { payForOrder } from "../lib/razorpay";
import { useStoreInfo } from "../lib/useStoreInfo";
import type { CouponValidation, Order, PaymentMethod } from "../types";

export function CheckoutPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const store = useStoreInfo();
  const cart = useQuery({ queryKey: ["cart"], queryFn: getCart });
  const addresses = useQuery({ queryKey: ["addresses"], queryFn: getAddresses });
  const activeCoupons = useQuery({ queryKey: ["active-coupons"], queryFn: getActiveCoupons });

  const [selectedId, setSelectedId] = useState<number>();
  const [method, setMethod] = useState<PaymentMethod>("COD");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidation | null>(null);
  const [couponMessage, setCouponMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const activeAddressId = selectedId ?? addresses.data?.[0]?.id;

  if (cart.isPending || addresses.isPending) {
    return (
      <div className="container page-section">
        <LoadingState label="Preparing checkout…" />
      </div>
    );
  }
  if (cart.isError || addresses.isError) {
    return (
      <div className="container page-section">
        <ErrorState message={(cart.error ?? addresses.error)?.message ?? "Unable to prepare checkout."} />
      </div>
    );
  }
  if (!cart.data.items.length) {
    return (
      <div className="container page-section">
        <div className="state-panel">
          <h1>Your cart is empty</h1>
          <Link className="button button--primary" to="/">Browse products</Link>
        </div>
      </div>
    );
  }

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    setCouponMessage(null);
    try {
      const res = await validateCoupon(code, cart.data.total);
      if (res.valid) {
        setAppliedCoupon(res);
        setCouponInput(res.code);
        setCouponMessage({ ok: true, text: res.message });
      } else {
        setAppliedCoupon(null);
        setCouponMessage({ ok: false, text: res.message });
      }
    } catch (e) {
      setAppliedCoupon(null);
      setCouponMessage({ ok: false, text: e instanceof Error ? e.message : "Could not validate coupon" });
    } finally {
      setApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage(null);
  };

  const discount = appliedCoupon?.valid ? appliedCoupon.discountAmount : 0;
  const deliveryFee = store ? (cart.data.total >= store.freeDeliveryAbove ? 0 : store.deliveryFee) : 0;
  const finalTotal = Math.max(0, cart.data.total - discount + deliveryFee);

  const submit = async () => {
    const address = addresses.data.find((item) => item.id === activeAddressId);
    if (!address) {
      setError("Select or add a delivery address.");
      return;
    }
    setBusy(true);
    setError(undefined);
    let createdOrder: Order | undefined;
    try {
      const delivery = await checkDelivery(address.latitude, address.longitude);
      if (!delivery.deliverable) {
        throw new Error(
          `This address is ${delivery.distanceKm} km away. Delivery is available within ${delivery.radiusKm} km.`,
        );
      }
      createdOrder = await placeOrder(
        address.id,
        method,
        appliedCoupon?.valid ? appliedCoupon.code : undefined,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["cart"] }),
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
      ]);
      if (method === "COD") {
        navigate(`/orders/${createdOrder.id}?placed=success`);
        return;
      }
      const paidOrder = await payForOrder(createdOrder, user!);
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      navigate(`/orders/${createdOrder.id}?payment=${paidOrder ? "success" : "dismissed"}`);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unable to place your order.";
      if (createdOrder) {
        navigate(`/orders/${createdOrder.id}?payment=failed`, { state: { paymentError: message } });
      } else {
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container page-section">
      <div className="page-heading">
        <div>
          <h1>Checkout</h1>
          <p>Choose your delivery address, apply offers, and pay securely.</p>
        </div>
      </div>

      {error && <div className="notice notice--error" role="alert">{error}</div>}

      <div className="checkout-grid">
        <div className="checkout-main">
          <div className="form-card">
            <div className="section-heading compact">
              <div><span className="step-number">1</span><h2>Delivery address</h2></div>
              <Link to="/addresses">Manage addresses</Link>
            </div>
            {!addresses.data.length ? (
              <div className="empty-inline">
                <p>Add an address before placing your order.</p>
                <Link className="button button--secondary" to="/addresses">Add address</Link>
              </div>
            ) : (
              <div className="choice-list">
                {addresses.data.map((address) => (
                  <label
                    className={activeAddressId === address.id ? "choice-card selected" : "choice-card"}
                    key={address.id}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={activeAddressId === address.id}
                      onChange={() => setSelectedId(address.id)}
                    />
                    <MapPin />
                    <span>
                      <strong>{address.fullName}</strong>
                      <small>{address.line1}, {address.city} – {address.pincode}</small>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="form-card">
            <div className="section-heading compact">
              <div><span className="step-number">2</span><h2>Offers &amp; promo coupons</h2></div>
            </div>
            <div className="drc-coupon-row">
              <div className="drc-coupon-input-wrap">
                <Tag size={16} />
                <input
                  type="text"
                  placeholder="Enter coupon code (e.g. FRESH10)"
                  value={couponInput}
                  disabled={Boolean(appliedCoupon?.valid)}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                />
              </div>
              {appliedCoupon?.valid ? (
                <button type="button" className="button button--ghost" onClick={removeCoupon}>
                  <X size={16} /> Remove
                </button>
              ) : (
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={applyingCoupon || !couponInput.trim()}
                  onClick={() => void handleApplyCoupon()}
                >
                  {applyingCoupon ? "Checking…" : "Apply"}
                </button>
              )}
            </div>

            {couponMessage && (
              <p className={couponMessage.ok ? "drc-coupon-msg ok" : "drc-coupon-msg err"}>
                {couponMessage.ok && <CheckCircle2 size={15} />}
                {couponMessage.text}
              </p>
            )}

            {!!activeCoupons.data?.length && !appliedCoupon?.valid && (
              <div className="drc-coupon-chips">
                {activeCoupons.data.slice(0, 4).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="drc-coupon-pill"
                    onClick={() => void handleApplyCoupon(c.code)}
                  >
                    <strong>{c.code}</strong>
                    <span>
                      {c.discountType === "PERCENTAGE"
                        ? `${c.discountValue}% off`
                        : `${formatMoney(c.discountValue)} off`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="form-card">
            <div className="section-heading compact">
              <div><span className="step-number">3</span><h2>Payment method</h2></div>
            </div>
            <div className="payment-grid">
              <button
                className={method === "COD" ? "payment-choice selected" : "payment-choice"}
                type="button"
                onClick={() => setMethod("COD")}
              >
                <Banknote />
                <strong>Cash on delivery</strong>
                <span>Pay when your order arrives</span>
              </button>
              <button
                className={method === "ONLINE" ? "payment-choice selected" : "payment-choice"}
                type="button"
                onClick={() => setMethod("ONLINE")}
              >
                <CreditCard />
                <strong>Pay online</strong>
                <span>UPI, Cards &amp; Wallets via Razorpay</span>
              </button>
            </div>
          </div>
        </div>

        <aside className="summary-card sticky">
          <h2>Order summary</h2>
          {cart.data.items.map((item) => (
            <div className="summary-line summary-line--item" key={item.itemId}>
              <span>{item.name} × {item.quantity}</span>
              <strong>{formatMoney(item.lineTotal)}</strong>
            </div>
          ))}
          <hr />
          <div className="summary-line">
            <span>Subtotal</span>
            <strong>{formatMoney(cart.data.total)}</strong>
          </div>
          {discount > 0 && (
            <div className="summary-line drc-discount-line">
              <span>Coupon ({appliedCoupon?.code})</span>
              <strong>-{formatMoney(discount)}</strong>
            </div>
          )}
          {store && (
            <div className="summary-line">
              <span>Delivery</span>
              <strong>{deliveryFee === 0 ? "Free" : formatMoney(deliveryFee)}</strong>
            </div>
          )}
          <hr />
          <div className="summary-line summary-line--total">
            <span>To pay</span>
            <strong>{formatMoney(finalTotal)}</strong>
          </div>
          <p className="summary-note">The store confirms the final total when you place the order.</p>
          <button
            className="button button--primary button--wide"
            type="button"
            disabled={busy || !addresses.data.length || (Boolean(store) && cart.data.total < store!.minOrderValue)}
            onClick={submit}
          >
            {busy ? "Placing order…" : method === "COD" ? "Place order" : "Pay online"}
          </button>
          <p className="secure-note"><ShieldCheck /> Payments are verified on the store server.</p>
        </aside>
      </div>
    </section>
  );
}
