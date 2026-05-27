import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ShoppingBag, Menu, X, Phone, MapPin, Mail, User as UserIcon, LogOut, ShieldCheck } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/catalog", label: "Catalog" },
  { to: "/partner", label: "Referral Partner" },
  { to: "/contact", label: "Contact" },
];

export default function Layout({ children }) {
  const { count } = useCart();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-[#020617] text-white font-body">
      <header
        className="sticky top-0 z-40 backdrop-blur-xl bg-[#020617]/75 border-b border-white/10"
        data-testid="site-header"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group" data-testid="logo-link">
            <div className="w-9 h-9 border border-[#D4AF37]/60 flex items-center justify-center group-hover:border-[#D4AF37] transition">
              <span className="font-display text-[#D4AF37] text-xl leading-none">M</span>
            </div>
            <div className="leading-tight">
              <div className="font-display text-lg tracking-wide">Shree Mahakali</div>
              <div className="text-[10px] tracking-[0.3em] text-[#D4AF37] uppercase">Foam & Furnishing</div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-10">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === "/"}
                data-testid={`nav-${n.label.toLowerCase().replace(/\s+/g, "-")}`}
                className={({ isActive }) =>
                  `text-sm tracking-wide transition relative ${
                    isActive ? "text-[#D4AF37]" : "text-white/80 hover:text-white"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
            {user?.is_admin && (
              <NavLink
                to="/admin"
                data-testid="nav-admin"
                className={({ isActive }) =>
                  `text-sm tracking-wide flex items-center gap-1 ${
                    isActive ? "text-[#D4AF37]" : "text-white/80 hover:text-white"
                  }`
                }
              >
                <ShieldCheck size={14} /> Admin
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/cart"
              className="relative w-10 h-10 border border-white/10 flex items-center justify-center hover:border-[#D4AF37] transition"
              data-testid="cart-button"
            >
              <ShoppingBag size={18} />
              {count > 0 && (
                <span
                  className="absolute -top-2 -right-2 bg-[#D4AF37] text-black text-[10px] w-5 h-5 flex items-center justify-center font-semibold"
                  data-testid="cart-count"
                >
                  {count}
                </span>
              )}
            </Link>
            {user ? (
              <div className="hidden md:flex items-center gap-2">
                <div className="text-right leading-tight">
                  <div className="text-xs text-white/90" data-testid="user-name">{user.name?.split(" ")[0]}</div>
                  <div className="text-[10px] text-[#D4AF37] tracking-widest" data-testid="user-referral-code">{user.referral_code}</div>
                </div>
                <button
                  onClick={() => { logout(); navigate("/"); }}
                  className="w-9 h-9 border border-white/10 flex items-center justify-center hover:border-[#D4AF37] transition"
                  data-testid="logout-button"
                  title="Sign out"
                >
                  <LogOut size={14} />
                </button>
              </div>
            ) : (
              <Link
                to="/partner"
                className="hidden md:flex items-center gap-2 text-xs tracking-widest uppercase text-[#D4AF37] hover:text-[#FDE047] border border-[#D4AF37]/30 px-4 py-2 transition"
                data-testid="header-partner-cta"
              >
                <UserIcon size={14} /> Partner
              </Link>
            )}
            <button
              className="lg:hidden w-10 h-10 border border-white/10 flex items-center justify-center"
              onClick={() => setOpen(!open)}
              data-testid="mobile-menu-toggle"
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="lg:hidden border-t border-white/10 bg-[#020617]" data-testid="mobile-menu">
            <div className="px-5 py-4 space-y-3">
              {NAV.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  onClick={() => setOpen(false)}
                  end={n.to === "/"}
                  className={({ isActive }) =>
                    `block text-sm py-2 ${isActive ? "text-[#D4AF37]" : "text-white/80"}`
                  }
                  data-testid={`mobile-nav-${n.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  {n.label}
                </NavLink>
              ))}
              {user?.is_admin && (
                <NavLink to="/admin" onClick={() => setOpen(false)} className="block text-sm py-2 text-[#D4AF37]">
                  Admin Dashboard
                </NavLink>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 mt-24" data-testid="site-footer">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16 grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="md:col-span-2">
            <div className="font-display text-3xl mb-4">Shree Mahakali</div>
            <div className="overline mb-6">Foam & Furnishing — Ahmedabad</div>
            <p className="text-white/60 max-w-md leading-relaxed">
              A trusted name in premium mattresses, pillows, cushions and home furnishings.
              Hand-finished in Ahmedabad. Built to last a decade.
            </p>
          </div>
          <div>
            <div className="overline mb-4">Visit</div>
            <ul className="space-y-3 text-sm text-white/70">
              <li className="flex gap-2"><MapPin size={14} className="text-[#D4AF37] mt-1 shrink-0" /> B-3, Vijay Plaza, 132ft Ring Road, Ahmedabad</li>
              <li className="flex gap-2"><Phone size={14} className="text-[#D4AF37] mt-1 shrink-0" /> <a href="tel:9737668832" data-testid="footer-phone">9737668832</a></li>
              <li className="flex gap-2"><Mail size={14} className="text-[#D4AF37] mt-1 shrink-0" /> shop@mahakalifoam.com</li>
            </ul>
          </div>
          <div>
            <div className="overline mb-4">Explore</div>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link to="/catalog" className="hover:text-[#D4AF37]">All Mattresses</Link></li>
              <li><Link to="/catalog?density=50D" className="hover:text-[#D4AF37]">50 Density</Link></li>
              <li><Link to="/catalog?density=40D" className="hover:text-[#D4AF37]">40 Density</Link></li>
              <li><Link to="/catalog?density=32D" className="hover:text-[#D4AF37]">32 Density</Link></li>
              <li><Link to="/partner" className="hover:text-[#D4AF37]">Become a Partner</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-6 text-center text-xs text-white/40 tracking-wider">
          © {new Date().getFullYear()} Shree Mahakali Foam & Furnishing · Ahmedabad
        </div>
      </footer>
    </div>
  );
}
