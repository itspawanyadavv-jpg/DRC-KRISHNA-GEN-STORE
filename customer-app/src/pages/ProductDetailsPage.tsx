import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Heart, Minus, Plus, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  addFavorite,
  addToCart,
  getCart,
  getFavorites,
  getFrequentlyBoughtTogether,
  getProduct,
  getSimilarProducts,
  removeFavorite,
  trackInteraction,
  updateCartItem,
} from "../api/store";
import { ErrorState, LoadingState } from "../components/Feedback";
import { ProductCard } from "../components/ProductCard";
import { useAuth } from "../context/AuthContext";
import { resolveMediaUrl } from "../lib/api";
import { formatMoney } from "../lib/format";
import { useStoreInfo } from "../lib/useStoreInfo";

export function ProductDetailsPage() {
  const { productId } = useParams();
  const id = Number(productId);
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const store = useStoreInfo();
  const [selectedVariantId, setSelectedVariantId] = useState<number>();

  const productQuery = useQuery({
    queryKey: ["product", id],
    queryFn: () => getProduct(id),
    enabled: Number.isFinite(id),
  });

  const cart = useQuery({ queryKey: ["cart"], queryFn: getCart, enabled: Boolean(user) });
  const favorites = useQuery({ queryKey: ["favorites"], queryFn: getFavorites, enabled: Boolean(user) });

  const similarQuery = useQuery({
    queryKey: ["similar-products", id],
    queryFn: () => getSimilarProducts(id, 4),
    enabled: Number.isFinite(id),
  });

  const fbtQuery = useQuery({
    queryKey: ["fbt-products", id],
    queryFn: () => getFrequentlyBoughtTogether(id, 4),
    enabled: Number.isFinite(id),
  });

  useEffect(() => {
    if (Number.isFinite(id) && productQuery.data) {
      void trackInteraction({ productId: id, interactionType: "VIEW" });
    }
  }, [id, productQuery.data]);

  const addMutation = useMutation({
    mutationFn: ({ pid, variantId }: { pid: number; variantId?: number }) =>
      addToCart(pid, 1, variantId),
    onSuccess: (data) => {
      queryClient.setQueryData(["cart"], data);
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  const stepMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) =>
      updateCartItem(itemId, quantity),
    onSuccess: (data) => {
      queryClient.setQueryData(["cart"], data);
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  const toggleFavMutation = useMutation({
    mutationFn: ({ pid, isFav }: { pid: number; isFav: boolean }) =>
      isFav ? removeFavorite(pid) : addFavorite(pid),
    onSuccess: (data) => queryClient.setQueryData(["favorites"], data),
  });

  const handleAdd = (pid: number, variantId?: number) => {
    if (!user) {
      navigate(`/login?returnTo=${encodeURIComponent(`/products/${id}`)}`);
      return;
    }
    void trackInteraction({ productId: pid, interactionType: "ADD_TO_CART" });
    addMutation.mutate({ pid, variantId });
  };

  const handleFav = (pid: number, currentlyFav: boolean) => {
    if (!user) {
      navigate(`/login?returnTo=${encodeURIComponent(`/products/${id}`)}`);
      return;
    }
    toggleFavMutation.mutate({ pid, isFav: currentlyFav });
  };

  if (!Number.isFinite(id)) {
    return (
      <div className="container page-section">
        <ErrorState message="Invalid product link." />
      </div>
    );
  }
  if (productQuery.isPending) {
    return (
      <div className="container page-section">
        <LoadingState label="Loading product details…" />
      </div>
    );
  }
  if (productQuery.isError) {
    return (
      <div className="container page-section">
        <ErrorState message={productQuery.error.message} retry={() => void productQuery.refetch()} />
      </div>
    );
  }

  const product = productQuery.data;
  const variants = product.variants ?? [];
  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  const activePrice = activeVariant ? activeVariant.price : product.price;
  const activeMrp = activeVariant ? activeVariant.mrp : product.mrp;
  const activeInStock = activeVariant ? activeVariant.inStock : product.inStock;
  const activeStock = activeVariant ? activeVariant.stock : product.stock;
  const discount =
    (activeVariant?.discountPercent ?? (activeVariant ? 0 : product.discountPercent)) ||
    (activeMrp && activeMrp > activePrice
      ? Math.round(((activeMrp - activePrice) / activeMrp) * 100)
      : 0);

  const inCart = cart.data?.items.find(
    (item) => item.productId === product.id && (item.variantId ?? undefined) === activeVariant?.id,
  );
  const favIds = new Set((favorites.data ?? []).map((f) => f.id));
  const isFav = favIds.has(product.id);

  return (
    <section className="container page-section">
      <div className="breadcrumbs">
        <Link to="/">
          <ArrowLeft size={15} /> Back to store
        </Link>
        {product.categoryName && (
          <>
            <span>/</span>
            <Link to={`/?category=${product.categoryId}`}>{product.categoryName}</Link>
          </>
        )}
        <span>/</span>
        <span>{product.name}</span>
      </div>

      <div className="pdp-grid">
        <div className="pdp-media-card">
          {discount > 0 && <span className="drc-discount-badge drc-discount-badge--lg">{discount}% OFF</span>}
          {product.imageUrl ? (
            <img src={resolveMediaUrl(product.imageUrl)} alt={product.name} />
          ) : (
            <span className="pdp-initial">{product.name.charAt(0).toUpperCase()}</span>
          )}
        </div>

        <div className="pdp-info-card">
          <div className="pdp-badges">
            <span className="pdp-cat-pill">{product.categoryName ?? "Grocery"}</span>
            {(activeVariant?.label || product.unit) && (
              <span className="pdp-unit-pill">{activeVariant?.label ?? product.unit}</span>
            )}
            {activeInStock ? (
              <span className="pdp-stock-pill in-stock">
                <CheckCircle2 size={14} /> In Stock ({activeStock} available)
              </span>
            ) : (
              <span className="pdp-stock-pill out-of-stock">Out of Stock</span>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <h1 className="pdp-title">{product.name}</h1>
            <button
              type="button"
              className={isFav ? "drc-fav-btn is-fav" : "drc-fav-btn"}
              style={{ position: "static", flexShrink: 0 }}
              aria-label={isFav ? "Remove from My Monthly List" : "Save to My Monthly List"}
              onClick={() => handleFav(product.id, isFav)}
            >
              <Heart size={18} fill={isFav ? "currentColor" : "none"} />
            </button>
          </div>

          {variants.length > 0 && (
            <div>
              <small style={{ display: "block", fontWeight: 700, color: "var(--muted)", marginBottom: 6 }}>
                Select Pack Size
              </small>
              <div className="drc-variant-row">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={v.id === activeVariant?.id ? "drc-variant-pill is-selected" : "drc-variant-pill"}
                    style={{ padding: "6px 14px", fontSize: "0.86rem" }}
                    onClick={() => setSelectedVariantId(v.id)}
                  >
                    {v.label} · {formatMoney(v.price)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pdp-price-box">
            <strong className="pdp-price">{formatMoney(activePrice)}</strong>
            {activeMrp && activeMrp > activePrice && (
              <>
                <span className="pdp-mrp">MRP {formatMoney(activeMrp)}</span>
                <span className="pdp-save">You save {formatMoney(activeMrp - activePrice)}</span>
              </>
            )}
          </div>

          {product.description && <p className="pdp-description">{product.description}</p>}

          <div className="pdp-actions">
            {inCart ? (
              <div className="pdp-cart-row">
                <div className="quantity-control drc-stepper drc-stepper--lg">
                  <button
                    type="button"
                    disabled={stepMutation.isPending}
                    onClick={() => stepMutation.mutate({ itemId: inCart.itemId, quantity: inCart.quantity - 1 })}
                  >
                    <Minus size={18} />
                  </button>
                  <span>{inCart.quantity} in cart</span>
                  <button
                    type="button"
                    disabled={stepMutation.isPending || inCart.quantity >= inCart.availableStock}
                    onClick={() => stepMutation.mutate({ itemId: inCart.itemId, quantity: inCart.quantity + 1 })}
                  >
                    <Plus size={18} />
                  </button>
                </div>
                <Link to="/cart" className="button button--primary">
                  Go to Cart
                </Link>
              </div>
            ) : (
              <button
                type="button"
                className="button button--primary"
                disabled={!activeInStock || addMutation.isPending}
                onClick={() => handleAdd(product.id, activeVariant?.id)}
              >
                <Plus size={18} />
                {addMutation.isPending ? "Adding to cart…" : activeInStock ? "Add to Cart" : "Out of Stock"}
              </button>
            )}
          </div>

          <div className="pdp-promises">
            <div>
              <Truck size={18} />
              <span>
                <strong>Fast Local Delivery</strong>
                <small>
                  {store
                    ? `Within ${store.deliveryRadiusKm} km · Free above ${formatMoney(store.freeDeliveryAbove)}`
                    : "Direct from DRC Krishna Gen Store"}
                </small>
              </span>
            </div>
            <div>
              <ShieldCheck size={18} />
              <span>
                <strong>100% Authentic Kirana Quality</strong>
                <small>Freshly packed &amp; verified before dispatch</small>
              </span>
            </div>
          </div>
        </div>
      </div>

      {!!fbtQuery.data?.length && (
        <section className="shelf-section">
          <div className="shelf-header">
            <h2><Sparkles size={20} style={{ color: "var(--blue)" }} /> Frequently Bought Together</h2>
          </div>
          <div className="drc-product-grid">
            {fbtQuery.data.map((rec) => (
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
                cartItems={cart.data?.items}
                isFavorite={favIds.has(rec.productId)}
                adding={addMutation.isPending && addMutation.variables?.pid === rec.productId}
                stepping={stepMutation.isPending}
                onAdd={handleAdd}
                onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
                onToggleFavorite={handleFav}
              />
            ))}
          </div>
        </section>
      )}

      {!!similarQuery.data?.length && (
        <section className="shelf-section">
          <div className="shelf-header">
            <h2>Similar Products</h2>
          </div>
          <div className="drc-product-grid">
            {similarQuery.data.map((rec) => (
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
                }}
                cartItems={cart.data?.items}
                isFavorite={favIds.has(rec.productId)}
                adding={addMutation.isPending && addMutation.variables?.pid === rec.productId}
                stepping={stepMutation.isPending}
                onAdd={handleAdd}
                onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
                onToggleFavorite={handleFav}
              />
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
