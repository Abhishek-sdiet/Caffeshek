import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface CartItem {
  menuItemId: string;
  menuItemName: string;
  qty: number;
  price: number;
  addons?: string[];
  notes?: string;
  image?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'qty'> & { qty?: number }) => void;
  removeItem: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, qty: number) => void;
  clearCart: () => void;
  subtotal: number;
  tax: number;
  serviceFee: number;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const TAX_RATE = 0.08;
const SERVICE_FEE_RATE = 0.05;

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  // Load from local storage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("stitch_cart");
      if (saved) {
        setItems(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load cart", e);
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem("stitch_cart", JSON.stringify(items));
  }, [items]);

  const addItem = (newItem: Omit<CartItem, 'qty'> & { qty?: number }) => {
    sessionStorage.removeItem("stitch_hide_cart");
    setItems((current) => {
      const existing = current.find((i) => i.menuItemId === newItem.menuItemId);
      if (existing) {
        return current.map((i) =>
          i.menuItemId === newItem.menuItemId
            ? { ...i, qty: i.qty + (newItem.qty || 1) }
            : i
        );
      }
      return [...current, { ...newItem, qty: newItem.qty || 1 }];
    });
  };

  const removeItem = (menuItemId: string) => {
    setItems((current) => current.filter((i) => i.menuItemId !== menuItemId));
  };

  const updateQuantity = (menuItemId: string, qty: number) => {
    if (qty <= 0) {
      removeItem(menuItemId);
      return;
    }
    setItems((current) =>
      current.map((i) => (i.menuItemId === menuItemId ? { ...i, qty } : i))
    );
  };

  const clearCart = () => {
    setItems([]);
    localStorage.removeItem("stitch_cart");
  };

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = subtotal * TAX_RATE;
  const serviceFee = subtotal * SERVICE_FEE_RATE;
  const total = subtotal + tax + serviceFee;

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        subtotal,
        tax,
        serviceFee,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
