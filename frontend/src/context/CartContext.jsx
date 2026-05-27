import React, { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "mfk_cart_v1";
const REF_KEY = "mfk_ref_code";

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  });
  const [referralCode, setReferralCode] = useState(() => localStorage.getItem(REF_KEY) || "");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (referralCode) localStorage.setItem(REF_KEY, referralCode);
    else localStorage.removeItem(REF_KEY);
  }, [referralCode]);

  // capture ?ref=CODE from URL on first load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) setReferralCode(ref.toUpperCase());
  }, []);

  const addItem = (item) => {
    setItems((prev) => {
      const key = `${item.product_id}__${item.variant || ""}`;
      const existing = prev.find((p) => `${p.product_id}__${p.variant || ""}` === key);
      if (existing) {
        return prev.map((p) =>
          `${p.product_id}__${p.variant || ""}` === key
            ? { ...p, quantity: p.quantity + (item.quantity || 1) }
            : p
        );
      }
      return [...prev, { ...item, quantity: item.quantity || 1 }];
    });
  };

  const removeItem = (product_id, variant) => {
    setItems((prev) => prev.filter((p) => !(p.product_id === product_id && (p.variant || "") === (variant || ""))));
  };

  const updateQty = (product_id, variant, qty) => {
    setItems((prev) =>
      prev.map((p) =>
        p.product_id === product_id && (p.variant || "") === (variant || "")
          ? { ...p, quantity: Math.max(1, qty) }
          : p
      )
    );
  };

  const clear = () => setItems([]);

  const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
  const count = items.reduce((s, it) => s + it.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQty, clear, subtotal, count, referralCode, setReferralCode }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
