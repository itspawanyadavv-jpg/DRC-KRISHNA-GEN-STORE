import { Minus, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../lib/api";
import { formatMoney } from "../lib/format";
import type { CartItem } from "../types";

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
}

interface ProductCardProps {
  product: ProductCardData;
  inCart?: CartItem;
  adding?: boolean;
  stepping?: boolean;
  onAdd: (productId: number) => void;
  onStep: (itemId: number, quantity: number) => void;
}

export function ProductCard({
  product,
  inCart,
  adding,
  stepping,
  onAdd,
  onStep,
}: ProductCardProps) {
  const discount =
    product.discountPercent ??
    (product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0);

  return (
    <article className="drc-card">
      <Link to={`/products/${product.id}`} className="drc-card-media">
        {discount > 0 && <span className="drc-discount-badge">{discount}% OFF</span>}
        {product.badge && <span className="drc-reason-badge">{product.badge}</span>}
        {product.imageUrl ? (
          <img src={resolveMediaUrl(product.imageUrl)} alt={product.name} loading="lazy" />
        ) : (
          <span className="drc-card-initial">{product.name.charAt(0).toUpperCase()}</span>
        )}
        {!product.inStock && <span className="drc-oos-overlay">Out of stock</span>}
      </Link>

      <div className="drc-card-body">
        <div className="drc-card-meta-row">
          <span className="drc-card-cat">{product.categoryName ?? "Grocery"}</span>
          {product.unit && <span className="drc-card-unit">{product.unit}</span>}
        </div>

        <Link to={`/products/${product.id}`} className="drc-card-title">
          {product.name}
        </Link>

        {product.stock !== undefined && product.stock > 0 && product.stock <= 5 && (
          <span className="drc-low-stock">Only {product.stock} left</span>
        )}

        <div className="drc-card-footer">
          <div className="drc-price-block">
            <strong className="drc-price">{formatMoney(product.price)}</strong>
            {product.mrp && product.mrp > product.price && (
              <span className="drc-mrp">{formatMoney(product.mrp)}</span>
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
              disabled={!product.inStock || adding}
              onClick={() => onAdd(product.id)}
            >
              {adding ? "…" : !product.inStock ? "Sold out" : "ADD"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
