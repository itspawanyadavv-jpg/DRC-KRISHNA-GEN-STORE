import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Package } from "lucide-react";
import { Link } from "react-router-dom";
import { getOrders } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { formatDateTime, formatMoney, humanizeStatus } from "../lib/format";

export function OrdersPage() {
  const orders = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  if (orders.isPending) return <div className="container page-section"><LoadingState label="Loading your orders…" /></div>;
  if (orders.isError) return <div className="container page-section"><ErrorState message={orders.error.message} retry={() => void orders.refetch()} /></div>;
  return (
    <section className="container page-section"><div className="page-heading"><div><h1>Your orders</h1><p>Follow delivery progress and review payment status.</p></div></div>
      {!orders.data.length ? <><EmptyState title="No orders yet" message="Your placed orders will appear here." /><div className="center-actions"><Link className="button button--primary" to="/">Start shopping</Link></div></> : <div className="orders-list">{orders.data.map((order) => (
        <Link className="order-card" to={`/orders/${order.id}`} key={order.id}><span className="order-icon"><Package /></span><div className="order-main"><div><h2>Order #{order.id}</h2><span className={`status status--${order.status.toLowerCase()}`}>{humanizeStatus(order.status)}</span></div><p>{formatDateTime(order.createdAt)} · {order.items.length} item{order.items.length === 1 ? "" : "s"}</p><small>{humanizeStatus(order.paymentMethod)} · {humanizeStatus(order.paymentStatus)}</small></div><strong>{formatMoney(order.total)}</strong><ChevronRight /></Link>
      ))}</div>}
    </section>
  );
}
