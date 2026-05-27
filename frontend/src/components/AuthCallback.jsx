import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
export default function AuthCallback() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const hash = window.location.hash || "";
    const m = hash.match(/session_id=([^&]+)/);
    if (!m) {
      navigate("/partner", { replace: true });
      return;
    }
    const session_id = m[1];

    (async () => {
      try {
        const res = await api.post("/auth/session", { session_id });
        setUser(res.data.user);
        // clean hash and navigate to partner dashboard
        window.history.replaceState({}, "", window.location.pathname);
        navigate("/partner", { replace: true, state: { user: res.data.user } });
      } catch (e) {
        navigate("/partner", { replace: true });
      }
    })();
  }, [navigate, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#020617]" data-testid="auth-callback">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto mb-6" />
        <div className="font-display text-2xl">Signing you in…</div>
        <div className="text-white/50 text-sm mt-2">Setting up your partner workspace</div>
      </div>
    </div>
  );
}
