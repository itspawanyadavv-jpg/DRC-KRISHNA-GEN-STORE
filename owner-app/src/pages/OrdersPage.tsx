import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarClock, IndianRupee as CircleIndianRupee, PackageCheck, RefreshCw, UserRound } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getOrders, getRefundPendingOrders, updateOrderStatus } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { formatDateTime, formatMoney, humanize } from "../lib/format";
import { canAdvanceOrder, canCancelOrder, getNextStatus } from "../lib/orderFlow";
import type { Order, OrderStatus } from "../types";

const statuses: OrderStatus[] = ["PLACED", "ACCEPTED", "PACKING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export function OrdersPage() {
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get("view") === "refunds" ? "refunds" : "orders";
  const rawStatus = searchParams.get("status");
  const status = statuses.includes(rawStatus as OrderStatus) ? rawStatus as OrderStatus : undefined;
  const orders = useQuery({
    queryKey: ["admin-orders", view, status],
    queryFn: () => view === "refunds" ? getRefundPendingOrders() : getOrders(status),
    refetchInterval: 8000,
  });
  const update = useMutation({
    mutationFn: ({ id, next }: { id: number; next: OrderStatus }) => updateOrderStatus(id, next),
    onSuccess: async () => {
      await Promise.all([client.invalidateQueries({ queryKey: ["admin-orders"] }), client.invalidateQueries({ queryKey: ["dashboard"] })]);
    },
  });

  const select = (nextView: "orders" | "refunds", nextStatus?: OrderStatus) => {
    const parameters = new URLSearchParams();
    if (nextView === "refunds") parameters.set("view", "refunds");
    if (nextStatus) parameters.set("status", nextStatus);
    setSearchParams(parameters);
  };
  const advance = (order: Order) => {
    const next = getNextStatus(order);
    if (next) update.mutate({ id: order.id, next });
  };

  return <section><div className="page-toolbar"><div><span className="eyebrow">Fulfilment queue</span><h2>Customer orders</h2><p>Move orders through the backend-enforced workflow one step at a time.</p></div><button className="button button--secondary" type="button" onClick={() => void orders.refetch()} disabled={orders.isFetching}><RefreshCw /> Refresh</button></div><div className="order-filter-row"><button className={view === "orders" && !status ? "active" : ""} onClick={() => select("orders")}>All</button>{statuses.map((item) => <button className={view === "orders" && status === item ? "active" : ""} key={item} onClick={() => select("orders", item)}>{humanize(item)}</button>)}<button className={view === "refunds" ? "active refund-filter" : "refund-filter"} onClick={() => select("refunds")}><CircleIndianRupee /> Refund pending</button></div>{update.error && <div className="notice notice--error" role="alert">{update.error.message}</div>}{orders.isPending ? <LoadingState label="Loading orders…" /> : orders.isError ? <ErrorState message={orders.error.message} retry={() => void orders.refetch()} /> : !orders.data.length ? <EmptyState title={view === "refunds" ? "No refunds waiting" : "No orders found"} message={view === "refunds" ? "Paid cancellations that need a refund will appear here." : "No orders match this filter."} /> : <div className="order-admin-list">{orders.data.map((order) => { const next = getNextStatus(order); return <article className="order-admin-card" key={order.id}><header><div><span className="order-number">Order #{order.id}</span><span className={`status status--${order.status.toLowerCase()}`}>{humanize(order.status)}</span></div><strong>{formatMoney(order.total)}</strong></header><div className="order-card-grid"><p><UserRound /><span><small>Customer</small><strong>{order.customerName}</strong><span>{order.customerPhone}</span></span></p><p><CalendarClock /><span><small>Placed</small><strong>{formatDateTime(order.createdAt)}</strong><span>{order.items.length} line items</span></span></p><p><CircleIndianRupee /><span><small>Payment</small><strong>{humanize(order.paymentMethod)}</strong><span>{humanize(order.paymentStatus)}</span></span></p></div><footer><Link className="button button--secondary button--small" to={`/orders/${order.id}`}>View details</Link><div>{canCancelOrder(order) && <button className="button button--danger-ghost button--small" type="button" disabled={update.isPending} onClick={() => { if (window.confirm(`Cancel order #${order.id}? Stock will be restored.`)) update.mutate({ id: order.id, next: "CANCELLED" }); }}>Cancel</button>}{next && <button className="button button--primary button--small" type="button" disabled={update.isPending || !canAdvanceOrder(order)} title={!canAdvanceOrder(order) ? "Online payment must be received first" : undefined} onClick={() => advance(order)}><PackageCheck /> {humanize(next)} <ArrowRight /></button>}</div></footer>{next && !canAdvanceOrder(order) && <p className="card-warning">Waiting for online payment before this order can be accepted.</p>}</article>; })}</div>}</section>;
}
