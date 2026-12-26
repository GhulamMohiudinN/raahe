"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, quantity = 1) => {
        const items = get().items;
        const existing = items.find((item) => item.id === product.id);

        if (existing) {
          set({
            items: items.map((item) =>
              item.id === product.id
                ? { ...item, quantity: item.quantity + quantity }
                : item
            ),
          });
        } else {
          set({
            items: [
              ...items,
              {
                id: product.id,
                slug: product.slug,
                name: product.name,
                price: product.price,
                currency: product.currency,
                image: product.images?.front,
                quantity,
              },
            ],
          });
        }
      },

      removeItem: (id) => {
        set({ items: get().items.filter((item) => item.id !== id) });
      },

      increaseQuantity: (id) => {
        set({
          items: get().items.map((item) =>
            item.id === id ? { ...item, quantity: item.quantity + 1 } : item
          ),
        });
      },

      decreaseQuantity: (id) => {
        set({
          items: get()
            .items.map((item) =>
              item.id === id
                ? { ...item, quantity: Math.max(1, item.quantity - 1) }
                : item
            ),
        });
      },

      // Matches the cart to the current catalogue: drops products that were
      // deleted or sold out and applies new prices. Returns what changed.
      syncWithProducts: (products) => {
        const removed = [];
        const repriced = [];
        const items = get().items.flatMap((item) => {
          const product = products.find((p) => p.id === item.id);
          if (!product || product.soldOut) {
            removed.push(item.name);
            return [];
          }
          if (product.price !== item.price) repriced.push(product.name);
          return [
            {
              ...item,
              name: product.name,
              price: product.price,
              image: product.images.front,
            },
          ];
        });
        set({ items });
        return { removed, repriced };
      },

      clearCart: () => set({ items: [] }),

      totalItems: () =>
        get().items.reduce((sum, item) => sum + item.quantity, 0),

      totalPrice: () =>
        get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    }),
    {
      name: "raahe-cart-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
