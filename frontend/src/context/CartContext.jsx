import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const CART_STORAGE_KEY = "instamed_cart";

const EMPTY_CART = { shop: null, items: [] };

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return EMPTY_CART;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items)) return parsed;
  } catch {
    // Ignore corrupt storage
  }
  return EMPTY_CART;
}

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState(loadCart);
  const [isOpen, setIsOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState(null); // { shop, item }

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  const applyAddItem = useCallback((shop, item) => {
    setCart((prev) => {
      const sameShop = prev.shop && prev.shop.id === shop.id;
      const baseItems = sameShop ? prev.items : [];
      const existing = baseItems.find((i) => i.medicine_id === item.medicine_id);

      let nextItems;
      if (existing) {
        const nextQty = Math.min(item.maxAvailable, existing.quantity + 1);
        nextItems = baseItems.map((i) =>
          i.medicine_id === item.medicine_id
            ? { ...i, quantity: nextQty, maxAvailable: item.maxAvailable }
            : i
        );
      } else {
        nextItems = [
          ...baseItems,
          {
            medicine_id: item.medicine_id,
            name: item.name,
            strength: item.strength,
            medicine_type: item.medicine_type,
            quantity: 1,
            maxAvailable: item.maxAvailable,
          },
        ];
      }

      return {
        shop: {
          id: shop.id,
          name: shop.name,
          address: shop.address,
          phone: shop.phone,
        },
        items: nextItems,
      };
    });
  }, []);

  const addItem = useCallback(
    (shop, item) => {
      if (item.maxAvailable <= 0) return;
      if (cart.shop && cart.shop.id !== shop.id && cart.items.length > 0) {
        setPendingSwitch({ shop, item });
        return;
      }
      applyAddItem(shop, item);
    },
    [cart.shop, cart.items.length, applyAddItem]
  );

  const confirmSwitchShop = useCallback(() => {
    if (!pendingSwitch) return;
    setCart(EMPTY_CART);
    applyAddItem(pendingSwitch.shop, pendingSwitch.item);
    setPendingSwitch(null);
    setIsOpen(true);
  }, [pendingSwitch, applyAddItem]);

  const cancelSwitchShop = useCallback(() => {
    setPendingSwitch(null);
  }, []);

  const updateQuantity = useCallback((medicineId, nextQty) => {
    setCart((prev) => {
      if (nextQty <= 0) {
        const filtered = prev.items.filter((i) => i.medicine_id !== medicineId);
        return filtered.length === 0 ? EMPTY_CART : { ...prev, items: filtered };
      }
      return {
        ...prev,
        items: prev.items.map((i) =>
          i.medicine_id === medicineId
            ? { ...i, quantity: Math.min(i.maxAvailable, nextQty) }
            : i
        ),
      };
    });
  }, []);

  const removeItem = useCallback((medicineId) => {
    setCart((prev) => {
      const filtered = prev.items.filter((i) => i.medicine_id !== medicineId);
      return filtered.length === 0 ? EMPTY_CART : { ...prev, items: filtered };
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart(EMPTY_CART);
  }, []);

  const getItemQuantity = useCallback(
    (shopId, medicineId) => {
      if (!cart.shop || cart.shop.id !== shopId) return 0;
      return cart.items.find((i) => i.medicine_id === medicineId)?.quantity || 0;
    },
    [cart]
  );

  const totalUnits = useMemo(
    () => cart.items.reduce((sum, i) => sum + i.quantity, 0),
    [cart.items]
  );

  const value = useMemo(
    () => ({
      cart,
      totalUnits,
      isOpen,
      setIsOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      getItemQuantity,
      pendingSwitch,
      confirmSwitchShop,
      cancelSwitchShop,
    }),
    [
      cart,
      totalUnits,
      isOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      getItemQuantity,
      pendingSwitch,
      confirmSwitchShop,
      cancelSwitchShop,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside <CartProvider>");
  }
  return ctx;
}
