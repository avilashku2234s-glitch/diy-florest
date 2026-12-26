"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [demoLink, setDemoLink] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setDemoLink("");
    try {
      const res = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string; demoResetLink?: string };
      setMsg(data.message || data.error || "Reset request submitted.");
      if (data.demoResetLink) setDemoLink(data.demoResetLink);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16 sm:py-24">
      <div className="bg-white border border-[#E5DDD0] rounded-3xl p-7 sm:p-9 space-y-5 shadow-sm">
        <h1 className="font-serif text-4xl text-[#252525] text-center">Forgot Password</h1>
        <p className="text-sm text-[#5F5A52] text-center">
          Enter your registered email address to request a single-use password reset link.
        </p>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="fp-email" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Email Address
            </label>
            <input
              id="fp-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-[#344E41] text-[#FAF7F0] py-3.5 rounded-full text-sm font-medium min-h-[48px]"
          >
            {busy ? "Preparing..." : "Request Reset Link"}
          </button>
        </form>
        {msg && <p role="status" className="text-sm text-[#344E41] bg-[#F3EDE3] p-3.5 rounded-xl">{msg}</p>}
        {demoLink && (
          <div className="text-xs bg-[#FAF7F0] border border-[#A3B18A] rounded-xl p-3 space-y-1">
            <p className="font-medium text-[#344E41]">Local Dev Reset Link (No email provider configured):</p>
            <Link href={demoLink} className="underline text-[#344E41] break-all">
              Open Password Reset Page
            </Link>
          </div>
        )}
        <p className="text-center text-sm">
          <Link href="/account/login" className="text-[#344E41] hover:underline">
            ← Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
