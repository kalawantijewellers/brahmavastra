"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartMeta = {
  name: string; slug: string; image: string; color: string; size: string;
  unitPrice: number; regularPrice: number; maxQty: number;
};
export type CartItem = { variantId: string; quantity: number; meta: CartMeta };

type CartApi = {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (variantId: string, meta: CartMeta, quantity?: number) => void;
  setQty: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  wishlist: string[];
  toggleWishlist: (variantId: string) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
};

const CartContext = createContext<CartApi | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem("bv_cart") ?? "[]"));
      setWishlist(JSON.parse(localStorage.getItem("bv_wishlist") ?? "[]"));
    } catch {}
    setHydrated(true);
  }, []);
  useEffect(() => { if (hydrated) localStorage.setItem("bv_cart", JSON.stringify(items)); }, [items, hydrated]);
  useEffect(() => { if (hydrated) localStorage.setItem("bv_wishlist", JSON.stringify(wishlist)); }, [wishlist, hydrated]);

  const api = useMemo<CartApi>(() => ({
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    subtotal: items.reduce((s, i) => s + i.quantity * i.meta.unitPrice, 0),
    add: (variantId, meta, quantity = 1) => {
      setItems(prev => {
        const existing = prev.find(i => i.variantId === variantId);
        if (existing) {
          return prev.map(i =>
            i.variantId === variantId
              ? { ...i, quantity: Math.min(i.quantity + quantity, meta.maxQty), meta }
              : i
          );
        }
        return [...prev, { variantId, quantity: Math.min(quantity, meta.maxQty), meta }];
      });
      setDrawerOpen(true);
    },
    setQty: (variantId, quantity) =>
      setItems(prev =>
        quantity <= 0
          ? prev.filter(i => i.variantId !== variantId)
          : prev.map(i => (i.variantId === variantId ? { ...i, quantity: Math.min(quantity, i.meta.maxQty) } : i))
      ),
    remove: variantId => setItems(prev => prev.filter(i => i.variantId !== variantId)),
    clear: () => setItems([]),
    wishlist,
    toggleWishlist: variantId =>
      setWishlist(prev => (prev.includes(variantId) ? prev.filter(v => v !== variantId) : [...prev, variantId])),
    drawerOpen,
    setDrawerOpen,
  }), [items, wishlist, drawerOpen]);

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
