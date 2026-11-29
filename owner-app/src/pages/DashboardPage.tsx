import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, Boxes, IndianRupee as CircleIndianRupee, ClipboardList, PackageCheck, PackageX, RefreshCw, Sparkles, Warehouse } from "lucide-react";
import { Link } from "react-router-dom";
import { getDashboard, getInventorySummary, getLowStockProducts } from "../api/store";
import { ErrorState, LoadingState } from "../components/Feedback";
import { formatMoney } from "../lib/format";

export function DashboardPage() {
  const dashboard = useQuery({ queryKey: ["dashboard"], queryFn: getDashboard });
  const lowStock = useQuery({ queryKey: ["inventory-low-stock"], queryFn: getLowStockProducts });
  const inventorySummary = useQuery({ queryKey: ["inventory-summary"], queryFn: getInventorySummary });

  if (dashboard.isPending) return <LoadingState label="Loading store performance…" />;
  if (dashboard.isError) return <ErrorState message={dashboard.error.message} retry={() => void dashboard.refetch()} />;

  const data = dashboard.data;
  const cards = [
    { label: "Today's sales", value: formatMoney(data.todaySales), icon: CircleIndianRupee, tone: "green" },
    { label: "Orders today", value: data.todayOrders, icon: ClipboardList, tone: "blue" },
    { label: "Pending orders", value: data.pendingOrders, icon: PackageCheck, tone: "amber" },
    { label: "Active products", value: data.totalProducts, icon: Boxes, tone: "violet" },
    { label: "Low stock", value: inventorySummary.data ? inventorySummary.data.lowStock : data.lowStockProducts, icon: AlertTriangle, tone: "orange" },
    { label: "Out of stock", value: inventorySummary.data ? inventorySummary.data.outOfStock : data.outOfStockProducts, icon: PackageX, tone: "red" },
  ];

  const firstUrgent = lowStock.data?.[0];

  return (
    <section>
      <div className="page-toolbar">
        <div>
          <span className="eyebrow">Live operations</span>
          <h2>Today at a glance</h2>
          <p>Sales include orders whose payment is marked paid.</p>
        </div>
        <button
          className="button button--secondary"
          type="button"
          disabled={dashboard.isFetching}
          onClick={() => {
            void dashboard.refetch();
            void lowStock.refetch();
            void inventorySummary.refetch();
          }}
        >
          <RefreshCw /> Refresh
        </button>
      </div>

      {firstUrgent && (
        <div className="smart-insight-banner">
          <div>
            <h3>
              <Sparkles size={20} color="var(--turmeric)" /> Smart Inventory Alert
            </h3>
            <p>
              ⚠️ <strong>{firstUrgent.name}</strong> (Stock: {firstUrgent.currentStock} {firstUrgent.unit || "units"})
              {firstUrgent.estimatedDaysUntilStockout > 0
                ? ` may run out in approximately ${firstUrgent.estimatedDaysUntilStockout} days.`
                : " is depleted or critically low."}
              {" "}Recommended reorder: <strong>{firstUrgent.suggestedReorderQuantity} {firstUrgent.unit || "units"}</strong>.
            </p>
          </div>
          <Link className="button button--secondary" to="/inventory">
            Open Inventory Dashboard
          </Link>
        </div>
      )}

      <div className="metric-grid">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <article className={`metric-card metric-card--${tone}`} key={label}>
            <span><Icon /></span>
            <div>
              <strong>{value}</strong>
              <p>{label}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">Priorities</span>
              <h2>Store actions</h2>
            </div>
          </div>
          <div className="action-list">
            <Link to="/orders?status=PLACED">
              <span>
                <PackageCheck />
                <span>
                  <strong>Review pending orders</strong>
                  <small>{data.pendingOrders} waiting for action</small>
                </span>
              </span>
              <ArrowRight />
            </Link>
            <Link to="/inventory">
              <span>
                <Warehouse />
                <span>
                  <strong>Smart Inventory Dashboard</strong>
                  <small>
                    {inventorySummary.data
                      ? `${inventorySummary.data.lowStock} low stock, ${inventorySummary.data.outOfStock} out of stock`
                      : "Manage reorder levels and stock movements"}
                  </small>
                </span>
              </span>
              <ArrowRight />
            </Link>
            <Link to="/products">
              <span>
                <AlertTriangle />
                <span>
                  <strong>Product catalog</strong>
                  <small>Add or edit products and pricing</small>
                </span>
              </span>
              <ArrowRight />
            </Link>
            <Link to="/orders?view=refunds">
              <span>
                <CircleIndianRupee />
                <span>
                  <strong>Check refunds</strong>
                  <small>Resolve cancelled paid-online orders</small>
                </span>
              </span>
              <ArrowRight />
            </Link>
          </div>
        </article>

        <article className="panel operational-panel">
          <span className="operational-dot" />
          <span className="eyebrow">System status</span>
          <h2>Store is operational</h2>
          <p>Inventory tracking and recommendation engine are active.</p>
          <Link className="button button--primary" to="/inventory">
            Manage inventory
          </Link>
        </article>
      </div>
    </section>
  );
}

