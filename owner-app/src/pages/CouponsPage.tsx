import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Tag, Trash2 } from "lucide-react";
import { useState } from "react";
import { createCoupon, deleteCoupon, getCoupons, updateCoupon } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { Modal } from "../components/Modal";
import { formatMoney } from "../lib/format";
import type { Coupon, CouponInput } from "../types";

export function CouponsPage() {
  const queryClient = useQueryClient();
  const coupons = useQuery({ queryKey: ["admin-coupons"], queryFn: getCoupons });
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FLAT">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderAmount, setMinOrderAmount] = useState("199");
  const [maxDiscountAmount, setMaxDiscountAmount] = useState("100");
  const [usageLimit, setUsageLimit] = useState("");
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string>();

  const saveMutation = useMutation({
    mutationFn: (payload: CouponInput) =>
      editing ? updateCoupon(editing.id, payload) : createCoupon(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
      setModalOpen(false);
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : "Could not save coupon."),
  });

  const toggleMutation = useMutation({
    mutationFn: (c: Coupon) =>
      updateCoupon(c.id, {
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minOrderAmount: c.minOrderAmount,
        maxDiscountAmount: c.maxDiscountAmount,
        active: !c.active,
        usageLimit: c.usageLimit,
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["admin-coupons"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCoupon(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["admin-coupons"] }),
  });

  const openNew = () => {
    setEditing(null);
    setCode("");
    setDescription("");
    setDiscountType("PERCENTAGE");
    setDiscountValue("10");
    setMinOrderAmount("199");
    setMaxDiscountAmount("100");
    setUsageLimit("");
    setActive(true);
    setFormError(undefined);
    setModalOpen(true);
  };

  const openEdit = (c: Coupon) => {
    setEditing(c);
    setCode(c.code);
    setDescription(c.description ?? "");
    setDiscountType(c.discountType);
    setDiscountValue(String(c.discountValue));
    setMinOrderAmount(String(c.minOrderAmount ?? 0));
    setMaxDiscountAmount(c.maxDiscountAmount ? String(c.maxDiscountAmount) : "");
    setUsageLimit(c.usageLimit ? String(c.usageLimit) : "");
    setActive(c.active);
    setFormError(undefined);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(undefined);
    const val = Number(discountValue);
    if (!code.trim() || !Number.isFinite(val) || val <= 0) {
      setFormError("Enter a valid coupon code and positive discount value.");
      return;
    }
    saveMutation.mutate({
      code: code.trim().toUpperCase(),
      description: description.trim() || undefined,
      discountType,
      discountValue: val,
      minOrderAmount: Number(minOrderAmount) || 0,
      maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
      active,
      usageLimit: usageLimit ? Number(usageLimit) : null,
    });
  };

  if (coupons.isPending) return <LoadingState label="Loading coupons…" />;
  if (coupons.isError) return <ErrorState message={coupons.error.message} retry={() => void coupons.refetch()} />;

  return (
    <div className="stack">
      <div className="section-heading">
        <div>
          <h2>Promo Coupons &amp; Offers</h2>
          <p>Create discount codes synced instantly to Customer Web &amp; Mobile checkout.</p>
        </div>
        <button type="button" className="button button--primary" onClick={openNew}>
          <Plus /> New Coupon
        </button>
      </div>

      {!coupons.data.length ? (
        <EmptyState title="No coupons yet" message="Create your first promo code like FRESH10 or WELCOME50." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Min Order</th>
                <th>Usage</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.data.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong style={{ letterSpacing: "0.04em", color: "var(--blue)" }}>
                      <Tag size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                      {c.code}
                    </strong>
                    {c.description && <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>{c.description}</div>}
                  </td>
                  <td>
                    {c.discountType === "PERCENTAGE"
                      ? `${c.discountValue}%${c.maxDiscountAmount ? ` (max ${formatMoney(c.maxDiscountAmount)})` : ""}`
                      : formatMoney(c.discountValue)}
                  </td>
                  <td>{formatMoney(c.minOrderAmount)}</td>
                  <td>
                    {c.usedCount}
                    {c.usageLimit ? ` / ${c.usageLimit}` : " uses"}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`status ${c.active ? "status--delivered" : "status--cancelled"}`}
                      style={{ border: "none" }}
                      onClick={() => toggleMutation.mutate(c)}
                    >
                      {c.active ? "Active" : "Paused"}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button type="button" className="button button--small button--secondary" onClick={() => openEdit(c)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="button button--small button--danger-ghost"
                        onClick={() => {
                          if (window.confirm(`Delete coupon ${c.code}?`)) deleteMutation.mutate(c.id);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
      <Modal title={editing ? `Edit ${editing.code}` : "Create Coupon"} onClose={() => setModalOpen(false)}>
        <form className="stack" onSubmit={handleSubmit}>
          {formError && <div className="notice notice--error">{formError}</div>}
          <label className="field">
            <span>Coupon Code</span>
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="FRESH10" required />
          </label>
          <label className="field">
            <span>Description</span>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="10% off on orders above ₹199" />
          </label>
          <div className="form-row">
            <label className="field">
              <span>Discount Type</span>
              <select value={discountType} onChange={(e) => setDiscountType(e.target.value as "PERCENTAGE" | "FLAT")}>
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FLAT">Flat Amount (₹)</option>
              </select>
            </label>
            <label className="field">
              <span>Discount Value</span>
              <input type="number" step="0.01" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} required />
            </label>
          </div>
          <div className="form-row">
            <label className="field">
              <span>Minimum Order (₹)</span>
              <input type="number" step="1" value={minOrderAmount} onChange={(e) => setMinOrderAmount(e.target.value)} />
            </label>
            <label className="field">
              <span>Max Discount Cap (₹, optional)</span>
              <input type="number" step="1" value={maxDiscountAmount} onChange={(e) => setMaxDiscountAmount(e.target.value)} />
            </label>
          </div>
          <div className="form-row">
            <label className="field">
              <span>Usage Limit (optional)</span>
              <input type="number" step="1" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Unlimited" />
            </label>
            <label className="field" style={{ justifyContent: "center" }}>
              <span>Status</span>
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
                Active for customers
              </label>
            </label>
          </div>
          <div className="modal-actions">
            <button type="button" className="button button--secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="button button--primary" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Saving…" : "Save Coupon"}
            </button>
          </div>
        </form>
      </Modal>
      )}
    </div>
  );
}
