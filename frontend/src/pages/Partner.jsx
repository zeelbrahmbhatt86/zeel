import React, { useEffect, useState } from "react";
import { Copy, Share2, TrendingUp, ShoppingBag, IndianRupee, LogIn, CheckCircle2 } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";

const PARTNER_HERO = "https://static.prod-images.emergentagent.com/jobs/2eda4c64-c89a-4fad-b9aa-fe9278b074ca/images/afc144c9d3572ed9c2f2550750e111254168a171aab00a682d077c39455f86a9.png";

export default function Partner() {
  const { user, loading, loginWithGoogle } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (user) {
      api.get("/partner/stats").then((r) => setStats(r.data)).catch(() => {});
    }
  }, [user]);

  if (loading) {
    return <div className="max-w-3xl mx-auto px-5 py-24 text-white/60" data-testid="partner-loading">Loading…</div>;
  }

  if (!user) {
    return (
      <div data-testid="partner-landing">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0">
            <img src={PARTNER_HERO} alt="" className="w-full h-full object-cover opacity-20" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#020617] via-[#020617]/80 to-transparent" />
          </div>
          <div className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-24 lg:py-32 grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="overline mb-6">Referral Partner Programme</div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl tracking-tight mb-6 leading-[1.1]">
                Refer customers.<br /><span className="text-[#D4AF37] italic">Earn commission.</span>
              </h1>
              <p className="text-white/70 text-lg max-w-xl mb-10">
                Interior designers, builders, influencers — sign in with Google, get your unique referral code,
                and share it with customers. Track every order in real time.
              </p>
              <button onClick={() => loginWithGoogle("/partner")} className="btn-gold" data-testid="google-signin-btn">
                <LogIn size={16} /> Continue with Google
              </button>
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl">
                {[
                  { icon: CheckCircle2, t: "Unique Code", d: "Auto-generated, share-ready" },
                  { icon: TrendingUp, t: "Live Tracking", d: "See every referred sale" },
                  { icon: IndianRupee, t: "Commission Paid", d: "Owner settles personally" },
                ].map((b, i) => (
                  <div key={i} className="flex gap-3 items-start">
                    <b.icon size={18} className="text-[#D4AF37] mt-1" />
                    <div>
                      <div className="text-sm font-medium">{b.t}</div>
                      <div className="text-xs text-white/50">{b.d}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-5 sm:px-8 py-20" data-testid="partner-how-it-works">
          <div className="overline mb-4">How it works</div>
          <h2 className="font-display text-3xl sm:text-4xl mb-12">Three steps. Real rewards.</h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              { n: "01", t: "Sign in with Google", d: "One click. No forms. Your account is created instantly." },
              { n: "02", t: "Get your code", d: "We generate a unique code linked to your name — use it everywhere." },
              { n: "03", t: "Share & earn", d: "Customer applies your code at checkout. You earn ~5% on the sale." },
            ].map((s) => (
              <div key={s.n} className="surface-card p-8">
                <div className="font-display text-5xl text-[#D4AF37] mb-4">{s.n}</div>
                <div className="font-display text-xl mb-2">{s.t}</div>
                <div className="text-white/60 text-sm">{s.d}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // Authenticated dashboard
  const code = user.referral_code;
  const link = `${window.location.origin}/?ref=${code}`;
  const copyCode = () => { navigator.clipboard.writeText(code); toast.success("Code copied"); };
  const copyLink = () => { navigator.clipboard.writeText(link); toast.success("Referral link copied"); };
  const share = () => {
    if (navigator.share) {
      navigator.share({ title: "Shree Mahakali Foam", text: `Use my code ${code} for premium foam mattresses`, url: link });
    } else copyLink();
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16" data-testid="partner-dashboard">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-12">
        <div>
          <div className="overline mb-3">Partner Dashboard</div>
          <h1 className="font-display text-4xl sm:text-5xl">Welcome, {user.name.split(" ")[0]}.</h1>
        </div>
        {user.picture && <img src={user.picture} alt="" className="w-14 h-14 rounded-full border border-[#D4AF37]/40" />}
      </div>

      {/* Referral code card */}
      <div className="surface-card p-8 lg:p-10 mb-10" style={{ borderColor: 'rgba(212,175,55,0.4)' }} data-testid="referral-code-card">
        <div className="overline mb-3">Your Referral Code</div>
        <div className="flex flex-wrap items-center gap-6">
          <div className="font-display text-5xl lg:text-6xl text-[#D4AF37] tracking-wider" data-testid="partner-code">{code}</div>
          <div className="flex flex-wrap gap-3">
            <button onClick={copyCode} className="btn-outline-gold" data-testid="copy-code-btn"><Copy size={14} /> Copy Code</button>
            <button onClick={copyLink} className="btn-outline-gold" data-testid="copy-link-btn"><Copy size={14} /> Copy Link</button>
            <button onClick={share} className="btn-gold" data-testid="share-btn"><Share2 size={14} /> Share</button>
          </div>
        </div>
        <div className="mt-5 text-xs text-white/50 break-all">{link}</div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
        <StatCard icon={ShoppingBag} label="Referred Orders" value={stats?.total_orders ?? 0} testid="stat-orders" />
        <StatCard icon={TrendingUp} label="Total Sales" value={`₹${(stats?.total_sales ?? 0).toLocaleString()}`} testid="stat-sales" />
        <StatCard icon={IndianRupee} label="Estimated Commission" value={`₹${(stats?.estimated_commission ?? 0).toLocaleString()}`} testid="stat-commission" highlight />
      </div>

      {/* Orders table */}
      <div className="surface-card p-6 lg:p-8" data-testid="referred-orders">
        <div className="overline mb-6">Referred Orders</div>
        {!stats || stats.orders.length === 0 ? (
          <div className="text-white/60 text-sm py-8 text-center">No referred orders yet. Share your code to start earning.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-widest text-white/40 border-b border-white/10">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Items</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 pr-4">Commission</th>
                  <th className="py-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.orders.map((o) => (
                  <tr key={o.order_id} className="border-b border-white/5" data-testid={`order-row-${o.order_id}`}>
                    <td className="py-4 pr-4 text-[#D4AF37]">{o.order_id}</td>
                    <td className="py-4 pr-4">{o.customer.name}</td>
                    <td className="py-4 pr-4">{o.items.length}</td>
                    <td className="py-4 pr-4">₹{o.total.toLocaleString()}</td>
                    <td className="py-4 pr-4 text-emerald-400">₹{(o.total * 0.05).toFixed(0)}</td>
                    <td className="py-4 pr-4"><StatusPill status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, testid, highlight }) {
  return (
    <div className={`surface-card p-6 ${highlight ? "border-[#D4AF37]/40" : ""}`} data-testid={testid}>
      <Icon size={20} className="text-[#D4AF37] mb-4" />
      <div className="text-xs uppercase tracking-widest text-white/40 mb-2">{label}</div>
      <div className={`font-display text-3xl ${highlight ? "text-[#D4AF37]" : "text-white"}`}>{value}</div>
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    pending: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    confirmed: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    shipped: "bg-violet-500/10 text-violet-400 border-violet-500/30",
    delivered: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    cancelled: "bg-red-500/10 text-red-400 border-red-500/30",
  };
  return <span className={`text-[10px] uppercase tracking-widest border px-2 py-1 ${map[status] || ""}`}>{status}</span>;
}
