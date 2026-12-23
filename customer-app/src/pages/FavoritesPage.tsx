import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { addToCart, getCart, getFavorites, removeFavorite, updateCartItem } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { ProductCard } from "../components/ProductCard";

export function FavoritesPage() {
  const queryClient = useQueryClient();
  const favorites = useQuery({ queryKey: ["favorites"], queryFn: getFavorites });
  const cart = useQuery({ queryKey: ["cart"], queryFn: getCart });

  const addMutation = useMutation({
    mutationFn: ({ productId, variantId }: { productId: number; variantId?: number }) =>
      addToCart(productId, 1, variantId),
    onSuccess: (data) => queryClient.setQueryData(["cart"], data),
  });

  const stepMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) =>
      updateCartItem(itemId, quantity),
    onSuccess: (data) => queryClient.setQueryData(["cart"], data),
  });

  const removeFavMutation = useMutation({
    mutationFn: (productId: number) => removeFavorite(productId),
    onSuccess: (data) => queryClient.setQueryData(["favorites"], data),
  });

  if (favorites.isPending) {
    return (
      <div className="container page-section">
        <LoadingState label="Loading your monthly list…" />
      </div>
    );
  }
  if (favorites.isError) {
    return (
      <div className="container page-section">
        <ErrorState message={favorites.error.message} retry={() => void favorites.refetch()} />
      </div>
    );
  }

  return (
    <section className="container page-section">
      <div className="page-heading">
        <div>
          <h1><Heart size={24} style={{ verticalAlign: "middle", marginRight: 8, color: "var(--chilli)" }} /> My Monthly List</h1>
          <p>Your saved household staples for quick restocking.</p>
        </div>
        <Link className="button button--secondary" to="/">
          Browse Store
        </Link>
      </div>

      {!favorites.data.length ? (
        <>
          <EmptyState
            title="Your monthly list is empty"
            message="Tap the heart icon on any product to save it here for quick monthly shopping."
          />
          <div className="center-actions">
            <Link className="button button--primary" to="/">
              Explore groceries
            </Link>
          </div>
        </>
      ) : (
        <div className="drc-product-grid">
          {favorites.data.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              cartItems={cart.data?.items}
              isFavorite
              adding={addMutation.isPending && addMutation.variables?.productId === product.id}
              stepping={stepMutation.isPending}
              onAdd={(productId, variantId) => addMutation.mutate({ productId, variantId })}
              onStep={(itemId, quantity) => stepMutation.mutate({ itemId, quantity })}
              onToggleFavorite={(productId) => removeFavMutation.mutate(productId)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
