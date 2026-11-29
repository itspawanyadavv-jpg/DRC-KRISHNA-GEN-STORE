import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  RotateCcw,
  ShoppingBasket,
  Sparkles,
  Tag,
  Truck,
} from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  addToCart,
  getActiveCoupons,
  getBuyAgain,
  getCart,
  getCategories,
  getPersonalizedRecommendations,
  getProducts,
  trackInteraction,
  updateCartItem,
} from "../api/store";
import { EmptyState, ErrorState } from "../components/Feedback";
import { ProductCard } from "../components/ProductCard";
import { useAuth } from "../context/AuthContext";
import { formatMoney } from "../lib/format";
import { useStoreInfo } from "../lib/useStoreInfo";

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const store = useStoreInfo();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const categoryId = Number(searchParams.get("category") || 0) || undefined;
  const page = Math.max(0, Number(searchParams.get("page") || 0) || 0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const products = useQuery({
    queryKey: ["products", { query, categoryId, page }],
    queryFn: () => getProducts({ q: query, categoryId, page, size: 12 }),
  });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const coupons = useQuery({ queryKey: ["active-coupons"], queryFn: getActiveCoupons });
  const cart = useQuery({ queryKey: ["cart"], queryFn: getCart, enabled: Boolean(user) });
  const recommendations = useQuery({
    queryKey: ["recommendations", Boolean(user)],
    queryFn: () => getPersonalizedRecommendations(8),
  });
  const buyAgain = useQuery({
    queryKey: ["buy-again"],
    queryFn: () => getBuyAgain(4),
    enabled: Boolean(user),
  });

  const addMutation = useMutation({
    mutationFn: (productId: number) => addToCart(productId),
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

  const updateFilters = (next: { q?: string; category?: number; page?: number }) => {
    const params = new URLSearchParams();
    const q = next.q !== undefined ? next.q : query;
    const cat = next.category !== undefined ? next.category : categoryId;
    const nextPage = next.page ?? 0;
    if (q.trim()) params.set("q", q.trim());
    if (cat) params.set("category", String(cat));
    if (nextPage > 0) params.set("page", String(nextPage));
    setSearchParams(params);
  };

  const add = (productId: number) => {
    if (!user) {
      navigate(`/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    void trackInteraction({ productId, interactionType: "ADD_TO_CART" });
    addMutation.mutate(productId);
  };

  const copyCoupon = (code: string) => {
    void navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const selectedCategoryName = categories.data?.find((c) => c.id === categoryId)?.name;
  const discountedProducts = (products.data?.content ?? []).filter(
    (p) => (p.discountPercent ?? 0) > 0 || (p.mrp && p.mrp > p.price),
  );

  return (
    <>
      <section className="drc-hero">
        <div className="container drc-hero-grid">
          <div className="drc-hero-copy">
            <span className="drc-hero-badge">
              <Sparkles size={14} /> DRC Krishna Gen Store · Neighbourhood Express
            </span>
            <h1>
              Daily groceries &amp; kitchen staples, <span>delivered fresh</span>.
            </h1>
            <p>
              Handpicked grains, dairy, snacks, and household essentials straight from our shelves
              with live stock and transparent pricing.
            </p>
            {store && (
              <ul className="drc-hero-pills" aria-label="Delivery details">
                <li><Truck size={15} /> Within {store.deliveryRadiusKm} km</li>
                <li><IndianRupee size={15} /> Free delivery above {formatMoney(store.freeDeliveryAbove)}</li>
                <li><ShoppingBasket size={15} /> Min order {formatMoney(store.minOrderValue)}</li>
              </ul>
            )}
          </div>

          <div className="drc-hero-side">
            {!!coupons.data?.length ? (
              <div className="drc-offers-panel">
                <div className="drc-offers-head">
                  <Tag size={16} /> <strong>Live Store Offers</strong>
                </div>
                <div className="drc-offers-list">
                  {coupons.data.slice(0, 3).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="drc-offer-chip"
                      onClick={() => copyCoupon(c.code)}
                      title="Click to copy coupon code"
                    >
                      <div>
                        <strong>{c.code}</strong>
                        <small>
                          {c.discountType === "PERCENTAGE"
                            ? `${c.discountValue}% OFF`
                            : `${formatMoney(c.discountValue)} OFF`}
                          {c.minOrderAmount > 0 ? ` · Min ${formatMoney(c.minOrderAmount)}` : ""}
                        </small>
                      </div>
                      <span className="drc-copy-tag">
                        {copiedCode === c.code ? <><Check size={13} /> Copied</> : "Copy"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="drc-offers-panel">
                <div className="drc-offers-head">
                  <Sparkles size={16} /> <strong>Why shop DRC Krishna?</strong>
                </div>
                <p className="drc-offers-note">
                  Real-time shelf inventory, UPI/Razorpay or Cash on Delivery, and 1-click reorder on your favourite staples.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="container catalog-section" id="catalog">
        {!!categories.data?.length && (
          <div className="drc-cat-section">
            <div className="drc-cat-rail" role="tablist" aria-label="Shop by category">
              <button
                className={!categoryId ? "drc-cat-pill is-active" : "drc-cat-pill"}
                type="button"
                onClick={() => updateFilters({ category: 0, page: 0 })}
              >
                All Groceries
              </button>
              {categories.data.map((category) => (
                <button
                  className={categoryId === category.id ? "drc-cat-pill is-active" : "drc-cat-pill"}
                  key={category.id}
                  type="button"
                  onClick={() => updateFilters({ category: category.id, page: 0 })}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {!categoryId && !query && page === 0 && discountedProducts.length > 0 && (
          <div className="shelf-section">
            <div className="shelf-header">
              <h2><Tag size={20} style={{ color: "var(--saffron-deep)" }} /> Super Saver Deals</h2>
              <p>Special discounts on everyday essentials</p>
            </div>
            <div className="drc-product-grid">
              {discountedProducts.slice(0, 4).map((product) => (
                <ProductCard
                  key={`deal-${product.id}`}
                  product={product}
                  inCart={cart.data?.items.find((c) => c.productId === product.id)}
                  adding={addMutation.isPending && addMutation.variables === product.id}
                  stepping={stepMutation.isPending}
                  onAdd={add}
                  onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
                />
              ))}
            </div>
          </div>
        )}

        {!categoryId && !query && page === 0 && !!recommendations.data?.length && (
          <div className="shelf-section">
            <div className="shelf-header">
              <h2><Sparkles size={20} style={{ color: "var(--indigo)" }} /> Recommended For You</h2>
              <p>Tailored picks in stock right now</p>
            </div>
            <div className="drc-product-grid">
              {recommendations.data.slice(0, 4).map((rec) => (
                <ProductCard
                  key={`rec-${rec.productId}`}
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
                  inCart={cart.data?.items.find((c) => c.productId === rec.productId)}
                  adding={addMutation.isPending && addMutation.variables === rec.productId}
                  stepping={stepMutation.isPending}
                  onAdd={add}
                  onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
                />
              ))}
            </div>
          </div>
        )}

        {!categoryId && !query && page === 0 && !!buyAgain.data?.length && (
          <div className="shelf-section">
            <div className="shelf-header">
              <h2><RotateCcw size={20} style={{ color: "var(--emerald)" }} /> Buy Again</h2>
              <p>Quickly restock your past favourites</p>
            </div>
            <div className="drc-product-grid">
              {buyAgain.data.slice(0, 4).map((item) => (
                <ProductCard
                  key={`buy-${item.productId}`}
                  product={{
                    id: item.productId,
                    name: item.name,
                    price: item.price,
                    inStock: item.inStock,
                    imageUrl: item.imageUrl,
                    categoryName: item.categoryName,
                    unit: item.unit,
                    badge: item.reason,
                  }}
                  inCart={cart.data?.items.find((c) => c.productId === item.productId)}
                  adding={addMutation.isPending && addMutation.variables === item.productId}
                  stepping={stepMutation.isPending}
                  onAdd={add}
                  onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
                />
              ))}
            </div>
          </div>
        )}

        <div className="section-heading">
          <div>
            <h2>
              {query
                ? `Search results for “${query}”`
                : selectedCategoryName ?? "All Store Products"}
            </h2>
            {products.data && (
              <p>{products.data.totalElements} item{products.data.totalElements === 1 ? "" : "s"} available</p>
            )}
          </div>
          {(query || categoryId) && (
            <button
              className="button button--small button--ghost"
              type="button"
              onClick={() => updateFilters({ q: "", category: 0, page: 0 })}
            >
              Clear filters
            </button>
          )}
        </div>

        {(addMutation.error || stepMutation.error) && (
          <div className="notice notice--error" role="alert">
            {(addMutation.error ?? stepMutation.error)?.message}
          </div>
        )}

        {products.isPending ? (
          <div className="drc-product-grid" aria-busy="true" aria-label="Loading products">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div className="drc-skeleton-card" key={idx}>
                <div className="drc-skeleton-img" />
                <div className="drc-skeleton-line short" />
                <div className="drc-skeleton-line" />
                <div className="drc-skeleton-line medium" />
              </div>
            ))}
          </div>
        ) : products.isError ? (
          <ErrorState message={products.error.message} retry={() => void products.refetch()} />
        ) : !products.data.content.length ? (
          <EmptyState
            title="No matching items"
            message="Try another search term or browse all groceries."
          />
        ) : (
          <>
            <div className="drc-product-grid">
              {products.data.content.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  inCart={cart.data?.items.find((item) => item.productId === product.id)}
                  adding={addMutation.isPending && addMutation.variables === product.id}
                  stepping={stepMutation.isPending}
                  onAdd={add}
                  onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
                />
              ))}
            </div>

            {products.data.totalPages > 1 && (
              <div className="pagination" role="navigation" aria-label="Catalog pages">
                <button
                  className="button button--small button--ghost"
                  type="button"
                  disabled={products.data.first}
                  onClick={() => updateFilters({ page: page - 1 })}
                >
                  <ChevronLeft size={17} /> Previous
                </button>
                <span>
                  Page {products.data.number + 1} of {products.data.totalPages}
                </span>
                <button
                  className="button button--small button--ghost"
                  type="button"
                  disabled={products.data.last}
                  onClick={() => updateFilters({ page: page + 1 })}
                >
                  Next <ChevronRight size={17} />
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
