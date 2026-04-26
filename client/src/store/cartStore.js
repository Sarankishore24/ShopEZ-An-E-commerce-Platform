import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { cartAPI } from '../api';

const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],         // for logged-in users this comes from DB
      guestItems: [],    // localStorage guest cart
      coupon: null,
      couponDiscount: 0,
      isOpen: false,     // cart drawer
      isLoading: false,

      // === Cart Drawer ===
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),

      // === Guest Cart (unauthenticated) ===
      addGuestItem: (product, quantity = 1, selectedVariants = []) => {
        const price = product.discountPrice || product.price;
        set((state) => {
          const existing = state.guestItems.findIndex(
            (i) => i.productId === product._id &&
              JSON.stringify(i.selectedVariants) === JSON.stringify(selectedVariants)
          );
          if (existing > -1) {
            const updated = [...state.guestItems];
            updated[existing].quantity += quantity;
            return { guestItems: updated };
          }
          return {
            guestItems: [...state.guestItems, {
              productId: product._id, title: product.title,
              price, image: product.images?.[0]?.url, quantity, selectedVariants,
              brand: product.brand, slug: product.slug,
            }],
          };
        });
      },

      removeGuestItem: (productId) =>
        set((s) => ({ guestItems: s.guestItems.filter((i) => i.productId !== productId) })),

      updateGuestItem: (productId, quantity) =>
        set((s) => ({ guestItems: s.guestItems.map((i) => i.productId === productId ? { ...i, quantity } : i) })),

      clearGuestCart: () => set({ guestItems: [] }),

      getGuestTotal: () => {
        const { guestItems } = get();
        return guestItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
      },

      getGuestCount: () => {
        const { guestItems } = get();
        return guestItems.reduce((sum, i) => sum + i.quantity, 0);
      },

      // === Server Cart (authenticated) ===
      setCart: (cartData) => set({
        items: cartData.items || [],
        coupon: cartData.coupon || null,
        couponDiscount: cartData.couponDiscount || 0,
      }),

      getTotal: () => {
        const { items, couponDiscount } = get();
        const sub = items.reduce((sum, i) => sum + (i.price || 0) * i.quantity, 0);
        return Math.max(0, sub - couponDiscount);
      },

      getSubtotal: () => {
        const { items } = get();
        return items.reduce((sum, i) => sum + (i.price || 0) * i.quantity, 0);
      },

      getItemCount: () => {
        const { items } = get();
        return items.reduce((sum, i) => sum + i.quantity, 0);
      },

      clearCart: () => set({ items: [], coupon: null, couponDiscount: 0 }),
    }),
    {
      name: 'shopez-cart',
      partialize: (state) => ({ guestItems: state.guestItems }),
    }
  )
);

export default useCartStore;
