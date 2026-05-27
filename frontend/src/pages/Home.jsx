import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Award, Truck, Sparkles, MapPin } from "lucide-react";
import api from "../lib/api";

const HERO = "https://static.prod-images.emergentagent.com/jobs/2eda4c64-c89a-4fad-b9aa-fe9278b074ca/images/f8ef72a4561bbec671c9e6671047ab40cc5456fd94a5e94cc9e05dbde9b1d1d7.png";

const CATEGORIES = [
  { name: "Mattresses", image: "https://static.prod-images.emergentagent.com/jobs/2eda4c64-c89a-4fad-b9aa-fe9278b074ca/images/5d0d04fc342c9e17e6c627481506c372c2a97df9c0fe1328d8dedf0b1fb1f67f.png", tag: "32D — Memory Foam" },
  { name: "Pillows", image: "https://images.pexels.com/photos/9252955/pexels-photo-9252955.jpeg?w=800", tag: "Fiber & Memory Foam" },
  { name: "Cushions", image: "https://images.unsplash.com/photo-1584346133934-2a8b7b1f5f5b?w=800&q=80", tag: "Velvet & Foam" },
  { name: "Furnishings", image: "https://images.unsplash.com/photo-1513161455079-7dc1de15ef3e?w=800&q=80", tag: "Curtains, Bedsheets" },
];

export default function Home() {
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    api.get("/products").then((r) => {
      setFeatured(r.data.filter((p) => p.featured).slice(0, 3));
    }).catch(() => {});
  }, []);

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO} alt="Premium Mattress" className="w-full h-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#020617] via-[#020617]/85 to-transparent" />
        </div>
        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-24 lg:py-36 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 animate-fade-up">
            <div className="overline mb-6">Ahmedabad · Since establishment</div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-7xl tracking-tighter font-light leading-[1.05] mb-8">
              Sleep, refined.
              <br />
              <span className="text-[#D4AF37] italic">Crafted in Gujarat.</span>
            </h1>
            <p className="text-white/70 text-lg max-w-xl leading-relaxed mb-10">
              Premium 32D to memory foam mattresses, pillows, cushions and furnishings — built to last a decade.
              Cash on delivery. Free over ₹5,000.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/catalog" className="btn-gold" data-testid="hero-shop-cta">
                Shop Mattresses <ArrowRight size={16} />
              </Link>
              <Link to="/partner" className="btn-outline-gold" data-testid="hero-partner-cta">
                Become a Partner
              </Link>
            </div>
            <div className="flex flex-wrap gap-6 mt-12 text-xs tracking-widest uppercase text-white/50">
              <div className="flex items-center gap-2"><ShieldCheck size={14} className="text-[#D4AF37]" /> 10-Year Warranty</div>
              <div className="flex items-center gap-2"><Truck size={14} className="text-[#D4AF37]" /> Free Delivery in Ahmedabad</div>
              <div className="flex items-center gap-2"><Award size={14} className="text-[#D4AF37]" /> COD Available</div>
            </div>
          </div>
          <div className="lg:col-span-5 hidden lg:block">
            <div className="relative">
              <div className="absolute -inset-4 border border-[#D4AF37]/30" />
              <img src={HERO} alt="Mattress" className="relative w-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES — Bento */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-24" data-testid="categories-section">
        <div className="flex items-end justify-between mb-12">
          <div>
            <div className="overline mb-4">The Collection</div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl">Four pillars of comfort</h2>
          </div>
          <Link to="/catalog" className="hidden sm:flex items-center gap-2 text-sm text-[#D4AF37] hover:text-[#FDE047]">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {CATEGORIES.map((c, i) => (
            <Link
              key={c.name}
              to={`/catalog?category=${encodeURIComponent(c.name)}`}
              className="surface-card group block aspect-[3/4] overflow-hidden relative"
              data-testid={`category-card-${c.name.toLowerCase()}`}
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <img src={c.image} alt={c.name} className="w-full h-full object-cover opacity-70 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <div className="overline mb-2">{c.tag}</div>
                <div className="font-display text-2xl">{c.name}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-12" data-testid="featured-section">
          <div className="overline mb-4">Bestsellers</div>
          <h2 className="font-display text-3xl sm:text-4xl mb-12">Most loved this season</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featured.map((p) => (
              <Link key={p.product_id} to={`/product/${p.product_id}`} className="surface-card group block" data-testid={`featured-${p.product_id}`}>
                <div className="aspect-[4/3] overflow-hidden">
                  <img src={p.image} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                </div>
                <div className="p-6">
                  <div className="overline mb-2">{p.density} · {p.material}</div>
                  <div className="font-display text-2xl mb-2">{p.name}</div>
                  <div className="flex items-center justify-between mt-4">
                    <div className="text-[#D4AF37] font-medium">From ₹{Math.min(...p.sizes.map(s => s.price)).toLocaleString()}</div>
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* PARTNER STRIP */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-24" data-testid="partner-strip">
        <div className="surface-card p-10 lg:p-16 grid lg:grid-cols-12 gap-10 items-center" style={{ borderColor: 'rgba(212,175,55,0.4)' }}>
          <div className="lg:col-span-7">
            <div className="overline mb-4">Referral Partner Programme</div>
            <h3 className="font-display text-3xl sm:text-4xl mb-4">Earn with every customer you bring.</h3>
            <p className="text-white/65 max-w-xl">
              Interior designers, builders and influencers — sign in with Google, get your unique referral code,
              and share it. Commission tracked transparently on your dashboard.
            </p>
          </div>
          <div className="lg:col-span-5 flex lg:justify-end">
            <Link to="/partner" className="btn-gold" data-testid="partner-strip-cta">
              <Sparkles size={16} /> Get Your Code
            </Link>
          </div>
        </div>
      </section>

      {/* ADDRESS */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16 grid md:grid-cols-2 gap-10 items-center" data-testid="address-section">
        <div>
          <div className="overline mb-4">Visit the showroom</div>
          <h3 className="font-display text-3xl sm:text-4xl mb-6">Feel the foam in person</h3>
          <div className="flex gap-3 text-white/80 mb-3">
            <MapPin size={18} className="text-[#D4AF37] mt-1" />
            <div>B-3, Vijay Plaza, 132ft Ring Road,<br />Ahmedabad, Gujarat</div>
          </div>
          <a href="tel:9737668832" className="text-[#D4AF37] text-lg" data-testid="home-phone">Call · 9737668832</a>
        </div>
        <div className="surface-card aspect-video overflow-hidden">
          <iframe
            title="Mahakali Foam Showroom"
            src="https://www.google.com/maps?q=132ft+Ring+Road+Ahmedabad&output=embed"
            className="w-full h-full grayscale-[0.4] opacity-90"
            loading="lazy"
          />
        </div>
      </section>
    </div>
  );
}
