import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Package, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getOrders, reorderOrder } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { formatDateTime, formatMoney, humanizeStatus } from "../lib/format";

export function OrdersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [reorderError, setReorderError] = useState<string>();
  const orders = useQuery({ queryKey: ["orders"], queryFn: getOrders });

  const reorderMutation = useMutation({
    mutationFn: (orderId: number) => reorderOrder(orderId),
    onSuccess: (cart) => {
      queryClient.setQueryData(["cart"], cart);
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      navigate("/cart");
    },
    onError: (err) => {
      setReorderError(err instanceof Error ? err.message : "Could not reorder items.");
    },
  });

  if (orders.isPending) {
    return (
      <div className="container page-section">
        <LoadingState label="Loading your orders…" />
      </div>
    );
  }
  if (orders.isError) {
    return (
      <div className="container page-section">
        <ErrorState message={orders.error.message} retry={() => void orders.refetch()} />
      </div>
    );
  }

  return (
    <section className="container page-section">
      <div className="page-heading">
        <div>
          <h1>Your orders</h1>
          <p>Track delivery progress, review bills, or reorder in one click.</p>
        </div>
      </div>

      {reorderError && <div className="notice notice--error" role="alert">{reorderError}</div>}

      {!orders.data.length ? (
        <>
          <EmptyState title="No orders yet" message="Your placed orders will appear here." />
          <div className="center-actions">
            <Link className="button button--primary" to="/">Start shopping</Link>
          </div>
        </>
      ) : (
        <div className="orders-list">
          {orders.data.map((order) => (
            <div className="order-card drc-order-card" key={order.id}>
              <Link to={`/orders/${order.id}`} className="drc-order-link">
                <span className="order-icon"><Package /></span>
                <div className="order-main">
                  <div>
                    <h2>Order #{order.id}</h2>
                    <span className={`status status--${order.status.toLowerCase()}`}>
                      {humanizeStatus(order.status)}
                    </span>
                  </div>
                  <p>
                    {formatDateTime(order.createdAt)} · {order.items.length} item
                    {order.items.length === 1 ? "" : "s"}
                  </p>
                  <small>
                    {humanizeStatus(order.paymentMethod)} · {humanizeStatus(order.paymentStatus)}
                  </small>
                </div>
                <strong>{formatMoney(order.total)}</strong>
                <ChevronRight />
              </Link>
              <button
                type="button"
                className="button button--small button--secondary drc-reorder-btn"
                disabled={reorderMutation.isPending && reorderMutation.variables === order.id}
                onClick={() => {
                  setReorderError(undefined);
                  reorderMutation.mutate(order.id);
                }}
              >
                <RotateCcw size={14} />
                {reorderMutation.isPending && reorderMutation.variables === order.id ? "Adding…" : "Reorder"}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
