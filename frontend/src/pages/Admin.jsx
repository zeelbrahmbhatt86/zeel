import React, { useEffect, useState } from "react";
import { ShoppingBag, Users, IndianRupee, RefreshCw } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export default function Admin() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [partners, setPartners] = useState([]);
  const [tab, setTab] = useState("orders");
  const [fetching, setFetching] = useState(false);

  const refresh = async () => {
    setFetching(true);
    try {
      const [o, p] = await Promise.all([api.get("/admin/orders"), api.get("/admin/partners")]);
      setOrders(o.data);
      setPartners(p.data);
    } catch (e) {
      toast.error("Failed to load admin data");
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (user?.is_admin) refresh();
  }, [user]);

  if (loading) return <div className="max-w-7xl mx-auto px-5 py-24 text-white/60">Loading…</div>;

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-24 text-center" data-testid="admin-no-auth">
        <h1 className="font-display text-3xl mb-4">Admin sign-in required</h1>
        <p className="text-white/60">Please sign in with the owner Google account.</p>
      </div>
    );
  }
  if (!user.is_admin) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-24 text-center" data-testid="admin-forbidden">
        <h1 className="font-display text-3xl mb-4">Access restricted</h1>
        <p className="text-white/60">Your account ({user.email}) is not authorized as admin.</p>
      </div>
    );
  }

  const updateStatus = async (order_id, status) => {
    try {
      await api.patch(`/admin/orders/${order_id}`, { status });
      toast.success("Status updated");
      setOrders((prev) => prev.map((o) => (o.order_id === order_id ? { ...o, status } : o)));
    } catch (e) {
      toast.error("Update failed");
    }
  };

  const totalSales = orders.reduce((s, o) => s + (o.total || 0), 0);
  const referredOrders = orders.filter((o) => o.referral_code).length;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16" data-testid="admin-dashboard">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-12">
        <div>
          <div className="overline mb-3">Owner Dashboard</div>
          <h1 className="font-display text-4xl sm:text-5xl">Operations</h1>
        </div>
        <button onClick={refresh} className="btn-outline-gold" data-testid="admin-refresh"><RefreshCw size={14} /> Refresh</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
        <Stat icon={ShoppingBag} label="Total Orders" value={orders.length} testid="admin-stat-orders" />
        <Stat icon={IndianRupee} label="Total Sales" value={`₹${totalSales.toLocaleString()}`} testid="admin-stat-sales" />
        <Stat icon={Users} label="Referred Orders" value={referredOrders} testid="admin-stat-referred" highlight />
      </div>

      <div className="flex gap-2 border-b border-white/10 mb-8">
        {["orders", "partners"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            data-testid={`admin-tab-${t}`}
            className={`px-5 py-3 text-sm uppercase tracking-widest border-b-2 transition ${
              tab === t ? "border-[#D4AF37] text-[#D4AF37]" : "border-transparent text-white/50 hover:text-white"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div className="surface-card p-6 overflow-x-auto" data-testid="admin-orders-table">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-widest text-white/40 border-b border-white/10">
                <th className="py-3 pr-4">Order</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Address</th>
                <th className="py-3 pr-4">Items</th>
                <th className="py-3 pr-4">Total</th>
                <th className="py-3 pr-4">Referral</th>
                <th className="py-3 pr-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.order_id} className="border-b border-white/5 align-top" data-testid={`admin-order-${o.order_id}`}>
                  <td className="py-4 pr-4 text-[#D4AF37] whitespace-nowrap">{o.order_id}</td>
                  <td className="py-4 pr-4">
                    <div>{o.customer.name}</div>
                    <div className="text-xs text-white/50">{o.customer.phone}</div>
                  </td>
                  <td className="py-4 pr-4 max-w-[200px]">
                    <div className="text-xs text-white/70">{o.customer.address}</div>
                    <div className="text-xs text-white/50">{o.customer.city} - {o.customer.pincode}</div>
                  </td>
                  <td className="py-4 pr-4">
                    {o.items.map((it, i) => (
                      <div key={i} className="text-xs">{it.name} <span className="text-white/40">× {it.quantity}</span></div>
                    ))}
                  </td>
                  <td className="py-4 pr-4 whitespace-nowrap">₹{o.total.toLocaleString()}</td>
                  <td className="py-4 pr-4">
                    {o.referral_code ? (
                      <>
                        <div className="text-[#D4AF37] text-xs">{o.referral_code}</div>
                        <div className="text-xs text-white/50">{o.referred_partner_name}</div>
                      </>
                    ) : <span className="text-white/30">—</span>}
                  </td>
                  <td className="py-4 pr-4">
                    <select
                      value={o.status}
                      onChange={(e) => updateStatus(o.order_id, e.target.value)}
                      className="bg-[#0F172A] border border-white/15 text-xs px-2 py-1.5"
                      data-testid={`status-select-${o.order_id}`}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan="7" className="py-12 text-center text-white/50">No orders yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "partners" && (
        <div className="surface-card p-6 overflow-x-auto" data-testid="admin-partners-table">
          <table className="w-full text-sm min-w-[700px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-widest text-white/40 border-b border-white/10">
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Code</th>
                <th className="py-3 pr-4">Orders</th>
                <th className="py-3 pr-4">Sales</th>
                <th className="py-3 pr-4">Est. Commission</th>
              </tr>
            </thead>
            <tbody>
              {partners.map((p) => (
                <tr key={p.user_id} className="border-b border-white/5" data-testid={`admin-partner-${p.user_id}`}>
                  <td className="py-4 pr-4">{p.name} {p.is_admin && <span className="text-[10px] text-[#D4AF37] ml-2">ADMIN</span>}</td>
                  <td className="py-4 pr-4 text-white/70">{p.email}</td>
                  <td className="py-4 pr-4 text-[#D4AF37]">{p.referral_code}</td>
                  <td className="py-4 pr-4">{p.total_orders}</td>
                  <td className="py-4 pr-4">₹{p.total_sales.toLocaleString()}</td>
                  <td className="py-4 pr-4 text-emerald-400">₹{(p.total_sales * 0.05).toFixed(0)}</td>
                </tr>
              ))}
              {partners.length === 0 && (
                <tr><td colSpan="6" className="py-12 text-center text-white/50">No partners yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value, testid, highlight }) {
  return (
    <div className={`surface-card p-6 ${highlight ? "border-[#D4AF37]/40" : ""}`} data-testid={testid}>
      <Icon size={20} className="text-[#D4AF37] mb-4" />
      <div className="text-xs uppercase tracking-widest text-white/40 mb-2">{label}</div>
      <div className={`font-display text-3xl ${highlight ? "text-[#D4AF37]" : "text-white"}`}>{value}</div>
    </div>
  );
}
