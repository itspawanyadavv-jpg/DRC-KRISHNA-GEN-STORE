import React, { createContext, useContext, useEffect, useState } from "react";
import { Cart } from "../types";
import { cartApi } from "../api/cartApi";
import { useAuth } from "./AuthContext";

interface CartContextType {
  cart: Cart | null;
  itemCount: number;
  isLoading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, quantity?: number, variantId?: number) => Promise<void>;
  updateQuantity: (itemId: number, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role, activeRole } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const isCustomerMode = user && (activeRole === "CUSTOMER" || (!activeRole && role === "CUSTOMER"));

  async function refreshCart() {
    if (!isCustomerMode) {
      setCart(null);
      return;
    }
    try {
      setIsLoading(true);
      const data = await cartApi.getCart();
      setCart(data);
    } catch (e) {
      console.log("Could not fetch cart:", e);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (isCustomerMode) {
      refreshCart();
    } else {
      setCart(null);
    }
  }, [isCustomerMode]);

  async function addToCart(productId: number, quantity = 1, variantId?: number) {
    const updated = await cartApi.addToCart(productId, quantity, variantId);
    setCart(updated);
  }

  async function updateQuantity(itemId: number, quantity: number) {
    const updated = await cartApi.updateCartItem(itemId, quantity);
    setCart(updated);
  }

  async function clearCart() {
    const updated = await cartApi.clearCart();
    setCart(updated);
  }

  const itemCount =
    cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        isLoading,
        refreshCart,
        addToCart,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
