"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function ResetFormInner() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const res = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) setError(data.error || "Unable to reset password.");
      else setMsg(data.message || "Password updated.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white border border-[#E5DDD0] rounded-3xl p-7 sm:p-9 space-y-5 shadow-sm">
      <h1 className="font-serif text-4xl text-[#252525] text-center">Reset Password</h1>
      {error && <p role="alert" className="text-sm text-[#8F2D22] bg-[#FDF3F1] p-3.5 rounded-xl">{error}</p>}
      {msg ? (
        <div className="space-y-4 text-center">
          <p role="status" className="text-sm text-[#344E41] bg-[#F3EDE3] p-4 rounded-xl">{msg}</p>
          <Link href="/account/login" className="inline-block bg-[#344E41] text-[#FAF7F0] px-7 py-3 rounded-full text-sm font-medium">
            Sign In Now
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="rp-pw" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              New Password (min 8 chars with a number)
            </label>
            <input
              id="rp-pw"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !token}
            className="w-full bg-[#344E41] text-[#FAF7F0] py-3.5 rounded-full text-sm font-medium min-h-[48px] disabled:opacity-50"
          >
            {busy ? "Updating..." : "Update Password"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-16 sm:py-24">
      <Suspense fallback={<div className="text-center text-sm text-[#5F5A52]">Loading...</div>}>
        <ResetFormInner />
      </Suspense>
    </div>
  );
}
