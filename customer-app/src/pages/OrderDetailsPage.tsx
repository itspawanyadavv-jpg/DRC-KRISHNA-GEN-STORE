import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, MapPin, PackageCheck, RefreshCw, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { cancelOrder, getOrder, reorderOrder } from "../api/store";
import { ErrorState, LoadingState } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";
import { formatDateTime, formatMoney, humanizeStatus } from "../lib/format";
import { payForOrder } from "../lib/razorpay";
import type { OrderStatus } from "../types";

const steps: OrderStatus[] = ["PLACED", "ACCEPTED", "PACKING", "OUT_FOR_DELIVERY", "DELIVERED"];

export function OrderDetailsPage() {
  const { orderId } = useParams();
  const id = Number(orderId);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [actionError, setActionError] = useState<string>();

  const order = useQuery({
    queryKey: ["orders", id],
    queryFn: () => getOrder(id),
    enabled: Number.isFinite(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "DELIVERED" || status === "CANCELLED" ? false : 8000;
    },
  });

  const cancel = useMutation({
    mutationFn: () => cancelOrder(id),
    onSuccess: (data) => {
      queryClient.setQueryData(["orders", id], data);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });

  const reorder = useMutation({
    mutationFn: () => reorderOrder(id),
    onSuccess: (cart) => {
      queryClient.setQueryData(["cart"], cart);
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      navigate("/cart");
    },
    onError: (err) => setActionError(err instanceof Error ? err.message : "Unable to reorder."),
  });

  if (!Number.isFinite(id)) {
    return (
      <div className="container page-section">
        <ErrorState message="This order number is invalid." />
      </div>
    );
  }
  if (order.isPending) {
    return (
      <div className="container page-section">
        <LoadingState label="Loading order details…" />
      </div>
    );
  }
  if (order.isError) {
    return (
      <div className="container page-section">
        <ErrorState message={order.error.message} retry={() => void order.refetch()} />
      </div>
    );
  }

  const current = order.data;
  const currentIndex = steps.indexOf(current.status);
  const canRetryPayment =
    current.paymentMethod === "ONLINE" &&
    current.status === "PLACED" &&
    current.paymentStatus === "PENDING";
  const state = location.state as { paymentError?: string } | null;
  const paymentState = searchParams.get("payment");
  const banner =
    searchParams.get("placed") === "success"
      ? "Your order has been placed successfully."
      : paymentState === "success"
        ? "Payment verified. Your order is confirmed."
        : paymentState === "dismissed"
          ? "Payment was not completed. You can retry below."
          : paymentState === "failed"
            ? state?.paymentError ?? "Payment could not be completed. You can retry below."
            : undefined;

  const retryPayment = async () => {
    setPaymentBusy(true);
    setActionError(undefined);
    try {
      const paid = await payForOrder(current, user!);
      if (paid) {
        queryClient.setQueryData(["orders", id], paid);
        void queryClient.invalidateQueries({ queryKey: ["orders"] });
        navigate(`/orders/${id}?payment=success`, { replace: true });
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Payment could not be completed.");
    } finally {
      setPaymentBusy(false);
    }
  };

  return (
    <section className="container page-section">
      <div className="breadcrumbs">
        <Link to="/orders">Orders</Link>
        <span>/</span>
        <span>Order #{current.id}</span>
      </div>

      <div className="page-heading">
        <div>
          <span className="eyebrow">Placed {formatDateTime(current.createdAt)}</span>
          <h1>Order #{current.id}</h1>
        </div>
        <span className={`status status--${current.status.toLowerCase()}`}>
          {humanizeStatus(current.status)}
        </span>
      </div>

      {banner && (
        <div
          className={
            paymentState === "failed" || paymentState === "dismissed"
              ? "notice notice--warning"
              : "notice notice--success"
          }
          role="status"
        >
          {banner}
        </div>
      )}
      {(actionError || cancel.error) && (
        <div className="notice notice--error" role="alert">
          {actionError ?? cancel.error?.message}
        </div>
      )}

      <div className="details-grid">
        <div className="details-main">
          <article className="detail-card">
            <h2><PackageCheck /> Delivery progress</h2>
            {current.status === "CANCELLED" ? (
              <div className="notice notice--warning">This order was cancelled.</div>
            ) : (
              <ol className="progress-steps">
                {steps.map((step, index) => (
                  <li className={index <= currentIndex ? "complete" : ""} key={step}>
                    <span>{index + 1}</span>
                    <strong>{humanizeStatus(step)}</strong>
                  </li>
                ))}
              </ol>
            )}
          </article>

          <article className="detail-card">
            <h2>Items</h2>
            <div className="order-items">
              {current.items.map((item) => (
                <div key={item.productId}>
                  <span>
                    <Link to={`/products/${item.productId}`}>
                      <strong>{item.name}</strong>
                    </Link>
                    <small>{formatMoney(item.price)} × {item.quantity}</small>
                  </span>
                  <strong>{formatMoney(item.lineTotal)}</strong>
                </div>
              ))}
            </div>
          </article>

          <article className="detail-card">
            <h2><MapPin /> Delivery address</h2>
            <p>
              <strong>{current.customerName}</strong>
              <br />
              {current.customerPhone}
              <br />
              {current.deliveryAddress}
            </p>
          </article>
        </div>

        <aside className="summary-card sticky">
          <h2>Payment summary</h2>
          <div className="summary-line">
            <span>Subtotal</span>
            <strong>{formatMoney(current.subtotal)}</strong>
          </div>
          {current.discountAmount && current.discountAmount > 0 ? (
            <div className="summary-line drc-discount-line">
              <span>Discount{current.couponCode ? ` (${current.couponCode})` : ""}</span>
              <strong>-{formatMoney(current.discountAmount)}</strong>
            </div>
          ) : null}
          <div className="summary-line">
            <span>Delivery</span>
            <strong>{current.deliveryFee === 0 ? "Free" : formatMoney(current.deliveryFee)}</strong>
          </div>
          <hr />
          <div className="summary-line summary-line--total">
            <span>Total</span>
            <strong>{formatMoney(current.total)}</strong>
          </div>

          <div className="payment-status">
            <span>{humanizeStatus(current.paymentMethod)}</span>
            <strong>{humanizeStatus(current.paymentStatus)}</strong>
          </div>

          {canRetryPayment && (
            <button
              className="button button--primary button--wide"
              type="button"
              disabled={paymentBusy}
              onClick={retryPayment}
            >
              <CreditCard size={18} /> {paymentBusy ? "Opening payment…" : "Retry payment"}
            </button>
          )}

          <button
            className="button button--secondary button--wide"
            type="button"
            disabled={reorder.isPending}
            onClick={() => reorder.mutate()}
          >
            <RefreshCw size={17} /> {reorder.isPending ? "Adding items…" : "Reorder items"}
          </button>

          {current.status === "PLACED" && (
            <button
              className="button button--danger-ghost button--wide"
              type="button"
              disabled={cancel.isPending}
              onClick={() => {
                if (window.confirm("Cancel this order and restore its stock?")) cancel.mutate();
              }}
            >
              <RotateCcw size={18} /> {cancel.isPending ? "Cancelling…" : "Cancel order"}
            </button>
          )}
        </aside>
      </div>
    </section>
  );
}
