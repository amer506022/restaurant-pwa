// src/store/useStore.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── CART STORE ──────────────────────────────────────────────
export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      restaurantId: null,

      addItem: (item) => {
        const items = get().items;
        // Build unique key based on product + size + weight + addons
        const key = `${item.productId}-${item.size || ''}-${item.weight || ''}-${JSON.stringify(item.addons || [])}`;
        const existing = items.find(i => i.key === key);
        if (existing) {
          set({ items: items.map(i => i.key === key ? { ...i, quantity: i.quantity + item.quantity } : i) });
        } else {
          set({ items: [...items, { ...item, key, id: Date.now() }] });
        }
      },

      removeItem: (id) => set({ items: get().items.filter(i => i.id !== id) }),

      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id);
          return;
        }
        set({ items: get().items.map(i => i.id === id ? { ...i, quantity } : i) });
      },

      clearCart: () => set({ items: [] }),

      getTotal: () => get().items.reduce((sum, item) => {
        // Use pre-calculated totalPrice if available (set in ProductDetailPage)
        if (item.totalPrice) return sum + item.totalPrice;
        // Fallback calculation
        if (item.priceType === 'weight_gram') {
          const step = item.weightStep || 250;
          return sum + ((item.price / step) * (item.weight || step) * item.quantity);
        }
        if (item.priceType === 'weight_kg') {
          return sum + (item.price * ((item.weight || 1000) / 1000) * item.quantity);
        }
        return sum + (item.price * item.quantity);
      }, 0),

      getCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    { name: 'cart-storage' }
  )
);

// ─── CUSTOMER STORE ──────────────────────────────────────────
export const useCustomerStore = create(
  persist(
    (set, get) => ({
      name: '',
      phone: '',
      whatsapp: '',
      addresses: [],
      activeAddressIndex: 0,
      isVerified: false,

      setCustomer: (data) => set(data),

      addAddress: (address) => {
        const addresses = [...get().addresses];
        const existing = addresses.findIndex(a => a.type === address.type);
        if (existing >= 0) {
          addresses[existing] = address;
        } else {
          addresses.push(address);
        }
        set({ addresses, activeAddressIndex: addresses.length - 1 });
      },

      setActiveAddress: (index) => set({ activeAddressIndex: index }),

      getActiveAddress: () => {
        const { addresses, activeAddressIndex } = get();
        return addresses[activeAddressIndex] || null;
      },

      setVerified: (v) => set({ isVerified: v }),
      reset: () => set({ name: '', phone: '', whatsapp: '', addresses: [], isVerified: false }),
    }),
    { name: 'customer-storage' }
  )
);

// ─── APP STORE ───────────────────────────────────────────────
export const useAppStore = create(
  persist(
    (set) => ({
      theme: 'light', // 'light' | 'dark' | 'system'
      language: 'ar',  // 'ar' | 'en'
      restaurantId: 'default', // will be set from URL or config
      restaurant: null,
      settings: {},

      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setRestaurant: (restaurant) => set({ restaurant }),
      setSettings: (settings) => set({ settings }),
      setRestaurantId: (id) => set({ restaurantId: id }),
    }),
    { name: 'app-storage' }
  )
);

// ─── MENU STORE ───────────────────────────────────────────────
export const useMenuStore = create((set) => ({
  categories: [],
  products: [],
  activeCategoryId: null,
  searchQuery: '',

  setCategories: (categories) => set({ categories }),
  setProducts: (products) => set({ products }),
  setActiveCategory: (id) => set({ activeCategoryId: id }),
  setSearchQuery: (q) => set({ searchQuery: q }),

  getFilteredProducts: () => {
    // Computed in component
  },
}));
