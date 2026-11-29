import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IndianRupee, Minus, Plus, RotateCcw, Search, ShoppingBasket, Sparkles, Truck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  addToCart,
  getBuyAgain,
  getCart,
  getCategories,
  getPersonalizedRecommendations,
  getProducts,
  trackInteraction,
  updateCartItem,
} from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";
import { ApiError, resolveMediaUrl } from "../lib/api";
import { formatMoney } from "../lib/format";
import { useStoreInfo } from "../lib/useStoreInfo";

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const store = useStoreInfo();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const categoryId = Number(searchParams.get("category")) || undefined;
  const page = Math.max(0, Number(searchParams.get("page")) || 0);
  const [search, setSearch] = useState(query);
  const [toast, setToast] = useState<string>();

  useEffect(() => {
    setSearch(query);
  }, [query]);

  const products = useQuery({
    queryKey: ["products", query, categoryId, page],
    queryFn: () => getProducts({ q: query, categoryId, page }),
  });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const cart = useQuery({ queryKey: ["cart"], queryFn: getCart, enabled: Boolean(user) });

  const recommendations = useQuery({
    queryKey: ["recommendations", user?.email],
    queryFn: () => getPersonalizedRecommendations(8),
  });

  const buyAgain = useQuery({
    queryKey: ["buy-again", user?.email],
    queryFn: () => getBuyAgain(6),
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(undefined), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const addMutation = useMutation({
    mutationFn: (productId: number) => addToCart(productId),
    onSuccess: (data, productId) => {
      queryClient.setQueryData(["cart"], data);
      const product = products.data?.content.find((item) => item.id === productId);
      setToast(`${product?.name ?? "Item"} added to cart`);
    },
  });
  const stepMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) => updateCartItem(itemId, quantity),
    onSuccess: (data) => queryClient.setQueryData(["cart"], data),
  });

  const updateFilters = (values: { q?: string; category?: number; page?: number }) => {
    const next = new URLSearchParams();
    const nextQuery = values.q ?? query;
    const nextCategory = values.category === undefined ? categoryId : values.category || undefined;
    const nextPage = values.page ?? 0;
    if (nextQuery.trim()) next.set("q", nextQuery.trim());
    if (nextCategory) next.set("category", String(nextCategory));
    if (nextPage > 0) next.set("page", String(nextPage));
    setSearchParams(next);
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (search.trim()) {
      trackInteraction({ interactionType: "SEARCH", searchQuery: search.trim() });
    }
    updateFilters({ q: search, page: 0 });
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  const add = (productId: number) => {
    if (!user) {
      navigate("/login?returnTo=%2F");
      return;
    }
    addMutation.mutate(productId);
  };

  const mutationError = addMutation.error ?? stepMutation.error;

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">DRC Krishna Gen Store</span>
            <h1>Groceries from the shop down the road.</h1>
            <p>Pick what you need today. We pack it at the store and bring it to your door.</p>
            <form className="hero-search" onSubmit={submitSearch} role="search">
              <Search aria-hidden="true" />
              <input
                aria-label="Search products"
                placeholder="Search rice, atta, dal, soap…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <button className="button button--primary" type="submit">Search</button>
            </form>
            {store && (
              <ul className="delivery-strip" aria-label="Delivery details">
                <li><Truck aria-hidden="true" /> Delivers within {store.deliveryRadiusKm} km</li>
                <li><IndianRupee aria-hidden="true" /> Free delivery above {formatMoney(store.freeDeliveryAbove)}</li>
                <li><ShoppingBasket aria-hidden="true" /> Minimum order {formatMoney(store.minOrderValue)}</li>
              </ul>
            )}
          </div>
          {!!categories.data?.length && (
            <div className="aisle-board">
              <h2>Browse the aisles</h2>
              <div className="aisle-list">
                {categories.data.slice(0, 8).map((category) => (
                  <button
                    className="aisle-link"
                    key={category.id}
                    type="button"
                    onClick={() => {
                      updateFilters({ category: category.id, page: 0 });
                      document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
              <p className="aisle-note">Stock counts are live, so what you see is on the shelf.</p>
            </div>
          )}
        </div>
      </section>

      <section className="container catalog-section" id="catalog">
        {/* Recommended For You shelf on default view */}
        {!categoryId && !query && page === 0 && !!recommendations.data?.length && (
          <div className="shelf-section">
            <div className="shelf-header">
              <h2><Sparkles size={22} style={{ color: "var(--blue)" }} /> Recommended For You</h2>
              <p>Tailored picks in stock right now</p>
            </div>
            <div className="recommendations-grid">
              {recommendations.data.slice(0, 4).map((rec) => {
                const inCart = cart.data?.items.find((item) => item.productId === rec.productId);
                const adding = addMutation.isPending && addMutation.variables === rec.productId;
                return (
                  <article className="recommendation-card" key={rec.productId}>
                    <div className="product-image">
                      {rec.imageUrl ? (
                        <img src={resolveMediaUrl(rec.imageUrl)} alt="" loading="lazy" />
                      ) : (
                        <span className="product-initial">{rec.name.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="product-body">
                      <span className="reason-pill">{rec.reason}</span>
                      <span className="product-category">{rec.categoryName ?? "Grocery"}</span>
                      <h3>{rec.name}</h3>
                      <div className="product-meta">
                        <div>
                          <strong>{formatMoney(rec.price)}</strong>
                          {rec.unit && <small className="stock-unit">/ {rec.unit}</small>}
                        </div>
                        {inCart ? (
                          <div className="quantity-control" role="group">
                            <button
                              type="button"
                              aria-label={`Remove one ${rec.name}`}
                              disabled={stepMutation.isPending}
                              onClick={() => stepMutation.mutate({ itemId: inCart.itemId, quantity: inCart.quantity - 1 })}
                            >
                              <Minus />
                            </button>
                            <span>{inCart.quantity}</span>
                            <button
                              type="button"
                              aria-label={`Add one more ${rec.name}`}
                              disabled={stepMutation.isPending || inCart.quantity >= inCart.availableStock}
                              onClick={() => stepMutation.mutate({ itemId: inCart.itemId, quantity: inCart.quantity + 1 })}
                            >
                              <Plus />
                            </button>
                          </div>
                        ) : (
                          <button
                            className="add-button"
                            type="button"
                            disabled={!rec.inStock || adding}
                            onClick={() => add(rec.productId)}
                          >
                            <Plus size={16} />
                            {adding ? "Adding…" : "Add"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* Buy Again shelf for returning logged-in customer */}
        {!categoryId && !query && page === 0 && !!buyAgain.data?.length && (
          <div className="shelf-section">
            <div className="shelf-header">
              <h2><RotateCcw size={20} style={{ color: "var(--blue)" }} /> Buy Again</h2>
              <p>Reorder your everyday essentials</p>
            </div>
            <div className="recommendations-grid">
              {buyAgain.data.slice(0, 4).map((item) => {
                const inCart = cart.data?.items.find((c) => c.productId === item.productId);
                const adding = addMutation.isPending && addMutation.variables === item.productId;
                return (
                  <article className="recommendation-card" key={item.productId}>
                    <div className="product-image">
                      {item.imageUrl ? (
                        <img src={resolveMediaUrl(item.imageUrl)} alt="" loading="lazy" />
                      ) : (
                        <span className="product-initial">{item.name.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="product-body">
                      <span className="reason-pill" style={{ background: "#f0fdf4", color: "#166534" }}>{item.reason}</span>
                      <span className="product-category">{item.categoryName ?? "Grocery"}</span>
                      <h3>{item.name}</h3>
                      <div className="product-meta">
                        <div>
                          <strong>{formatMoney(item.price)}</strong>
                          {item.unit && <small className="stock-unit">/ {item.unit}</small>}
                        </div>
                        {inCart ? (
                          <div className="quantity-control" role="group">
                            <button
                              type="button"
                              disabled={stepMutation.isPending}
                              onClick={() => stepMutation.mutate({ itemId: inCart.itemId, quantity: inCart.quantity - 1 })}
                            >
                              <Minus />
                            </button>
                            <span>{inCart.quantity}</span>
                            <button
                              type="button"
                              disabled={stepMutation.isPending || inCart.quantity >= inCart.availableStock}
                              onClick={() => stepMutation.mutate({ itemId: inCart.itemId, quantity: inCart.quantity + 1 })}
                            >
                              <Plus />
                            </button>
                          </div>
                        ) : (
                          <button
                            className="add-button"
                            type="button"
                            disabled={!item.inStock || adding}
                            onClick={() => add(item.productId)}
                          >
                            <Plus size={16} />
                            {adding ? "Adding…" : "Add"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        <div className="section-heading">
          <div><h2>{query ? `Results for “${query}”` : "All products"}</h2></div>
          {products.data && <p>{products.data.totalElements} items</p>}
        </div>

        <div className="category-row" aria-label="Product categories">
          <button className={!categoryId ? "category-chip active" : "category-chip"} type="button" onClick={() => updateFilters({ category: 0, page: 0 })}>
            All
          </button>
          {categories.data?.map((category) => (
            <button
              className={categoryId === category.id ? "category-chip active" : "category-chip"}
              key={category.id}
              type="button"
              onClick={() => updateFilters({ category: category.id, page: 0 })}
            >
              {category.name}
            </button>
          ))}
        </div>

        {mutationError && (
          <div className="notice notice--error" role="alert">
            {mutationError instanceof Error ? mutationError.message : "Unable to update your cart."}
          </div>
        )}

        {products.isPending ? (
          <LoadingState label="Loading products…" />
        ) : products.isError ? (
          <ErrorState
            message={products.error instanceof ApiError ? products.error.message : "The store is unavailable. Check that the backend is running."}
            retry={() => void products.refetch()}
          />
        ) : !products.data.content.length ? (
          <EmptyState title="Nothing matches that search" message="Try a different word or pick another category." />
        ) : (
          <div className="product-grid">
            {products.data.content.map((product) => {
              const image = resolveMediaUrl(product.imageUrl);
              const inCart = cart.data?.items.find((item) => item.productId === product.id);
              const adding = addMutation.isPending && addMutation.variables === product.id;
              const low = product.inStock && product.stock <= (product.reorderLevel ?? 5);
              return (
                <article className={product.inStock ? "product-card" : "product-card is-out"} key={product.id}>
                  <div className="product-image">
                    {image ? <img src={image} alt="" loading="lazy" /> : <span className="product-initial" aria-hidden="true">{product.name.charAt(0).toUpperCase()}</span>}
                    {!product.inStock ? (
                      <span className="stock-badge">Out of stock</span>
                    ) : low ? (
                      <span className="stock-badge" style={{ background: "#d97706" }}>Only {product.stock} {product.unit ?? "left"}</span>
                    ) : null}
                  </div>
                  <div className="product-body">
                    <span className="product-category">{product.categoryName ?? "Grocery"}</span>
                    <h3>{product.name}</h3>
                    {product.description && <p>{product.description}</p>}
                    <div className="product-meta">
                      <div>
                        <strong>{formatMoney(product.price)}</strong>
                        {product.unit && <small className="stock-unit">/ {product.unit}</small>}
                        {low && <small className="stock-low">Low stock</small>}
                      </div>
                      {inCart ? (
                        <div className="quantity-control" role="group" aria-label={`Quantity of ${product.name}`}>
                          <button type="button" aria-label={`Remove one ${product.name}`} disabled={stepMutation.isPending} onClick={() => stepMutation.mutate({ itemId: inCart.itemId, quantity: inCart.quantity - 1 })}><Minus /></button>
                          <span>{inCart.quantity}</span>
                          <button type="button" aria-label={`Add one more ${product.name}`} disabled={stepMutation.isPending || inCart.quantity >= inCart.availableStock} onClick={() => stepMutation.mutate({ itemId: inCart.itemId, quantity: inCart.quantity + 1 })}><Plus /></button>
                        </div>
                      ) : (
                        <button className="add-button" type="button" disabled={!product.inStock || adding} onClick={() => add(product.id)} aria-label={`Add ${product.name} to cart`}>
                          <Plus size={17} aria-hidden="true" />
                          {adding ? "Adding…" : "Add"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {products.data && products.data.totalPages > 1 && (
          <nav className="pagination" aria-label="Product pages">
            <button className="button button--secondary" type="button" disabled={products.data.first} onClick={() => updateFilters({ page: page - 1 })}>Previous</button>
            <span>Page {page + 1} of {products.data.totalPages}</span>
            <button className="button button--secondary" type="button" disabled={products.data.last} onClick={() => updateFilters({ page: page + 1 })}>Next</button>
          </nav>
        )}
      </section>

      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
          <Link to="/cart">View cart</Link>
        </div>
      )}
    </>
  );
}
