import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  IndianRupee,
  RotateCcw,
  ShoppingBasket,
  Sparkles,
  Truck,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  addFavorite,
  addToCart,
  getBuyAgain,
  getCart,
  getCategories,
  getFavorites,
  getPersonalizedRecommendations,
  getProducts,
  removeFavorite,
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

  const products = useQuery({
    queryKey: ["products", { query, categoryId, page }],
    queryFn: () => getProducts({ q: query, categoryId, page, size: 12 }),
  });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const cart = useQuery({ queryKey: ["cart"], queryFn: getCart, enabled: Boolean(user) });
  const favorites = useQuery({ queryKey: ["favorites"], queryFn: getFavorites, enabled: Boolean(user) });
  const recommendations = useQuery({
    queryKey: ["recommendations", Boolean(user)],
    queryFn: () => getPersonalizedRecommendations(4),
  });
  const buyAgain = useQuery({
    queryKey: ["buy-again"],
    queryFn: () => getBuyAgain(4),
    enabled: Boolean(user),
  });

  const addMutation = useMutation({
    mutationFn: ({ productId, variantId }: { productId: number; variantId?: number }) =>
      addToCart(productId, 1, variantId),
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
    mutationFn: ({ productId, isFav }: { productId: number; isFav: boolean }) =>
      isFav ? removeFavorite(productId) : addFavorite(productId),
    onSuccess: (data) => queryClient.setQueryData(["favorites"], data),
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

  const add = (productId: number, variantId?: number) => {
    if (!user) {
      navigate(`/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    void trackInteraction({ productId, interactionType: "ADD_TO_CART" });
    addMutation.mutate({ productId, variantId });
  };

  const handleFav = (productId: number, currentlyFav: boolean) => {
    if (!user) {
      navigate(`/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    toggleFavMutation.mutate({ productId, isFav: currentlyFav });
  };

  const favIds = new Set((favorites.data ?? []).map((f) => f.id));
  const selectedCategoryName = categories.data?.find((c) => c.id === categoryId)?.name;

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
              Fresh grains, dairy, snacks, and household essentials straight from our shelves
              with pack options, live stock, and transparent pricing.
            </p>
            {store && (
              <ul className="drc-hero-pills" aria-label="Delivery details">
                <li><Truck size={15} /> Within {store.deliveryRadiusKm} km</li>
                <li><IndianRupee size={15} /> Free delivery above {formatMoney(store.freeDeliveryAbove)}</li>
                <li><ShoppingBasket size={15} /> Min order {formatMoney(store.minOrderValue)}</li>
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
              <p className="aisle-note">Live shelf inventory · Save staples to your Monthly List.</p>
            </div>
          )}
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

        {!categoryId && !query && page === 0 && !!favorites.data?.length && (
          <div className="shelf-section">
            <div className="shelf-header">
              <h2><Heart size={20} style={{ color: "var(--chilli)" }} /> My Monthly List</h2>
              <Link to="/favorites" style={{ fontWeight: 700, color: "var(--blue)" }}>
                View all ({favorites.data.length})
              </Link>
            </div>
            <div className="drc-product-grid">
              {favorites.data.slice(0, 4).map((product) => (
                <ProductCard
                  key={`fav-${product.id}`}
                  product={product}
                  cartItems={cart.data?.items}
                  isFavorite
                  adding={addMutation.isPending && addMutation.variables?.productId === product.id}
                  stepping={stepMutation.isPending}
                  onAdd={add}
                  onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
                  onToggleFavorite={handleFav}
                />
              ))}
            </div>
          </div>
        )}

        {!categoryId && !query && page === 0 && !!recommendations.data?.length && (
          <div className="shelf-section">
            <div className="shelf-header">
              <h2><Sparkles size={20} style={{ color: "var(--blue)" }} /> Recommended For You</h2>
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
                  cartItems={cart.data?.items}
                  isFavorite={favIds.has(rec.productId)}
                  adding={addMutation.isPending && addMutation.variables?.productId === rec.productId}
                  stepping={stepMutation.isPending}
                  onAdd={add}
                  onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
                  onToggleFavorite={handleFav}
                />
              ))}
            </div>
          </div>
        )}

        {!categoryId && !query && page === 0 && !!buyAgain.data?.length && (
          <div className="shelf-section">
            <div className="shelf-header">
              <h2><RotateCcw size={20} style={{ color: "var(--leaf)" }} /> Buy Again</h2>
              <p>Reorder your everyday essentials</p>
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
                  cartItems={cart.data?.items}
                  isFavorite={favIds.has(item.productId)}
                  adding={addMutation.isPending && addMutation.variables?.productId === item.productId}
                  stepping={stepMutation.isPending}
                  onAdd={add}
                  onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
                  onToggleFavorite={handleFav}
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
                  cartItems={cart.data?.items}
                  isFavorite={favIds.has(product.id)}
                  adding={addMutation.isPending && addMutation.variables?.productId === product.id}
                  stepping={stepMutation.isPending}
                  onAdd={add}
                  onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
                  onToggleFavorite={handleFav}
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
