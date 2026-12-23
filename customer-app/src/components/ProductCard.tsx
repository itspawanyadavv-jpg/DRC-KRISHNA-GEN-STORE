import { Heart, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../lib/api";
import { formatMoney } from "../lib/format";
import type { CartItem, ProductVariant } from "../types";

export interface ProductCardData {
  id: number;
  name: string;
  price: number;
  mrp?: number | null;
  discountPercent?: number;
  inStock: boolean;
  stock?: number;
  imageUrl?: string | null;
  categoryName?: string | null;
  unit?: string | null;
  badge?: string | null;
  variants?: ProductVariant[];
}

interface ProductCardProps {
  product: ProductCardData;
  cartItems?: CartItem[];
  isFavorite?: boolean;
  adding?: boolean;
  stepping?: boolean;
  onAdd: (productId: number, variantId?: number) => void;
  onStep: (itemId: number, quantity: number) => void;
  onToggleFavorite?: (productId: number, currentlyFav: boolean) => void;
}

export function ProductCard({
  product,
  cartItems = [],
  isFavorite = false,
  adding,
  stepping,
  onAdd,
  onStep,
  onToggleFavorite,
}: ProductCardProps) {
  const variants = product.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState<number | undefined>(
    variants[0]?.id,
  );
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

  const inCart = cartItems.find(
    (c) => c.productId === product.id && (c.variantId ?? undefined) === activeVariant?.id,
  );

  return (
    <article className={activeInStock ? "drc-card" : "drc-card is-out"}>
      <div className="drc-card-media-wrap">
        <Link to={`/products/${product.id}`} className="drc-card-media">
          {discount > 0 && <span className="drc-discount-badge">{discount}% OFF</span>}
          {product.badge && <span className="drc-reason-badge">{product.badge}</span>}
          {product.imageUrl ? (
            <img src={resolveMediaUrl(product.imageUrl)} alt={product.name} loading="lazy" />
          ) : (
            <span className="drc-card-initial">{product.name.charAt(0).toUpperCase()}</span>
          )}
          {!activeInStock && <span className="drc-oos-overlay">Out of stock</span>}
        </Link>
        {onToggleFavorite && (
          <button
            type="button"
            className={isFavorite ? "drc-fav-btn is-fav" : "drc-fav-btn"}
            aria-label={isFavorite ? `Remove ${product.name} from My Monthly List` : `Save ${product.name} to My Monthly List`}
            onClick={() => onToggleFavorite(product.id, isFavorite)}
          >
            <Heart size={16} fill={isFavorite ? "currentColor" : "none"} />
          </button>
        )}
      </div>

      <div className="drc-card-body">
        <div className="drc-card-meta-row">
          <span className="drc-card-cat">{product.categoryName ?? "Grocery"}</span>
          {(activeVariant?.label || product.unit) && (
            <span className="drc-card-unit">{activeVariant?.label ?? product.unit}</span>
          )}
        </div>

        <Link to={`/products/${product.id}`} className="drc-card-title">
          {product.name}
        </Link>

        {variants.length > 0 && (
          <div className="drc-variant-row" role="group" aria-label="Pack sizes">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                className={v.id === activeVariant?.id ? "drc-variant-pill is-selected" : "drc-variant-pill"}
                onClick={() => setSelectedVariantId(v.id)}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}

        {activeStock !== undefined && activeStock > 0 && activeStock <= 5 && (
          <span className="drc-low-stock">Only {activeStock} left</span>
        )}

        <div className="drc-card-footer">
          <div className="drc-price-block">
            <strong className="drc-price">{formatMoney(activePrice)}</strong>
            {activeMrp && activeMrp > activePrice && (
              <span className="drc-mrp">{formatMoney(activeMrp)}</span>
            )}
          </div>

          {inCart ? (
            <div className="quantity-control drc-stepper" role="group" aria-label={`Quantity for ${product.name}`}>
              <button
                type="button"
                aria-label={`Remove one ${product.name}`}
                disabled={stepping}
                onClick={() => onStep(inCart.itemId, inCart.quantity - 1)}
              >
                <Minus size={14} />
              </button>
              <span>{inCart.quantity}</span>
              <button
                type="button"
                aria-label={`Add one more ${product.name}`}
                disabled={stepping || inCart.quantity >= inCart.availableStock}
                onClick={() => onStep(inCart.itemId, inCart.quantity + 1)}
              >
                <Plus size={14} />
              </button>
            </div>
          ) : (
            <button
              className="drc-add-btn"
              type="button"
              disabled={!activeInStock || adding}
              onClick={() => onAdd(product.id, activeVariant?.id)}
            >
              {adding ? "…" : !activeInStock ? "Sold out" : "ADD"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
