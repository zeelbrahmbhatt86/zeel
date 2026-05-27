import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Check, BadgePercent, Lock } from "lucide-react";
import api from "../lib/api";
import { useCart } from "../context/CartContext";
import { toast } from "sonner";

export default function Checkout() {
  const navigate = useNavigate();
  const { items, subtotal, referralCode, setReferralCode, clear } = useCart();
  const [form, setForm] = useState({
    name: "", phone: "", email: "", address: "", city: "Ahmedabad", pincode: "", notes: ""
  });
  const [refInput, setRefInput] = useState(referralCode || "");
  const [refStatus, setRefStatus] = useState(referralCode ? "valid" : null);
  const [refPartner, setRefPartner] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(null);

  const delivery = subtotal >= 5000 || subtotal === 0 ? 0 : 299;
  const total = subtotal + delivery;

  if (items.length === 0 && !placed) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-24 text-center" data-testid="checkout-empty">
        <h1 className="font-display text-3xl mb-4">Nothing to check out</h1>
        <Link to="/catalog" className="btn-gold">Browse Collection</Link>
      </div>
    );
  }

  const onChange = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const verifyReferral = async () => {
    const code = refInput.trim().toUpperCase();
    if (!code) {
      setRefStatus(null);
      setRefPartner(null);
      setReferralCode("");
      return;
    }
    try {
      const r = await api.get(`/referral/${code}`);
      setRefStatus("valid");
      setRefPartner(r.data.partner_name);
      setReferralCode(code);
      toast.success(`Referral applied — ${r.data.partner_name}`);
    } catch (e) {
      setRefStatus("invalid");
      setRefPartner(null);
      toast.error("Invalid referral code");
    }
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.address || !form.pincode) {
      toast.error("Please fill all required fields");
      return;
    }
    setPlacing(true);
    try {
      const payload = {
        items: items.map((it) => ({
          product_id: it.product_id,
          name: it.name,
          variant: it.variant || null,
          price: it.price,
          quantity: it.quantity,
          image: it.image || null,
        })),
        customer: form,
        referral_code: refStatus === "valid" ? refInput.trim().toUpperCase() : null,
      };
      const r = await api.post("/orders", payload);
      setPlaced(r.data);
      clear();
      setReferralCode("");
    } catch (e) {
      toast.error("Could not place order. Try again.");
    } finally {
      setPlacing(false);
    }
  };

  if (placed) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-24 text-center" data-testid="order-success">
        <div className="w-16 h-16 mx-auto bg-[#D4AF37] text-black flex items-center justify-center mb-8">
          <Check size={28} />
        </div>
        <div className="overline mb-3">Order Confirmed</div>
        <h1 className="font-display text-4xl mb-4">Thank you, {placed.customer.name.split(" ")[0]}.</h1>
        <p className="text-white/65 mb-8">
          Order <span className="text-[#D4AF37]" data-testid="order-id">#{placed.order_id}</span> placed. We'll call you on {placed.customer.phone} to confirm.
        </p>
        <div className="surface-card p-6 text-left mb-8">
          <div className="text-sm text-white/60 mb-2">Total payable on delivery</div>
          <div className="text-3xl font-display text-[#D4AF37]">₹{placed.total.toLocaleString()}</div>
          {placed.referral_code && (
            <div className="text-xs text-white/50 mt-3">Referred by partner code: <span className="text-[#D4AF37]">{placed.referral_code}</span></div>
          )}
        </div>
        <Link to="/" className="btn-outline-gold">Back to Home</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16" data-testid="checkout-page">
      <div className="overline mb-3">Cash on Delivery</div>
      <h1 className="font-display text-4xl sm:text-5xl mb-10">Confirm your order</h1>
      <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-8">
          <section className="surface-card p-6 lg:p-8">
            <div className="overline mb-4">Delivery Details</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input className="input-dark" placeholder="Full Name *" required value={form.name} onChange={onChange("name")} data-testid="checkout-name" />
              <input className="input-dark" placeholder="Phone Number *" required value={form.phone} onChange={onChange("phone")} data-testid="checkout-phone" />
              <input className="input-dark sm:col-span-2" placeholder="Email (optional)" value={form.email} onChange={onChange("email")} data-testid="checkout-email" />
              <textarea className="input-dark sm:col-span-2" placeholder="Full Address *" required rows="3" value={form.address} onChange={onChange("address")} data-testid="checkout-address" />
              <input className="input-dark" placeholder="City" value={form.city} onChange={onChange("city")} data-testid="checkout-city" />
              <input className="input-dark" placeholder="Pincode *" required value={form.pincode} onChange={onChange("pincode")} data-testid="checkout-pincode" />
              <textarea className="input-dark sm:col-span-2" placeholder="Order notes (optional)" rows="2" value={form.notes} onChange={onChange("notes")} data-testid="checkout-notes" />
            </div>
          </section>

          <section className="surface-card p-6 lg:p-8">
            <div className="flex items-center gap-2 mb-4">
              <BadgePercent size={16} className="text-[#D4AF37]" />
              <div className="overline">Referral Code (optional)</div>
            </div>
            <div className="flex gap-3">
              <input
                className="input-dark"
                placeholder="Enter partner code"
                value={refInput}
                onChange={(e) => { setRefInput(e.target.value.toUpperCase()); setRefStatus(null); }}
                data-testid="referral-input"
              />
              <button type="button" onClick={verifyReferral} className="btn-outline-gold whitespace-nowrap" data-testid="apply-referral-btn">
                Apply
              </button>
            </div>
            {refStatus === "valid" && (
              <div className="text-xs text-emerald-400 mt-3" data-testid="referral-valid">✓ Applied — referred by {refPartner}</div>
            )}
            {refStatus === "invalid" && (
              <div className="text-xs text-red-400 mt-3" data-testid="referral-invalid">Invalid code. Order will be placed without referral.</div>
            )}
          </section>

          <section className="surface-card p-6 lg:p-8" data-testid="payment-section">
            <div className="overline mb-3">Payment Method</div>
            <label className="flex items-center gap-3 p-4 border border-[#D4AF37]/40 bg-[#D4AF37]/5 cursor-pointer">
              <div className="w-4 h-4 rounded-full border-2 border-[#D4AF37] flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-[#D4AF37]" />
              </div>
              <div className="flex-1">
                <div className="font-medium">Cash on Delivery</div>
                <div className="text-xs text-white/50">Pay in cash when your order arrives. No advance payment required.</div>
              </div>
              <Lock size={14} className="text-[#D4AF37]" />
            </label>
          </section>
        </div>

        <div className="lg:col-span-5">
          <div className="surface-card p-6 lg:p-8 sticky top-28" data-testid="checkout-summary">
            <div className="overline mb-4">Order Summary</div>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-2 mb-4">
              {items.map((it) => (
                <div key={`${it.product_id}-${it.variant || ""}`} className="flex gap-3 text-sm">
                  <img src={it.image} alt="" className="w-14 h-14 object-cover" />
                  <div className="flex-1 min-w-0">
                    <div className="truncate">{it.name}</div>
                    <div className="text-xs text-white/50">{it.variant} · Qty {it.quantity}</div>
                  </div>
                  <div className="text-[#D4AF37] text-sm whitespace-nowrap">₹{(it.price * it.quantity).toLocaleString()}</div>
                </div>
              ))}
            </div>
            <div className="border-t border-white/10 pt-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-white/60">Subtotal</span><span>₹{subtotal.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-white/60">Delivery</span><span>{delivery === 0 ? "Free" : `₹${delivery}`}</span></div>
              <div className="flex justify-between text-lg pt-2 border-t border-white/10">
                <span className="font-display">Total</span><span className="text-[#D4AF37]" data-testid="checkout-total">₹{total.toLocaleString()}</span>
              </div>
            </div>
            <button type="submit" disabled={placing} className="btn-gold w-full justify-center mt-6" data-testid="place-order-btn">
              {placing ? "Placing…" : "Place Order — Pay on Delivery"}
            </button>
            <div className="text-xs text-white/40 text-center mt-4">We'll call to confirm before dispatch.</div>
          </div>
        </div>
      </form>
    </div>
  );
}
