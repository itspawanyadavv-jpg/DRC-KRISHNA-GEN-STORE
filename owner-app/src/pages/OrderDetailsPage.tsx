import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, IndianRupee as CircleIndianRupee, ExternalLink, MapPin, PackageCheck, Phone, Printer, RotateCcw, Truck, UserRound } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getAdminOrder, getDelivery, markCodPaid, markRefunded, updateOrderStatus } from "../api/store";
import { ErrorState, LoadingState } from "../components/Feedback";
import { formatDateTime, formatMoney, humanize } from "../lib/format";
import { canAdvanceOrder, canCancelOrder, getNextStatus } from "../lib/orderFlow";
import type { Order, OrderStatus } from "../types";

const progress: OrderStatus[] = ["PLACED", "ACCEPTED", "PACKING", "OUT_FOR_DELIVERY", "DELIVERED"];

export function OrderDetailsPage() {
  const { orderId } = useParams();
  const id = Number(orderId);
  const client = useQueryClient();
  const navigate = useNavigate();
  const order = useQuery({ queryKey: ["admin-order", id], queryFn: () => getAdminOrder(id), enabled: Number.isFinite(id) });
  const delivery = useQuery({ queryKey: ["delivery", id], queryFn: () => getDelivery(id), enabled: Number.isFinite(id) });
  const setOrder = (data: Order) => {
    client.setQueryData(["admin-order", id], data);
    void client.invalidateQueries({ queryKey: ["admin-orders"] });
    void client.invalidateQueries({ queryKey: ["dashboard"] });
    void client.invalidateQueries({ queryKey: ["delivery", id] });
  };
  const statusMutation = useMutation({ mutationFn: (next: OrderStatus) => updateOrderStatus(id, next), onSuccess: setOrder });
  const paidMutation = useMutation({ mutationFn: () => markCodPaid(id), onSuccess: setOrder });
  const refundMutation = useMutation({ mutationFn: () => markRefunded(id), onSuccess: setOrder });

  if (!Number.isFinite(id)) return <ErrorState message="Invalid order number." />;
  if (order.isPending) return <LoadingState label="Loading order details…" />;
  if (order.isError) return <ErrorState message={order.error.message} retry={() => void order.refetch()} />;
  const current = order.data;
  const next = getNextStatus(current);
  const currentIndex = progress.indexOf(current.status);
  const actionError = statusMutation.error ?? paidMutation.error ?? refundMutation.error;
  const busy = statusMutation.isPending || paidMutation.isPending || refundMutation.isPending;

  return <section><button className="back-link" type="button" onClick={() => navigate("/orders")}><ArrowLeft /> Back to orders</button><div className="order-detail-heading"><div><span className="eyebrow">Placed {formatDateTime(current.createdAt)}</span><h2>Order #{current.id}</h2><p>{current.customerName} · {current.customerPhone}</p></div><span className={`status status--${current.status.toLowerCase()}`}>{humanize(current.status)}</span></div>{actionError && <div className="notice notice--error" role="alert">{actionError.message}</div>}<div className="order-detail-grid"><div className="detail-stack"><article className="panel"><div className="panel-heading"><div><span className="eyebrow">Fulfilment</span><h2>Order progress</h2></div></div>{current.status === "CANCELLED" ? <div className="notice notice--warning">This order was cancelled. Reserved stock has been restored.</div> : <ol className="progress-list">{progress.map((step, index) => <li className={index <= currentIndex ? "complete" : ""} key={step}><span>{index < currentIndex ? <CheckCircle2 /> : index + 1}</span><strong>{humanize(step)}</strong></li>)}</ol>}<div className="detail-actions">{canCancelOrder(current) && <button className="button button--danger-ghost" type="button" disabled={busy} onClick={() => { if (window.confirm(`Cancel order #${current.id}?`)) statusMutation.mutate("CANCELLED"); }}><RotateCcw /> Cancel order</button>}{next && <button className="button button--primary" type="button" disabled={busy || !canAdvanceOrder(current)} onClick={() => statusMutation.mutate(next)}><PackageCheck /> Move to {humanize(next)}</button>}</div>{next && !canAdvanceOrder(current) && <p className="form-help">This online order must be paid before it can be accepted.</p>}</article><article className="panel"><div className="panel-heading"><div><span className="eyebrow">Contents</span><h2>Order items</h2></div></div><div className="detail-items">{current.items.map((item) => <div key={item.productId}><span><strong>{item.name}</strong><small>{formatMoney(item.price)} × {item.quantity}</small></span><strong>{formatMoney(item.lineTotal)}</strong></div>)}</div></article><article className="panel"><div className="panel-heading"><div><span className="eyebrow">Destination</span><h2>Delivery information</h2></div></div><div className="customer-detail-grid"><p><UserRound /><span><small>Recipient</small><strong>{current.customerName}</strong></span></p><p><Phone /><span><small>Phone</small><strong>{current.customerPhone}</strong></span></p><p className="wide"><MapPin /><span><small>Address</small><strong>{current.deliveryAddress}</strong><a href={`https://www.google.com/maps?q=${current.deliveryLatitude},${current.deliveryLongitude}`} target="_blank" rel="noreferrer">Open coordinates <ExternalLink /></a></span></p><p><Truck /><span><small>Delivery state</small><strong>{delivery.data ? humanize(delivery.data.status) : delivery.isError ? "Unavailable" : "Loading…"}</strong></span></p></div></article></div><aside className="panel payment-panel"><span className="eyebrow">Payment summary</span><h2>{formatMoney(current.total)}</h2><div className="summary-lines"><p><span>Subtotal</span><strong>{formatMoney(current.subtotal)}</strong></p><p><span>Delivery</span><strong>{formatMoney(current.deliveryFee)}</strong></p><hr /><p className="total"><span>Final total</span><strong>{formatMoney(current.total)}</strong></p></div><div className="payment-badge"><CircleIndianRupee /><span><small>{humanize(current.paymentMethod)}</small><strong>{humanize(current.paymentStatus)}</strong></span></div><button className="button button--secondary button--wide" type="button" onClick={() => window.print()}><Printer size={16} /> Print receipt / packing slip</button>{current.paymentMethod === "COD" && current.paymentStatus === "PENDING" && current.status !== "CANCELLED" && <button className="button button--primary button--wide" type="button" disabled={busy} onClick={() => paidMutation.mutate()}><CheckCircle2 /> Mark cash as paid</button>}{current.paymentStatus === "REFUND_PENDING" && <button className="button button--primary button--wide" type="button" disabled={busy} onClick={() => { if (window.confirm("Confirm the Razorpay refund has been completed?")) refundMutation.mutate(); }}><CircleIndianRupee /> Mark refund complete</button>}<Link className="button button--text button--wide" to="/orders">Return to order list</Link></aside></div></section>;
}
