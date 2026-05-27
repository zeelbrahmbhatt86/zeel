import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trash2, ArrowRight, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function Cart() {
  const { items, removeItem, updateQty, subtotal } = useCart();
  const navigate = useNavigate();
  const delivery = subtotal >= 5000 || subtotal === 0 ? 0 : 299;
  const total = subtotal + delivery;

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-24 text-center" data-testid="cart-empty">
        <ShoppingBag size={48} className="text-[#D4AF37] mx-auto mb-6 opacity-60" />
        <h1 className="font-display text-4xl mb-4">Your cart is quiet</h1>
        <p className="text-white/60 mb-8">Add a mattress, pillow, or cushion to begin.</p>
        <Link to="/catalog" className="btn-gold" data-testid="empty-cart-shop-cta">Browse Collection <ArrowRight size={16} /></Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16" data-testid="cart-page">
      <div className="overline mb-3">Review</div>
      <h1 className="font-display text-4xl sm:text-5xl mb-12">Your selection</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-4">
          {items.map((it) => (
            <div
              key={`${it.product_id}-${it.variant || ""}`}
              className="surface-card p-4 flex gap-5 items-center"
              data-testid={`cart-item-${it.product_id}`}
            >
              <img src={it.image} alt={it.name} className="w-24 h-24 object-cover" />
              <div className="flex-1 min-w-0">
                <div className="font-display text-xl truncate">{it.name}</div>
                {it.variant && <div className="text-xs text-white/50 mt-1">{it.variant}</div>}
                <div className="text-[#D4AF37] mt-2">₹{it.price.toLocaleString()}</div>
              </div>
              <div className="flex flex-col items-end gap-3">
                <div className="flex items-center border border-white/15">
                  <button onClick={() => updateQty(it.product_id, it.variant, it.quantity - 1)} className="px-3 py-1">−</button>
                  <div className="px-3 text-sm">{it.quantity}</div>
                  <button onClick={() => updateQty(it.product_id, it.variant, it.quantity + 1)} className="px-3 py-1">+</button>
                </div>
                <button
                  onClick={() => removeItem(it.product_id, it.variant)}
                  className="text-xs text-white/50 hover:text-red-400 flex items-center gap-1"
                  data-testid={`remove-${it.product_id}`}
                >
                  <Trash2 size={12} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="lg:col-span-4">
          <div className="surface-card p-8 sticky top-28" data-testid="cart-summary">
            <div className="overline mb-4">Order Summary</div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-white/60">Subtotal</span><span data-testid="cart-subtotal">₹{subtotal.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-white/60">Delivery</span><span>{delivery === 0 ? "Free" : `₹${delivery}`}</span></div>
              <div className="border-t border-white/10 pt-3 flex justify-between text-lg">
                <span className="font-display">Total</span><span className="text-[#D4AF37]" data-testid="cart-total">₹{total.toLocaleString()}</span>
              </div>
            </div>
            <button onClick={() => navigate("/checkout")} className="btn-gold w-full justify-center mt-6" data-testid="checkout-cta">
              Proceed to Checkout <ArrowRight size={16} />
            </button>
            <div className="text-xs text-white/40 text-center mt-4">Cash on Delivery only · No advance payment</div>
          </div>
        </div>
      </div>
    </div>
  );
}
