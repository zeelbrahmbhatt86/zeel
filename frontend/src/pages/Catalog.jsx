import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Filter } from "lucide-react";
import api from "../lib/api";

const DENSITIES = ["All", "32D", "40D", "50D"];
const THICKNESSES = ["All", "4 inch", "6 inch"];

export default function Catalog() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const density = params.get("density") || "All";
  const thickness = params.get("thickness") || "All";

  useEffect(() => {
    setLoading(true);
    api.get("/products").then((r) => setProducts(r.data)).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (density !== "All" && p.density !== density) return false;
      if (thickness !== "All" && p.thickness !== thickness) return false;
      return true;
    });
  }, [products, density, thickness]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === "All") next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16" data-testid="catalog-page">
      <div className="overline mb-4">The Collection</div>
      <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl mb-3">Made-to-measure mattresses</h1>
      <p className="text-white/60 max-w-2xl mb-10">Six foam variants. Any size you want — we cut to your exact length & width. Pay per sq ft.</p>

      {/* Filters */}
      <div className="border-y border-white/10 py-6 mb-12 space-y-4" data-testid="catalog-filters">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#D4AF37] mr-2">
            <Filter size={12} /> Density
          </div>
          {DENSITIES.map((d) => (
            <button
              key={d}
              onClick={() => setFilter("density", d)}
              data-testid={`filter-density-${d.toLowerCase().replace(/\s+/g, "-")}`}
              className={`text-xs px-4 py-2 border transition ${
                density === d ? "border-[#D4AF37] text-[#D4AF37] bg-[#D4AF37]/10" : "border-white/15 text-white/70 hover:border-white/40"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#D4AF37] mr-2">Thickness</div>
          {THICKNESSES.map((t) => (
            <button
              key={t}
              onClick={() => setFilter("thickness", t)}
              data-testid={`filter-thickness-${t.toLowerCase().replace(/\s+/g, "-")}`}
              className={`text-xs px-4 py-2 border transition ${
                thickness === t ? "border-[#D4AF37] text-[#D4AF37] bg-[#D4AF37]/10" : "border-white/15 text-white/70 hover:border-white/40"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-white/60" data-testid="catalog-loading">Loading collection…</div>
      ) : filtered.length === 0 ? (
        <div className="text-white/60" data-testid="catalog-empty">No products match your filters.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
          {filtered.map((p) => (
            <Link
              key={p.product_id}
              to={`/product/${p.product_id}`}
              className="surface-card group block"
              data-testid={`product-card-${p.product_id}`}
            >
              <div className="aspect-[4/5] overflow-hidden relative">
                {p.tag && (
                  <span className="absolute top-4 left-4 z-10 bg-[#D4AF37] text-black text-[10px] tracking-widest uppercase px-3 py-1">
                    {p.tag}
                  </span>
                )}
                <img src={p.image} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#020617]/60 to-transparent" />
              </div>
              <div className="p-6">
                <div className="overline mb-2">{p.density} · {p.thickness}</div>
                <div className="font-display text-2xl leading-tight mb-3">{p.name}</div>
                <div className="flex items-center justify-between mt-4">
                  <div>
                    <div className="text-xs text-white/50">Per sq ft</div>
                    <div className="text-[#D4AF37] font-medium text-lg">₹{p.rate_per_sqft}</div>
                  </div>
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition text-[#D4AF37]" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
