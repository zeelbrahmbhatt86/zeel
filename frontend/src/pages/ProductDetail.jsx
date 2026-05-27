import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ShoppingBag, ArrowLeft, ShieldCheck, Truck, Phone, Ruler } from "lucide-react";
import api from "../lib/api";
import { useCart } from "../context/CartContext";
import { toast } from "sonner";

const MIN_FT = 2;
const MAX_FT = 8;

const calcSqft = (lf, li, wf, wi) => {
  const L = Number(lf || 0) + Number(li || 0) / 12;
  const W = Number(wf || 0) + Number(wi || 0) / 12;
  return Math.round(L * W * 100) / 100;
};

const fmtDim = (lf, li, wf, wi) => `${lf}'${li || 0}" × ${wf}'${wi || 0}" (${calcSqft(lf, li, wf, wi)} sq ft)`;

const PRESETS = [
  { label: "Single  6 × 3", lf: 6, li: 0, wf: 3, wi: 0 },
  { label: "Diwan  6 × 4", lf: 6, li: 0, wf: 4, wi: 0 },
  { label: "Double  6 × 5", lf: 6, li: 0, wf: 5, wi: 0 },
  { label: "Queen  6 × 6", lf: 6, li: 0, wf: 6, wi: 0 },
  { label: "King  6.5 × 6", lf: 6, li: 6, wf: 6, wi: 0 },
];

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [lf, setLf] = useState(6);
  const [li, setLi] = useState(0);
  const [wf, setWf] = useState(5);
  const [wi, setWi] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    api.get(`/products/${id}`).then((r) => setProduct(r.data));
  }, [id]);

  const sqft = useMemo(() => calcSqft(lf, li, wf, wi), [lf, li, wf, wi]);
  const unitPrice = useMemo(() => Math.round(sqft * (product?.rate_per_sqft || 0)), [sqft, product]);
  const totalPrice = unitPrice * qty;

  const isValid = useMemo(() => {
    return (
      lf >= MIN_FT && lf <= MAX_FT &&
      wf >= MIN_FT && wf <= MAX_FT &&
      li >= 0 && li <= 11 && wi >= 0 && wi <= 11 &&
      sqft > 0
    );
  }, [lf, li, wf, wi, sqft]);

  if (!product) {
    return <div className="max-w-7xl mx-auto px-5 py-24 text-white/60" data-testid="product-loading">Loading…</div>;
  }

  const applyPreset = (p) => { setLf(p.lf); setLi(p.li); setWf(p.wf); setWi(p.wi); };

  const cartLine = () => ({
    product_id: product.product_id,
    name: product.name,
    variant: fmtDim(lf, li, wf, wi),
    price: unitPrice,
    sqft,
    rate_per_sqft: product.rate_per_sqft,
    dimensions: { length_ft: lf, length_in: li, width_ft: wf, width_in: wi },
    image: product.image,
    quantity: qty,
  });

  const onAdd = () => {
    if (!isValid) { toast.error("Please enter valid dimensions (2–8 ft per side)"); return; }
    addItem(cartLine());
    toast.success("Added to cart");
  };

  const onBuyNow = () => {
    if (!isValid) { toast.error("Please enter valid dimensions (2–8 ft per side)"); return; }
    addItem(cartLine());
    navigate("/checkout");
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-12" data-testid="product-detail">
      <Link to="/catalog" className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-[#D4AF37] mb-8" data-testid="back-to-catalog">
        <ArrowLeft size={14} /> Back to catalog
      </Link>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7">
          <div className="relative aspect-[5/4] overflow-hidden surface-card">
            {product.tag && (
              <span className="absolute top-5 left-5 z-10 bg-[#D4AF37] text-black text-[10px] tracking-widest uppercase px-3 py-1">
                {product.tag}
              </span>
            )}
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4 text-center">
            <div className="surface-card p-4"><div className="text-xs text-white/50 mb-1">Density</div><div className="font-display text-xl text-[#D4AF37]">{product.density}</div></div>
            <div className="surface-card p-4"><div className="text-xs text-white/50 mb-1">Thickness</div><div className="font-display text-xl text-[#D4AF37]">{product.thickness}</div></div>
            <div className="surface-card p-4"><div className="text-xs text-white/50 mb-1">Rate</div><div className="font-display text-xl text-[#D4AF37]">₹{product.rate_per_sqft}<span className="text-xs text-white/40">/sqft</span></div></div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="overline mb-3">{product.category}</div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl mb-3">{product.name}</h1>
          <div className="text-sm text-white/60 mb-6">₹{product.rate_per_sqft} per sq ft · custom-cut to your size</div>
          <p className="text-white/70 leading-relaxed mb-8">{product.description}</p>

          {/* Size builder */}
          <div className="surface-card p-6 mb-6" style={{ borderColor: 'rgba(212,175,55,0.3)' }} data-testid="size-builder">
            <div className="flex items-center gap-2 mb-4">
              <Ruler size={14} className="text-[#D4AF37]" />
              <div className="overline">Custom Size</div>
            </div>

            <div className="grid grid-cols-1 gap-4 mb-5">
              <div>
                <div className="text-xs text-white/60 mb-2">Length</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <input
                      type="number"
                      min={MIN_FT}
                      max={MAX_FT}
                      value={lf}
                      onChange={(e) => setLf(Math.max(MIN_FT, Math.min(MAX_FT, Number(e.target.value) || 0)))}
                      className="input-dark"
                      placeholder="ft"
                      data-testid="length-ft"
                    />
                    <div className="text-[10px] text-white/40 mt-1 text-center">feet (2–8)</div>
                  </div>
                  <div>
                    <input
                      type="number"
                      min={0}
                      max={11}
                      value={li}
                      onChange={(e) => setLi(Math.max(0, Math.min(11, Number(e.target.value) || 0)))}
                      className="input-dark"
                      placeholder="in"
                      data-testid="length-in"
                    />
                    <div className="text-[10px] text-white/40 mt-1 text-center">inches</div>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs text-white/60 mb-2">Width</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <input
                      type="number"
                      min={MIN_FT}
                      max={MAX_FT}
                      value={wf}
                      onChange={(e) => setWf(Math.max(MIN_FT, Math.min(MAX_FT, Number(e.target.value) || 0)))}
                      className="input-dark"
                      placeholder="ft"
                      data-testid="width-ft"
                    />
                    <div className="text-[10px] text-white/40 mt-1 text-center">feet (2–8)</div>
                  </div>
                  <div>
                    <input
                      type="number"
                      min={0}
                      max={11}
                      value={wi}
                      onChange={(e) => setWi(Math.max(0, Math.min(11, Number(e.target.value) || 0)))}
                      className="input-dark"
                      placeholder="in"
                      data-testid="width-in"
                    />
                    <div className="text-[10px] text-white/40 mt-1 text-center">inches</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-xs text-white/50 mb-3">Quick presets:</div>
            <div className="flex flex-wrap gap-2 mb-2">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="text-xs px-3 py-1.5 border border-white/15 hover:border-[#D4AF37] hover:text-[#D4AF37] transition"
                  data-testid={`preset-${p.label.split(" ")[0].toLowerCase()}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Price box */}
          <div className="surface-card p-6 mb-6" data-testid="price-box">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs text-white/60">Your Mattress</div>
              <div className="text-xs text-[#D4AF37]" data-testid="dim-summary">{fmtDim(lf, li, wf, wi)}</div>
            </div>
            <div className="flex items-end justify-between gap-3 border-t border-white/10 pt-4">
              <div>
                <div className="text-xs text-white/50">Unit price</div>
                <div className="text-2xl font-display" data-testid="unit-price">₹{unitPrice.toLocaleString()}</div>
                <div className="text-[10px] text-white/40">{sqft} sq ft × ₹{product.rate_per_sqft}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-white/50">Total ({qty} pcs)</div>
                <div className="text-3xl font-display text-[#D4AF37]" data-testid="product-price">₹{totalPrice.toLocaleString()}</div>
              </div>
            </div>
          </div>

          {/* Qty + actions */}
          <div className="mb-6 flex items-center gap-4">
            <div className="overline">Qty</div>
            <div className="flex items-center border border-white/15">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-4 py-2" data-testid="qty-decrease">−</button>
              <div className="px-4 min-w-[2.5rem] text-center" data-testid="qty-value">{qty}</div>
              <button onClick={() => setQty(qty + 1)} className="px-4 py-2" data-testid="qty-increase">+</button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mb-10">
            <button onClick={onAdd} className="btn-outline-gold" data-testid="add-to-cart-btn">
              <ShoppingBag size={16} /> Add to Cart
            </button>
            <button onClick={onBuyNow} className="btn-gold" data-testid="buy-now-btn">
              Buy Now — COD
            </button>
          </div>

          <div className="border-t border-white/10 pt-6 space-y-3 text-sm text-white/70">
            <div className="flex items-center gap-3"><ShieldCheck size={16} className="text-[#D4AF37]" /> 10-Year Warranty on Foam</div>
            <div className="flex items-center gap-3"><Truck size={16} className="text-[#D4AF37]" /> Free Delivery in Ahmedabad on orders ₹5,000+</div>
            <div className="flex items-center gap-3"><Phone size={16} className="text-[#D4AF37]" /> Bulk enquiry — Call 9737668832</div>
          </div>
        </div>
      </div>
    </div>
  );
}
