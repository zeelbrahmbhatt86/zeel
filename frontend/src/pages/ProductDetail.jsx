import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ShoppingBag, ArrowLeft, ShieldCheck, Truck, Phone } from "lucide-react";
import api from "../lib/api";
import { useCart } from "../context/CartContext";
import { toast } from "sonner";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [size, setSize] = useState(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    api.get(`/products/${id}`).then((r) => {
      setProduct(r.data);
      setSize(r.data.sizes[0]);
    });
  }, [id]);

  if (!product) return <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 text-white/60" data-testid="product-loading">Loading…</div>;

  const onAdd = () => {
    addItem({
      product_id: product.product_id,
      name: product.name,
      variant: size.label,
      price: size.price,
      image: product.image,
      quantity: qty,
    });
    toast.success("Added to cart");
  };

  const onBuyNow = () => {
    addItem({
      product_id: product.product_id,
      name: product.name,
      variant: size.label,
      price: size.price,
      image: product.image,
      quantity: qty,
    });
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
        </div>
        <div className="lg:col-span-5">
          <div className="overline mb-3">{product.category} · {product.density}</div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl mb-4">{product.name}</h1>
          <div className="text-[#D4AF37] text-3xl font-light mb-6" data-testid="product-price">₹{size?.price.toLocaleString()}</div>
          <p className="text-white/70 leading-relaxed mb-8">{product.description}</p>

          <div className="mb-8">
            <div className="overline mb-3">Choose Size</div>
            <div className="grid grid-cols-2 gap-3">
              {product.sizes.map((s) => (
                <button
                  key={s.label}
                  onClick={() => setSize(s)}
                  data-testid={`size-${s.label.replace(/\s+/g, "-").toLowerCase()}`}
                  className={`text-left px-4 py-3 border transition ${
                    size?.label === s.label
                      ? "border-[#D4AF37] bg-[#D4AF37]/10"
                      : "border-white/15 hover:border-white/40"
                  }`}
                >
                  <div className="text-sm font-medium">{s.label}</div>
                  <div className="text-xs text-white/50">₹{s.price.toLocaleString()}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-8 flex items-center gap-4">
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
