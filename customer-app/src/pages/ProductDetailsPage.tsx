import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Minus, Plus, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  addToCart,
  getCart,
  getFrequentlyBoughtTogether,
  getProduct,
  getSimilarProducts,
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

  const productQuery = useQuery({
    queryKey: ["product", id],
    queryFn: () => getProduct(id),
    enabled: Number.isFinite(id),
  });

  const cart = useQuery({
    queryKey: ["cart"],
    queryFn: getCart,
    enabled: Boolean(user),
  });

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
    mutationFn: (pid: number) => addToCart(pid, 1),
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

  const handleAdd = (pid: number) => {
    if (!user) {
      navigate(`/login?returnTo=${encodeURIComponent(`/products/${id}`)}`);
      return;
    }
    void trackInteraction({ productId: pid, interactionType: "ADD_TO_CART" });
    addMutation.mutate(pid);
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
  const inCart = cart.data?.items.find((item) => item.productId === product.id);
  const discount =
    product.discountPercent ??
    (product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0);

  return (
    <section className="container page-section">
      <div className="breadcrumbs">
        <Link to="/"><ArrowLeft size={15} /> Back to store</Link>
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
            {product.unit && <span className="pdp-unit-pill">{product.unit}</span>}
            {product.inStock ? (
              <span className="pdp-stock-pill in-stock"><CheckCircle2 size={14} /> In Stock ({product.stock} available)</span>
            ) : (
              <span className="pdp-stock-pill out-of-stock">Out of Stock</span>
            )}
          </div>

          <h1 className="pdp-title">{product.name}</h1>

          <div className="pdp-price-box">
            <strong className="pdp-price">{formatMoney(product.price)}</strong>
            {product.mrp && product.mrp > product.price && (
              <>
                <span className="pdp-mrp">MRP {formatMoney(product.mrp)}</span>
                <span className="pdp-save">You save {formatMoney(product.mrp - product.price)}</span>
              </>
            )}
          </div>

          {product.description && (
            <p className="pdp-description">{product.description}</p>
          )}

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
                <Link to="/cart" className="button button--primary">Go to Cart</Link>
              </div>
            ) : (
              <button
                type="button"
                className="button button--primary pdp-add-btn"
                disabled={!product.inStock || addMutation.isPending}
                onClick={() => handleAdd(product.id)}
              >
                <Plus size={18} />
                {addMutation.isPending ? "Adding to cart…" : product.inStock ? "Add to Cart" : "Currently Out of Stock"}
              </button>
            )}
          </div>

          <div className="pdp-promises">
            <div>
              <Truck size={18} />
              <span>
                <strong>Fast Local Delivery</strong>
                <small>{store ? `Within ${store.deliveryRadiusKm} km · Free above ${formatMoney(store.freeDeliveryAbove)}` : "Direct from DRC Krishna Gen Store"}</small>
              </span>
            </div>
            <div>
              <ShieldCheck size={18} />
              <span>
                <strong>100% Authentic Kirana Quality</strong>
                <small>Freshly packed & verified before dispatch</small>
              </span>
            </div>
          </div>
        </div>
      </div>

      {!!fbtQuery.data?.length && (
        <section className="pdp-shelf">
          <div className="shelf-header">
            <h2><Sparkles size={20} /> Frequently Bought Together</h2>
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
                inCart={cart.data?.items.find((c) => c.productId === rec.productId)}
                adding={addMutation.isPending && addMutation.variables === rec.productId}
                stepping={stepMutation.isPending}
                onAdd={handleAdd}
                onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
              />
            ))}
          </div>
        </section>
      )}

      {!!similarQuery.data?.length && (
        <section className="pdp-shelf">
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
                inCart={cart.data?.items.find((c) => c.productId === rec.productId)}
                adding={addMutation.isPending && addMutation.variables === rec.productId}
                stepping={stepMutation.isPending}
                onAdd={handleAdd}
                onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
              />
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
