"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldCheck, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function RegisterPage() {
  const { user, referralBannerCode } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (referralBannerCode && !referralCode) setReferralCode(referralBannerCode);
  }, [referralBannerCode, referralCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password, referralCode }),
      });
      const data = (await res.json()) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Unable to submit account request.");
        return;
      }
      setSubmittedMsg(
        data.message ||
          "Your account request has been sent to the Admin for approval."
      );
    } finally {
      setBusy(false);
    }
  };

  if (user && user.role !== "admin") {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-[#344E41] mx-auto" />
        <h1 className="font-serif text-3xl text-[#252525]">Admin-Only Account Creation</h1>
        <p className="text-sm text-[#5F5A52] leading-relaxed">
          Only the DIY Florest Admin has permission to create or approve Customer and Admin accounts.
          Customers cannot create IDs for others.
        </p>
        <Link href="/account" className="inline-block bg-[#344E41] text-[#FAF7F0] px-7 py-3 rounded-full text-sm font-medium">
          Back to My Account
        </Link>
      </div>
    );
  }

  if (submittedMsg) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-white border border-[#E5DDD0] rounded-3xl p-8 text-center space-y-4 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-[#344E41] mx-auto" strokeWidth={1.6} />
          <h1 className="font-serif text-3xl text-[#252525]">Request Sent to Admin</h1>
          <p className="text-sm text-[#5F5A52] leading-relaxed">{submittedMsg}</p>
          <p className="text-xs text-[#5F5A52]">
            Note: You can still browse and reserve shop pickup orders right away!
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/shop" className="bg-[#344E41] text-[#FAF7F0] px-6 py-2.5 rounded-full text-sm font-medium">
              Browse Shop
            </Link>
            <Link href="/account/login" className="border border-[#344E41] text-[#344E41] px-6 py-2.5 rounded-full text-sm font-medium">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="bg-white border border-[#E5DDD0] rounded-3xl p-7 sm:p-9 space-y-6 shadow-sm">
        <div className="text-center space-y-2">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#344E41] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Admin Approval Required
          </p>
          <h1 className="font-serif text-4xl text-[#252525]">Request Account</h1>
          <p className="text-sm text-[#5F5A52]">
            Submit your details below. Only the DIY Florest Admin can approve, create, or reject accounts and set your referral commission.
          </p>
        </div>

        {error && (
          <div role="alert" className="bg-[#FDF3F1] border border-[#E8BDB7] text-[#8F2D22] text-sm rounded-xl p-3.5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Full Name *
            </label>
            <input id="reg-name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
          </div>
          <div>
            <label htmlFor="reg-email" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Email Address *
            </label>
            <input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
          </div>
          <div>
            <label htmlFor="reg-phone" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Mobile Number (10 digits) *
            </label>
            <input id="reg-phone" type="tel" required inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
          </div>
          <div>
            <label htmlFor="reg-password" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Desired Password * (min 8 chars + number)
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPw ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 pr-11 text-sm min-h-[46px]"
              />
              <button
                type="button"
                aria-label={showPw ? "Hide password" : "Show password"}
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#5F5A52]"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="reg-ref" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Friend&apos;s Referral Code (Optional)
            </label>
            <input id="reg-ref" value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} placeholder="e.g. FLOR8K2P" className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm uppercase min-h-[46px]" />
          </div>
          <button type="submit" disabled={busy} className="w-full bg-[#344E41] hover:bg-[#283D33] text-[#FAF7F0] py-3.5 rounded-full text-sm font-medium min-h-[48px]">
            {busy ? "Sending request..." : "Send Account Request to Admin"}
          </button>
        </form>

        <p className="text-center text-sm text-[#5F5A52]">
          Already approved?{" "}
          <Link href="/account/login" className="text-[#344E41] font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
