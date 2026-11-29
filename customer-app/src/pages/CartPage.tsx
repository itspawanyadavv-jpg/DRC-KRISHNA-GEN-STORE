import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { addToCart, clearCart, getCart, getFrequentlyBoughtTogether, updateCartItem } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { ProductCard } from "../components/ProductCard";
import { formatMoney } from "../lib/format";
import { useStoreInfo } from "../lib/useStoreInfo";

export function CartPage() {
  const queryClient = useQueryClient();
  const store = useStoreInfo();
  const cart = useQuery({ queryKey: ["cart"], queryFn: getCart });
  const update = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) =>
      updateCartItem(itemId, quantity),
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
    queryFn: () =>
      firstProductId ? getFrequentlyBoughtTogether(firstProductId, 4) : Promise.resolve([]),
    enabled: Boolean(firstProductId),
  });

  if (cart.isPending) {
    return (
      <div className="container page-section">
        <LoadingState label="Loading your cart…" />
      </div>
    );
  }
  if (cart.isError) {
    return (
      <div className="container page-section">
        <ErrorState message={cart.error.message} retry={() => void cart.refetch()} />
      </div>
    );
  }
  if (!cart.data.items.length) {
    return (
      <div className="container page-section">
        <EmptyState
          title="Your cart is empty"
          message="Add a few everyday essentials to get started."
        />
        <div className="center-actions">
          <Link className="button button--primary" to="/">
            Browse products
          </Link>
        </div>
      </div>
    );
  }

  const fee = store ? (cart.data.total >= store.freeDeliveryAbove ? 0 : store.deliveryFee) : undefined;
  const belowMinimum = Boolean(store) && cart.data.total < store!.minOrderValue;

  const cartProductIds = new Set(cart.data.items.map((i) => i.productId));
  const suggestedItems = (fbtQuery.data ?? []).filter((rec) => !cartProductIds.has(rec.productId));

  return (
    <section className="container page-section">
      <div className="page-heading">
        <div>
          <h1>Your cart</h1>
          <p>{cart.data.items.reduce((sum, i) => sum + i.quantity, 0)} items ready for checkout</p>
        </div>
        <button
          className="button button--danger-ghost"
          type="button"
          disabled={clear.isPending}
          onClick={() => {
            if (window.confirm("Remove every item from your cart?")) clear.mutate();
          }}
        >
          <Trash2 size={17} /> Clear cart
        </button>
      </div>

      {(update.error || clear.error) && (
        <div className="notice notice--error" role="alert">
          {(update.error ?? clear.error)?.message}
        </div>
      )}

      {store && (() => {
        const left = store.freeDeliveryAbove - cart.data.total;
        const done = left <= 0;
        return (
          <div className={done ? "free-progress is-done" : "free-progress"} role="status">
            {done
              ? "Yay! You unlocked free delivery on this order."
              : `Add ${formatMoney(left)} more to unlock free delivery.`}
            <div className="bar">
              <i style={{ width: `${Math.min(100, (cart.data.total / store.freeDeliveryAbove) * 100)}%` }} />
            </div>
          </div>
        );
      })()}

      <div className="checkout-grid">
        <div className="cart-list">
          {cart.data.items.map((item) => (
            <article className="cart-row" key={item.itemId}>
              <Link to={`/products/${item.productId}`} className="cart-row-icon">
                {item.name.charAt(0).toUpperCase()}
              </Link>
              <div className="cart-row-main">
                <Link to={`/products/${item.productId}`}>
                  <h2>{item.name}</h2>
                </Link>
                <p>
                  {formatMoney(item.price)} each · {item.availableStock} available
                </p>
                <div className="quantity-control" aria-label={`Quantity for ${item.name}`}>
                  <button
                    type="button"
                    aria-label={`Decrease ${item.name}`}
                    disabled={update.isPending}
                    onClick={() => update.mutate({ itemId: item.itemId, quantity: item.quantity - 1 })}
                  >
                    <Minus />
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    aria-label={`Increase ${item.name}`}
                    disabled={update.isPending || item.quantity >= item.availableStock}
                    onClick={() => update.mutate({ itemId: item.itemId, quantity: item.quantity + 1 })}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
              <div className="cart-row-total">
                <strong>{formatMoney(item.lineTotal)}</strong>
                <button
                  className="text-button text-button--danger"
                  type="button"
                  disabled={update.isPending}
                  onClick={() => update.mutate({ itemId: item.itemId, quantity: 0 })}
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>

        <aside className="summary-card">
          <h2>Bill details</h2>
          <div className="summary-line">
            <span>Items total</span>
            <strong>{formatMoney(cart.data.total)}</strong>
          </div>
          {fee !== undefined && (
            <div className="summary-line">
              <span>Delivery charge</span>
              <strong>{fee === 0 ? "Free" : formatMoney(fee)}</strong>
            </div>
          )}
          {fee !== undefined && (
            <>
              <hr />
              <div className="summary-line summary-line--total">
                <span>To pay</span>
                <strong>{formatMoney(cart.data.total + fee)}</strong>
              </div>
            </>
          )}
          {belowMinimum ? (
            <p className="summary-note">
              Minimum order is {formatMoney(store!.minOrderValue)}. Add{" "}
              {formatMoney(store!.minOrderValue - cart.data.total)} more to check out.
            </p>
          ) : (
            <p className="summary-note">Apply promo coupons in the next step.</p>
          )}
          {belowMinimum ? (
            <button className="button button--primary button--wide" type="button" disabled>
              Continue to checkout
            </button>
          ) : (
            <Link className="button button--primary button--wide" to="/checkout">
              Continue to checkout
            </Link>
          )}
          <Link className="button button--text button--wide" to="/">
            Keep shopping
          </Link>
        </aside>
      </div>

      {suggestedItems.length > 0 && (
        <section className="pdp-shelf" style={{ marginTop: "2.5rem" }}>
          <div className="shelf-header">
            <h2><ShoppingBag size={20} /> Last-Minute Additions</h2>
            <p>Frequently paired with items in your cart</p>
          </div>
          <div className="drc-product-grid">
            {suggestedItems.map((rec) => (
              <ProductCard
                key={rec.productId}
                product={{
                  id: rec.productId,
                  name: rec.name,
                  price: rec.price,
                  inStock: rec.inStock,
                  imageUrl: rec.imageUrl,
                  categoryName: rec.categoryName,
                  unit: rec.unit,
                  badge: rec.reason,
                }}
                adding={addMutation.isPending && addMutation.variables === rec.productId}
                onAdd={(pid) => addMutation.mutate(pid)}
                onStep={(itemId, quantity) => update.mutate({ itemId, quantity })}
              />
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
