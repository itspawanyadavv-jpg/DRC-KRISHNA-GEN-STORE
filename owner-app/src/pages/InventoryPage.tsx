import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  History,
  PackageCheck,
  PackageMinus,
  PackagePlus,
  PackageX,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  adjustStock,
  getCategories,
  getInventoryAnalytics,
  getInventoryMovements,
  getInventoryProducts,
  getInventorySummary,
  getLowStockProducts,
  updateInventorySettings,
} from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { formatMoney } from "../lib/format";
import type {
  ProductInventory,
  StockAdjustmentInput,
  StockMovementType,
  StockStatus,
} from "../types";

export function InventoryPage() {
  const queryClient = useQueryClient();

  // Search, filter & sorting state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [statusFilter, setStatusFilter] = useState<StockStatus | undefined>();
  const [sortBy, setSortBy] = useState<string>("name");
  const [page, setPage] = useState(0);

  // Active view tab: "inventory" | "analytics"
  const [activeTab, setActiveTab] = useState<"inventory" | "analytics">("inventory");

  // Modal states
  const [adjustTarget, setAdjustTarget] = useState<ProductInventory | null>(null);
  const [historyTarget, setHistoryTarget] = useState<ProductInventory | null>(null);
  const [settingsTarget, setSettingsTarget] = useState<ProductInventory | null>(null);

  // Stock Adjustment form state
  const [adjType, setAdjType] = useState<StockMovementType>("STOCK_IN");
  const [adjQuantity, setAdjQuantity] = useState(1);
  const [adjReason, setAdjReason] = useState("");
  const [formError, setFormError] = useState("");

  // Settings form state
  const [editReorderLevel, setEditReorderLevel] = useState(10);
  const [editMaxStock, setEditMaxStock] = useState(100);
  const [editUnit, setEditUnit] = useState("units");
  const [editSupplier, setEditSupplier] = useState("");

  // Queries
  const summaryQuery = useQuery({
    queryKey: ["inventory-summary"],
    queryFn: getInventorySummary,
  });

  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  const inventoryQuery = useQuery({
    queryKey: ["inventory-products", searchTerm, selectedCategory, statusFilter, sortBy, page],
    queryFn: () =>
      getInventoryProducts({
        q: searchTerm,
        categoryId: selectedCategory,
        status: statusFilter,
        sortBy,
        page,
        size: 15,
      }),
  });

  const lowStockQuery = useQuery({
    queryKey: ["inventory-low-stock"],
    queryFn: getLowStockProducts,
  });

  const analyticsQuery = useQuery({
    queryKey: ["inventory-analytics"],
    queryFn: getInventoryAnalytics,
    enabled: activeTab === "analytics",
  });

  const historyQuery = useQuery({
    queryKey: ["inventory-movements", historyTarget?.productId],
    queryFn: () =>
      historyTarget ? getInventoryMovements(historyTarget.productId) : Promise.resolve(null),
    enabled: Boolean(historyTarget),
  });

  // Mutations
  const adjustMutation = useMutation({
    mutationFn: ({ productId, data }: { productId: number; data: StockAdjustmentInput }) =>
      adjustStock(productId, data),
    onSuccess: () => {
      setAdjustTarget(null);
      setAdjReason("");
      setFormError("");
      void queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["inventory-products"] });
      void queryClient.invalidateQueries({ queryKey: ["inventory-low-stock"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => {
      setFormError(err.message || "Failed to adjust stock");
    },
  });

  const settingsMutation = useMutation({
    mutationFn: ({
      productId,
      data,
    }: {
      productId: number;
      data: { reorderLevel?: number; maxStockLevel?: number; unit?: string; supplierName?: string };
    }) => updateInventorySettings(productId, data),
    onSuccess: () => {
      setSettingsTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["inventory-products"] });
      void queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
    },
  });

  const handleOpenAdjust = (prod: ProductInventory, defaultType: StockMovementType = "STOCK_IN") => {
    setAdjustTarget(prod);
    setAdjType(defaultType);
    setAdjQuantity(defaultType === "STOCK_IN" && prod.suggestedReorderQuantity > 0 ? prod.suggestedReorderQuantity : 1);
    setAdjReason(defaultType === "STOCK_IN" ? "Restock from supplier" : "Inventory adjustment");
    setFormError("");
  };

  const handleOpenSettings = (prod: ProductInventory) => {
    setSettingsTarget(prod);
    setEditReorderLevel(prod.reorderLevel);
    setEditMaxStock(prod.maxStockLevel);
    setEditUnit(prod.unit || "units");
    setEditSupplier(prod.supplierName || "");
  };

  const summary = summaryQuery.data;

  // Render status badge helper
  const renderStatusBadge = (status: StockStatus) => {
    switch (status) {
      case "HEALTHY":
        return <span className="stock stock--healthy">Healthy</span>;
      case "LOW_STOCK":
        return <span className="stock stock--low_stock">Low Stock</span>;
      case "OUT_OF_STOCK":
        return <span className="stock stock--out_of_stock">Out of Stock</span>;
      case "OVERSTOCKED":
        return <span className="stock stock--overstocked">Overstocked</span>;
    }
  };

  return (
    <section>
      {/* Page Toolbar */}
      <div className="page-toolbar">
        <div>
          <span className="eyebrow">Inventory Control</span>
          <h2>Smart Inventory Management</h2>
          <p>Track stock levels, movements, low-stock warnings and deterministic reorder estimates.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            className={`button ${activeTab === "inventory" ? "button--primary" : "button--secondary"}`}
            type="button"
            onClick={() => setActiveTab("inventory")}
          >
            <Boxes size={18} /> Inventory Stock
          </button>
          <button
            className={`button ${activeTab === "analytics" ? "button--primary" : "button--secondary"}`}
            type="button"
            onClick={() => setActiveTab("analytics")}
          >
            <TrendingUp size={18} /> Velocity & Analytics
          </button>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              void summaryQuery.refetch();
              void inventoryQuery.refetch();
              void lowStockQuery.refetch();
              if (activeTab === "analytics") void analyticsQuery.refetch();
            }}
          >
            <RefreshCw size={18} /> Refresh
          </button>
        </div>
      </div>

      {/* Summary metric cards */}
      {summary && (
        <div className="metric-grid" style={{ gridTemplateColumns: "repeat(5, 1fr)" }}>
          <article className="metric-card metric-card--blue">
            <span><Boxes /></span>
            <div>
              <strong>{summary.totalProducts}</strong>
              <p>Total Products</p>
            </div>
          </article>
          <article className="metric-card metric-card--green">
            <span><CheckCircle2 /></span>
            <div>
              <strong>{summary.healthyStock}</strong>
              <p>Healthy Stock</p>
            </div>
          </article>
          <article className="metric-card metric-card--orange">
            <span><AlertTriangle /></span>
            <div>
              <strong>{summary.lowStock}</strong>
              <p>Low Stock</p>
            </div>
          </article>
          <article className="metric-card metric-card--red">
            <span><PackageX /></span>
            <div>
              <strong>{summary.outOfStock}</strong>
              <p>Out of Stock</p>
            </div>
          </article>
          <article className="metric-card metric-card--violet">
            <span><PackageCheck /></span>
            <div>
              <strong>{summary.overstocked}</strong>
              <p>Overstocked</p>
            </div>
          </article>
        </div>
      )}

      {/* Smart Inventory Insights Banner */}
      {lowStockQuery.data && lowStockQuery.data.length > 0 && (
        <div className="smart-insight-banner">
          <div>
            <h3>
              <Sparkles size={20} color="var(--turmeric)" /> Smart Inventory Insights
            </h3>
            <p>
              {lowStockQuery.data.length} product(s) have reached or dipped below their reorder threshold.
              {lowStockQuery.data[0] && (
                <>
                  {" "}
                  <strong>{lowStockQuery.data[0].name}</strong> (Stock: {lowStockQuery.data[0].currentStock} {lowStockQuery.data[0].unit}) has{" "}
                  {lowStockQuery.data[0].estimatedDaysUntilStockout > 0
                    ? `~${lowStockQuery.data[0].estimatedDaysUntilStockout} days until stockout`
                    : "depleted stock"}
                  . Recommended reorder: <strong>{lowStockQuery.data[0].suggestedReorderQuantity} {lowStockQuery.data[0].unit}</strong>.
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            className="button button--secondary"
            style={{ flexShrink: 0 }}
            onClick={() => {
              setStatusFilter("LOW_STOCK");
              setPage(0);
            }}
          >
            View Low Stock ({lowStockQuery.data.length})
          </button>
        </div>
      )}

      {activeTab === "inventory" ? (
        <>
          {/* Search, Filter & Sort Toolbar */}
          <div className="filter-bar" style={{ alignItems: "center" }}>
            <div className="search-box">
              <Search />
              <input
                type="search"
                placeholder="Search products by name or category..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(0);
                }}
              />
            </div>

            <div className="select-filter">
              <select
                value={selectedCategory ?? ""}
                onChange={(e) => {
                  setSelectedCategory(e.target.value ? Number(e.target.value) : undefined);
                  setPage(0);
                }}
              >
                <option value="">All categories</option>
                {categoriesQuery.data?.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="select-filter">
              <select
                value={statusFilter ?? ""}
                onChange={(e) => {
                  setStatusFilter((e.target.value as StockStatus) || undefined);
                  setPage(0);
                }}
              >
                <option value="">All stock statuses</option>
                <option value="HEALTHY">Healthy</option>
                <option value="LOW_STOCK">Low Stock</option>
                <option value="OUT_OF_STOCK">Out of Stock</option>
                <option value="OVERSTOCKED">Overstocked</option>
              </select>
            </div>

            <div className="select-filter">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(0);
                }}
              >
                <option value="name">Sort: Product Name</option>
                <option value="stock_asc">Sort: Stock (Lowest First)</option>
                <option value="stock_desc">Sort: Stock (Highest First)</option>
                <option value="sales_velocity">Sort: Sales Velocity</option>
              </select>
            </div>
          </div>

          {/* Inventory Table */}
          {inventoryQuery.isPending ? (
            <LoadingState label="Loading inventory products…" />
          ) : inventoryQuery.isError ? (
            <ErrorState message={inventoryQuery.error.message} retry={() => void inventoryQuery.refetch()} />
          ) : inventoryQuery.data.content.length === 0 ? (
            <EmptyState title="No products found" message="Try relaxing your search or filter criteria." />
          ) : (
            <div className="inventory-table-container">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Current Stock</th>
                    <th>Status</th>
                    <th>Reorder Level</th>
                    <th>Velocity</th>
                    <th>Est. Stockout</th>
                    <th>Suggested Reorder</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {inventoryQuery.data.content.map((item) => (
                    <tr key={item.productId}>
                      <td>
                        <strong>{item.name}</strong>
                        {item.supplierName && (
                          <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                            Supplier: {item.supplierName}
                          </div>
                        )}
                      </td>
                      <td>{item.categoryName || "—"}</td>
                      <td>{formatMoney(item.price)}</td>
                      <td>
                        <strong>{item.currentStock}</strong>{" "}
                        <small style={{ color: "var(--muted)" }}>{item.unit || "units"}</small>
                        {item.reservedQuantity > 0 && (
                          <div style={{ fontSize: "0.78rem", color: "var(--turmeric)" }}>
                            ({item.reservedQuantity} reserved)
                          </div>
                        )}
                      </td>
                      <td>{renderStatusBadge(item.stockStatus)}</td>
                      <td>{item.reorderLevel} {item.unit || "units"}</td>
                      <td>
                        {item.averageDailySales > 0 ? (
                          <span style={{ color: "var(--leaf)", fontWeight: 600 }}>
                            {item.averageDailySales}/day
                          </span>
                        ) : (
                          <span style={{ color: "var(--muted)" }}>0/day</span>
                        )}
                      </td>
                      <td>
                        {item.currentStock === 0 ? (
                          <span style={{ color: "var(--chilli)", fontWeight: 700 }}>Depleted</span>
                        ) : item.estimatedDaysUntilStockout > 0 ? (
                          <span style={{ color: item.estimatedDaysUntilStockout <= 3 ? "var(--chilli)" : "var(--ink)", fontWeight: 600 }}>
                            ~{item.estimatedDaysUntilStockout} days
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        {item.suggestedReorderQuantity > 0 ? (
                          <strong style={{ color: "var(--blue)" }}>
                            +{item.suggestedReorderQuantity} {item.unit || "units"}
                          </strong>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", gap: "6px" }}>
                          <button
                            type="button"
                            className="button button--primary button--small"
                            onClick={() => handleOpenAdjust(item, "STOCK_IN")}
                            title="Restock Product"
                          >
                            <PackagePlus size={16} /> Restock
                          </button>
                          <button
                            type="button"
                            className="button button--secondary button--small"
                            onClick={() => handleOpenAdjust(item, "ADJUSTMENT")}
                            title="Adjust Stock"
                          >
                            <PackageMinus size={16} /> Adjust
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => setHistoryTarget(item)}
                            title="View Stock Movement History"
                          >
                            <History size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => handleOpenSettings(item)}
                            title="Configure Thresholds & Supplier"
                          >
                            <Settings size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {inventoryQuery.data.totalPages > 1 && (
                <div className="pagination" style={{ padding: "16px" }}>
                  <button
                    type="button"
                    className="button button--secondary button--small"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </button>
                  <span>
                    Page {page + 1} of {inventoryQuery.data.totalPages}
                  </span>
                  <button
                    type="button"
                    className="button button--secondary button--small"
                    disabled={page >= inventoryQuery.data.totalPages - 1}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        /* Analytics Tab */
        <div>
          {analyticsQuery.isPending ? (
            <LoadingState label="Calculating sales velocity and inventory analytics…" />
          ) : analyticsQuery.isError ? (
            <ErrorState message={analyticsQuery.error.message} retry={() => void analyticsQuery.refetch()} />
          ) : analyticsQuery.data ? (
            <div style={{ display: "grid", gap: "20px" }}>
              <div className="metric-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
                <article className="metric-card metric-card--blue">
                  <span><TrendingUp /></span>
                  <div>
                    <strong>{analyticsQuery.data.dailySales}</strong>
                    <p>Units Sold Today</p>
                  </div>
                </article>
                <article className="metric-card metric-card--green">
                  <span><TrendingUp /></span>
                  <div>
                    <strong>{analyticsQuery.data.weeklySales}</strong>
                    <p>Units Sold (7 Days)</p>
                  </div>
                </article>
                <article className="metric-card metric-card--violet">
                  <span><TrendingUp /></span>
                  <div>
                    <strong>{analyticsQuery.data.monthlySales}</strong>
                    <p>Units Sold (30 Days)</p>
                  </div>
                </article>
                <article className="metric-card metric-card--amber">
                  <span><TrendingDown /></span>
                  <div>
                    <strong>{analyticsQuery.data.averageDailySales}</strong>
                    <p>Avg Units / Day</p>
                  </div>
                </article>
              </div>

              <div className="dashboard-grid">
                <article className="panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">High Velocity</span>
                      <h2>Fast-Moving Products (Top 5)</h2>
                    </div>
                  </div>
                  {analyticsQuery.data.fastMovingProducts.length === 0 ? (
                    <p style={{ color: "var(--muted)" }}>No sales data available yet.</p>
                  ) : (
                    <div style={{ display: "grid", gap: "10px" }}>
                      {analyticsQuery.data.fastMovingProducts.map((p) => (
                        <div
                          key={p.productId}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "10px 14px",
                            background: "var(--paper)",
                            borderRadius: "10px",
                          }}
                        >
                          <div>
                            <strong>{p.name}</strong>
                            <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                              Stock: {p.currentStock} {p.unit} · {renderStatusBadge(p.stockStatus)}
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <strong style={{ color: "var(--leaf)" }}>{p.averageDailySales} units/day</strong>
                            <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                              ~{p.estimatedDaysUntilStockout} days left
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>

                <article className="panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">Zero Movement</span>
                      <h2>Dead Stock / No Recent Sales</h2>
                    </div>
                  </div>
                  {analyticsQuery.data.deadStockProducts.length === 0 ? (
                    <p style={{ color: "var(--muted)" }}>All active products have recorded sales.</p>
                  ) : (
                    <div style={{ display: "grid", gap: "10px" }}>
                      {analyticsQuery.data.deadStockProducts.map((p) => (
                        <div
                          key={p.productId}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "10px 14px",
                            background: "var(--paper)",
                            borderRadius: "10px",
                          }}
                        >
                          <div>
                            <strong>{p.name}</strong>
                            <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                              Stock: {p.currentStock} {p.unit}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="button button--secondary button--small"
                            onClick={() => {
                              setActiveTab("inventory");
                              setSearchTerm(p.name);
                            }}
                          >
                            Inspect
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustTarget && (
        <div className="modal-backdrop" onClick={() => setAdjustTarget(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Adjust Inventory: {adjustTarget.name}</h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Close"
                onClick={() => setAdjustTarget(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              {formError && <div className="notice notice--error">{formError}</div>}
              <div style={{ marginBottom: "14px", fontSize: "0.95rem" }}>
                Current Stock: <strong>{adjustTarget.currentStock} {adjustTarget.unit || "units"}</strong>
                {adjustTarget.suggestedReorderQuantity > 0 && (
                  <span style={{ marginLeft: "10px", color: "var(--blue)" }}>
                    (Suggested Reorder: +{adjustTarget.suggestedReorderQuantity})
                  </span>
                )}
              </div>
              <form
                className="form-stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (adjQuantity <= 0) {
                    setFormError("Quantity must be greater than 0");
                    return;
                  }
                  adjustMutation.mutate({
                    productId: adjustTarget.productId,
                    data: {
                      movementType: adjType,
                      quantity: adjQuantity,
                      reason: adjReason.trim() || undefined,
                    },
                  });
                }}
              >
                <label>
                  Movement Type
                  <select
                    value={adjType}
                    onChange={(e) => setAdjType(e.target.value as StockMovementType)}
                  >
                    <option value="STOCK_IN">STOCK_IN (Restock / Received from supplier)</option>
                    <option value="STOCK_OUT">STOCK_OUT (Manual Stock Out)</option>
                    <option value="DAMAGED">DAMAGED (Write-off damaged / expired units)</option>
                    <option value="ADJUSTMENT">ADJUSTMENT (Cycle Count / Physical Audit)</option>
                  </select>
                </label>
                <label>
                  Quantity ({adjustTarget.unit || "units"})
                  <input
                    type="number"
                    min="1"
                    value={adjQuantity}
                    onChange={(e) => setAdjQuantity(Number(e.target.value))}
                    required
                  />
                </label>
                <label>
                  Reason / Notes
                  <input
                    type="text"
                    placeholder="e.g. Invoice #9821, Milk supplier delivery, Expired batch"
                    value={adjReason}
                    onChange={(e) => setAdjReason(e.target.value)}
                  />
                </label>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => setAdjustTarget(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="button button--primary"
                    disabled={adjustMutation.isPending}
                  >
                    {adjustMutation.isPending ? "Applying..." : "Confirm Stock Movement"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Movement History Modal */}
      {historyTarget && (
        <div className="modal-backdrop" onClick={() => setHistoryTarget(null)}>
          <div className="modal modal--wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Inventory Movement History: {historyTarget.name}</h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Close"
                onClick={() => setHistoryTarget(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              {historyQuery.isPending ? (
                <LoadingState label="Loading stock history…" />
              ) : historyQuery.isError ? (
                <ErrorState message={historyQuery.error.message} />
              ) : !historyQuery.data?.content.length ? (
                <EmptyState title="No movement records" message="No stock movements logged for this product." />
              ) : (
                <div className="movement-history-list">
                  {historyQuery.data.content.map((m) => (
                    <div key={m.id} className="movement-history-item">
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                          <span
                            className="movement-type-badge"
                            style={{
                              background:
                                m.movementType === "STOCK_IN" || m.movementType === "CANCELLED_ORDER" || m.movementType === "RETURN"
                                  ? "var(--leaf-soft)"
                                  : "var(--chilli-soft)",
                              color:
                                m.movementType === "STOCK_IN" || m.movementType === "CANCELLED_ORDER" || m.movementType === "RETURN"
                                  ? "var(--leaf)"
                                  : "var(--chilli)",
                            }}
                          >
                            {m.movementType}
                          </span>
                          <strong>
                            {m.movementType === "STOCK_IN" || m.movementType === "CANCELLED_ORDER" || m.movementType === "RETURN" ? "+" : "-"}
                            {m.quantity}
                          </strong>
                          <span style={{ color: "var(--muted)" }}>
                            ({m.previousStock} &rarr; {m.newStock})
                          </span>
                        </div>
                        {m.reason && <div style={{ fontSize: "0.85rem", color: "var(--ink)" }}>{m.reason}</div>}
                        {m.orderId && (
                          <div style={{ fontSize: "0.8rem", color: "var(--blue)" }}>
                            Related Order #{m.orderId}
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign: "right", fontSize: "0.8rem", color: "var(--muted)" }}>
                        <div>{new Date(m.createdAt).toLocaleDateString()} {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        {m.performedBy && <div>By: {m.performedBy}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {settingsTarget && (
        <div className="modal-backdrop" onClick={() => setSettingsTarget(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Inventory Thresholds: {settingsTarget.name}</h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Close"
                onClick={() => setSettingsTarget(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <form
                className="form-stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  settingsMutation.mutate({
                    productId: settingsTarget.productId,
                    data: {
                      reorderLevel: editReorderLevel,
                      maxStockLevel: editMaxStock,
                      unit: editUnit,
                      supplierName: editSupplier.trim() || undefined,
                    },
                  });
                }}
              >
                <div className="form-grid">
                  <label>
                    Reorder Threshold
                    <input
                      type="number"
                      min="0"
                      value={editReorderLevel}
                      onChange={(e) => setEditReorderLevel(Number(e.target.value))}
                      required
                    />
                    <small style={{ color: "var(--muted)" }}>Alert triggers when stock &le; this level</small>
                  </label>
                  <label>
                    Max Stock Level
                    <input
                      type="number"
                      min="1"
                      value={editMaxStock}
                      onChange={(e) => setEditMaxStock(Number(e.target.value))}
                      required
                    />
                    <small style={{ color: "var(--muted)" }}>Target capacity for reordering</small>
                  </label>
                </div>
                <div className="form-grid">
                  <label>
                    Unit of Measurement
                    <input
                      type="text"
                      placeholder="e.g. packets, kg, liters, bottles"
                      value={editUnit}
                      onChange={(e) => setEditUnit(e.target.value)}
                    />
                  </label>
                  <label>
                    Supplier Name
                    <input
                      type="text"
                      placeholder="e.g. Amul Dairy, ITC Foods"
                      value={editSupplier}
                      onChange={(e) => setEditSupplier(e.target.value)}
                    />
                  </label>
                </div>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => setSettingsTarget(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="button button--primary"
                    disabled={settingsMutation.isPending}
                  >
                    {settingsMutation.isPending ? "Saving..." : "Save Settings"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
