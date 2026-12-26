"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";

export function NewsletterBand() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ msg: string; error?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus({ msg: data.error || "Please enter a valid email.", error: true });
      } else {
        setStatus({ msg: data.message || "Subscribed to studio letters." });
        setEmail("");
      }
    } catch {
      setStatus({ msg: "Unable to subscribe right now.", error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-[#F3EDE3] border-y border-[#E5DDD0] py-16 sm:py-20 px-4">
      <div className="max-w-xl mx-auto text-center space-y-5">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
          Studio Notes
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl text-[#252525] leading-tight">
          Be the first to see new seasonal palettes
        </h2>
        <p className="text-sm sm:text-base text-[#5F5A52] leading-relaxed">
          We send quiet, occasional letters when fresh handmade collections,
          festive gift boxes, or limited custom slots open.
        </p>
        <form
          onSubmit={onSubmit}
          className="flex flex-col sm:flex-row gap-3 pt-2 max-w-md mx-auto"
        >
          <label htmlFor="home-newsletter-email" className="visually-hidden">
            Email address
          </label>
          <input
            id="home-newsletter-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="flex-1 bg-[#FAF7F0] border border-[#D4CBB9] rounded-full px-5 py-3 text-sm text-[#252525] placeholder:text-[#7E776D] focus:border-[#344E41] focus:outline-none min-h-[48px]"
          />
          <button
            type="submit"
            disabled={busy}
            className="bg-[#344E41] hover:bg-[#283D33] text-[#FAF7F0] px-7 py-3 rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors min-h-[48px] shrink-0"
          >
            {busy ? "Joining..." : "Join List"}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
        {status && (
          <p
            role="status"
            className={`text-sm ${status.error ? "text-[#9A3327]" : "text-[#344E41]"}`}
          >
            {status.msg}
          </p>
        )}
      </div>
    </section>
  );
}
