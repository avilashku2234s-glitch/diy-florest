"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshAuth, refreshCart, refreshWishlist, showToast } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        user?: { role: "customer" | "admin" };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }
      await Promise.all([refreshAuth(), refreshCart(), refreshWishlist()]);
      showToast("Welcome back to DIY Florest.");
      router.push(data.user?.role === "admin" ? "/admin" : "/account");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16 sm:py-24">
      <div className="bg-white border border-[#E5DDD0] rounded-3xl p-7 sm:p-9 space-y-6 shadow-sm">
        <div className="text-center space-y-2">
          <Lock className="w-6 h-6 text-[#344E41] mx-auto" strokeWidth={1.6} aria-hidden="true" />
          <h1 className="font-serif text-4xl text-[#252525]">Sign In</h1>
          <p className="text-sm text-[#5F5A52]">
            Access your orders, saved addresses, wishlist, and Refer & Earn dashboard.
          </p>
        </div>

        {error && (
          <div role="alert" className="bg-[#FDF3F1] border border-[#E8BDB7] text-[#8F2D22] text-sm rounded-xl p-3.5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label htmlFor="login-password" className="text-xs uppercase tracking-wider text-[#5F5A52]">
                Password
              </label>
              <Link href="/account/forgot-password" className="text-xs text-[#344E41] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPw ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 pr-11 text-sm min-h-[46px]"
              />
              <button
                type="button"
                aria-label={showPw ? "Hide password" : "Show password"}
                aria-pressed={showPw}
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#5F5A52] hover:text-[#252525]"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-[#344E41] hover:bg-[#283D33] text-[#FAF7F0] py-3.5 rounded-full text-sm font-medium min-h-[48px] transition-colors"
          >
            {busy ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-sm text-[#5F5A52]">
          New to DIY Florest?{" "}
          <Link href="/account/register" className="text-[#344E41] font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
