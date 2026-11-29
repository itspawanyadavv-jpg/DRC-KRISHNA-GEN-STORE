import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { addToCart, clearCart, getCart, getFrequentlyBoughtTogether, updateCartItem } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { resolveMediaUrl } from "../lib/api";
import { formatMoney } from "../lib/format";
import { useStoreInfo } from "../lib/useStoreInfo";

export function CartPage() {
  const queryClient = useQueryClient();
  const store = useStoreInfo();
  const cart = useQuery({ queryKey: ["cart"], queryFn: getCart });
  const update = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) => updateCartItem(itemId, quantity),
    onSuccess: (data) => queryClient.setQueryData(["cart"], data),
  });
  const clear = useMutation({
    mutationFn: clearCart,
    onSuccess: (data) => queryClient.setQueryData(["cart"], data),
  });
  const addMutation = useMutation({
    mutationFn: (productId: number) => addToCart(productId),
    onSuccess: (data) => {
      queryClient.setQueryData(["cart"], data);
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  const firstProductId = cart.data?.items?.[0]?.productId;
  const fbtQuery = useQuery({
    queryKey: ["cart-fbt", firstProductId],
    queryFn: () => (firstProductId ? getFrequentlyBoughtTogether(firstProductId, 4) : Promise.resolve([])),
    enabled: Boolean(firstProductId),
  });

  if (cart.isPending) return <div className="container page-section"><LoadingState label="Loading your cart…" /></div>;
  if (cart.isError) return <div className="container page-section"><ErrorState message={cart.error.message} retry={() => void cart.refetch()} /></div>;
  if (!cart.data.items.length) return (
    <div className="container page-section"><EmptyState title="Your cart is empty" message="Add a few everyday essentials to get started." /><div className="center-actions"><Link className="button button--primary" to="/">Browse products</Link></div></div>
  );

  const fee = store ? (cart.data.total >= store.freeDeliveryAbove ? 0 : store.deliveryFee) : undefined;
  const belowMinimum = Boolean(store) && cart.data.total < store!.minOrderValue;

  const cartProductIds = new Set(cart.data.items.map((i) => i.productId));
  const suggestedItems = (fbtQuery.data ?? []).filter((rec) => !cartProductIds.has(rec.productId));

  return (
    <section className="container page-section">
      <div className="page-heading"><div><h1>Your cart</h1></div>
        <button className="button button--danger-ghost" type="button" disabled={clear.isPending} onClick={() => { if (window.confirm("Remove every item from your cart?")) clear.mutate(); }}><Trash2 size={17} /> Clear cart</button>
      </div>
      {(update.error || clear.error) && <div className="notice notice--error" role="alert">{(update.error ?? clear.error)?.message}</div>}
      {store && (() => {
        const left = store.freeDeliveryAbove - cart.data.total;
        const done = left <= 0;
        return (
          <div className={done ? "free-progress is-done" : "free-progress"} role="status">
            {done ? "You have free delivery on this order." : `Add ${formatMoney(left)} more for free delivery.`}
            <div className="bar"><i style={{ width: `${Math.min(100, (cart.data.total / store.freeDeliveryAbove) * 100)}%` }} /></div>
          </div>
        );
      })()}
      <div className="checkout-grid">
        <div className="cart-list">
          {cart.data.items.map((item) => (
            <article className="cart-row" key={item.itemId}>
              <span className="cart-row-icon" aria-hidden="true">{item.name.charAt(0).toUpperCase()}</span>
              <div className="cart-row-main"><h2>{item.name}</h2><p>{formatMoney(item.price)} each · {item.availableStock} available</p>
                <div className="quantity-control" aria-label={`Quantity for ${item.name}`}>
                  <button type="button" aria-label={`Decrease ${item.name}`} disabled={update.isPending} onClick={() => update.mutate({ itemId: item.itemId, quantity: item.quantity - 1 })}><Minus /></button>
                  <span>{item.quantity}</span>
                  <button type="button" aria-label={`Increase ${item.name}`} disabled={update.isPending || item.quantity >= item.availableStock} onClick={() => update.mutate({ itemId: item.itemId, quantity: item.quantity + 1 })}><Plus /></button>
                </div>
              </div>
              <div className="cart-row-total"><strong>{formatMoney(item.lineTotal)}</strong><button className="text-button text-button--danger" type="button" disabled={update.isPending} onClick={() => update.mutate({ itemId: item.itemId, quantity: 0 })}>Remove</button></div>
            </article>
          ))}
        </div>
        <aside className="summary-card">
          <h2>Your bill</h2>
          <div className="summary-line"><span>Items</span><strong>{formatMoney(cart.data.total)}</strong></div>
          {fee !== undefined && <div className="summary-line"><span>Delivery</span><strong>{fee === 0 ? "Free" : formatMoney(fee)}</strong></div>}
          {fee !== undefined && <><hr /><div className="summary-line summary-line--total"><span>To pay</span><strong>{formatMoney(cart.data.total + fee)}</strong></div></>}
          {belowMinimum
            ? <p className="summary-note">Minimum order is {formatMoney(store!.minOrderValue)}. Add {formatMoney(store!.minOrderValue - cart.data.total)} more to check out.</p>
            : <p className="summary-note">The store confirms the final total when you place the order.</p>}
          {belowMinimum
            ? <button className="button button--primary button--wide" type="button" disabled>Continue to checkout</button>
            : <Link className="button button--primary button--wide" to="/checkout">Continue to checkout</Link>}
          <Link className="button button--text button--wide" to="/">Keep shopping</Link>
        </aside>
      </div>

      {suggestedItems.length > 0 && (
        <section className="recommendation-shelf" style={{ marginTop: "2.5rem" }}>
          <div className="recommendation-header">
            <div>
              <h2 className="recommendation-title">You may also need</h2>
              <p className="recommendation-subtitle">Frequently bought together with items in your cart</p>
            </div>
          </div>
          <div className="recommendation-grid">
            {suggestedItems.map((rec) => (
              <div key={rec.productId} className="rec-card">
                <span className="rec-reason-badge">Pairs well</span>
                <div className="rec-image-placeholder">
                  {rec.imageUrl ? (
                    <img src={resolveMediaUrl(rec.imageUrl)} alt={rec.name} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "8px" }} />
                  ) : (
                    rec.name.charAt(0)
                  )}
                </div>
                <h3 className="rec-name">{rec.name}</h3>
                <div className="rec-footer">
                  <span className="rec-price">{formatMoney(rec.price)}</span>
                  <button
                    type="button"
                    className="button button--primary"
                    style={{ padding: "0.4rem 0.75rem", fontSize: "0.85rem", gap: "0.25rem" }}
                    disabled={addMutation.isPending}
                    onClick={() => addMutation.mutate(rec.productId)}
                  >
                    <ShoppingBag size={14} /> Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
