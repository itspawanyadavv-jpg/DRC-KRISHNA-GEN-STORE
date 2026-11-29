import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  IndianRupee,
  PackageCheck,
  ShoppingBag,
  TrendingUp,
  Users,
  Warehouse,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getAnalytics, getDashboard, getInventorySummary } from "../api/store";
import { ErrorState, LoadingState } from "../components/Feedback";
import { formatMoney } from "../lib/format";

export function DashboardPage() {
  const dashboard = useQuery({ queryKey: ["dashboard"], queryFn: getDashboard });
  const invSummary = useQuery({ queryKey: ["inventory-summary"], queryFn: getInventorySummary });
  const analytics = useQuery({ queryKey: ["admin-analytics"], queryFn: getAnalytics });

  if (dashboard.isPending) return <LoadingState label="Loading store overview…" />;
  if (dashboard.isError) return <ErrorState message={dashboard.error.message} retry={() => void dashboard.refetch()} />;

  const metrics = [
    { label: "Today's sales", value: formatMoney(dashboard.data.todaySales), icon: IndianRupee, tone: "leaf" },
    { label: "Today's orders", value: String(dashboard.data.todayOrders), icon: ShoppingBag, tone: "blue" },
    { label: "Pending orders", value: String(dashboard.data.pendingOrders), icon: PackageCheck, tone: "turmeric" },
    { label: "Active products", value: String(dashboard.data.totalProducts), icon: Boxes, tone: "blue" },
    { label: "Low stock items", value: String(dashboard.data.lowStockProducts), icon: AlertTriangle, tone: "turmeric" },
    { label: "Out of stock", value: String(dashboard.data.outOfStockProducts), icon: Warehouse, tone: "chilli" },
  ];

  const maxDailyRev = Math.max(
    1,
    ...(analytics.data?.dailySales.map((d) => Number(d.revenue) || 0) ?? [1]),
  );

  return (
    <div className="stack">
      <div className="metrics-grid">
        {metrics.map(({ label, value, icon: Icon, tone }) => (
          <article className={`metric-card metric-card--${tone}`} key={label}>
            <span className="metric-icon"><Icon /></span>
            <div>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          </article>
        ))}
      </div>

      {analytics.data && (
        <div className="drc-analytics-grid">
          <section className="panel">
            <div className="section-heading compact">
              <div>
                <h2><TrendingUp size={18} style={{ verticalAlign: "middle", marginRight: 6 }} /> 7-Day Revenue Trend</h2>
                <p>
                  Total Revenue: <strong>{formatMoney(analytics.data.totalRevenue)}</strong> · Avg Order Value:{" "}
                  <strong>{formatMoney(analytics.data.averageOrderValue)}</strong> · Customers:{" "}
                  <strong><Users size={13} style={{ verticalAlign: "middle" }} /> {analytics.data.totalCustomers}</strong>
                </p>
              </div>
            </div>
            <div className="drc-bar-chart">
              {analytics.data.dailySales.map((d) => {
                const pct = Math.max(6, Math.round((Number(d.revenue) / maxDailyRev) * 100));
                return (
                  <div className="drc-bar-col" key={d.date} title={`${d.date}: ${formatMoney(d.revenue)} (${d.orders} orders)`}>
                    <span className="drc-bar-val">{d.orders > 0 ? formatMoney(d.revenue) : "₹0"}</span>
                    <div className="drc-bar-track">
                      <div className="drc-bar-fill" style={{ height: `${pct}%` }} />
                    </div>
                    <span className="drc-bar-lbl">{d.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel">
            <h2>Top Selling Products</h2>
            {!analytics.data.topProducts.length ? (
              <p style={{ color: "var(--muted)" }}>No completed sales yet.</p>
            ) : (
              <div className="drc-top-list">
                {analytics.data.topProducts.slice(0, 5).map((tp, idx) => (
                  <div className="drc-top-row" key={tp.productId}>
                    <span className="drc-top-rank">#{idx + 1}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong>{tp.name}</strong>
                      <small>{tp.unitsSold} units sold</small>
                    </div>
                    <strong>{formatMoney(tp.revenue)}</strong>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {invSummary.data && (invSummary.data.lowStock > 0 || invSummary.data.outOfStock > 0) && (
        <section className="panel" style={{ borderLeft: "4px solid #d97706", background: "#fffbeb" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h2 style={{ color: "#92400e", marginBottom: "0.25rem" }}>Smart Inventory Alert</h2>
              <p style={{ color: "#b45309", margin: 0 }}>
                <strong>{invSummary.data.outOfStock}</strong> out-of-stock and{" "}
                <strong>{invSummary.data.lowStock}</strong> low-stock items. Total stock value:{" "}
                <strong>{formatMoney(invSummary.data.totalStockValue)}</strong>.
              </p>
            </div>
            <Link className="button button--primary" to="/inventory">
              Review Smart Inventory <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      )}

      <section className="panel">
        <h2>Quick Actions</h2>
        <div className="action-links">
          <Link to="/orders"><span><strong>Manage Orders</strong><small>Accept, pack, and dispatch orders</small></span><ArrowRight /></Link>
          <Link to="/products"><span><strong>Products &amp; Pricing</strong><small>Edit MRP, discounts, and images</small></span><ArrowRight /></Link>
          <Link to="/coupons"><span><strong>Coupons &amp; Offers</strong><small>Launch promo codes for shoppers</small></span><ArrowRight /></Link>
          <Link to="/customers"><span><strong>Customer Directory</strong><small>View repeat buyers and lifetime spend</small></span><ArrowRight /></Link>
        </div>
      </section>
    </div>
  );
}
