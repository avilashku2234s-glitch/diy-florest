"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "./Logo";
import { Mail, MapPin, Camera, ArrowRight } from "lucide-react";

export function SiteFooter({
  settings,
  categories,
}: {
  settings: Record<string, string>;
  categories: Array<{ name: string; slug: string }>;
}) {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (pathname?.startsWith("/admin")) return null;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      setMsg(data.message || data.error || "Subscribed.");
      if (res.ok) setEmail("");
    } catch {
      setMsg("Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#344E41] text-[#FAF7F0] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#FAF7F0]/15">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo variant="light" />
            <p className="text-sm text-[#FAF7F0]/80 leading-relaxed max-w-sm">
              Hand-twisted pipe cleaner flowers and thoughtful creative gifts
              crafted in India. Soft textures, timeless silhouettes, and keepsakes
              made to stay blooming.
            </p>
            <div className="space-y-2 pt-2 text-xs text-[#FAF7F0]/75">
              {settings.contact_email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#D8A7A7]" aria-hidden="true" />
                  <a href={`mailto:${settings.contact_email}`} className="hover:text-[#FAF7F0]">
                    {settings.contact_email}
                  </a>
                </p>
              )}
              {settings.business_address &&
                !settings.business_address.toLowerCase().includes("not configured") && (
                  <p className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[#D8A7A7] mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{settings.business_address}</span>
                  </p>
                )}
              {(!settings.business_address ||
                settings.business_address.toLowerCase().includes("not configured")) && (
                <p className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#D8A7A7] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>Handcrafted in India · Pan-India Shipping</span>
                </p>
              )}
              {settings.instagram_handle && (
                <p className="flex items-center gap-2">
                  <Camera className="w-3.5 h-3.5 text-[#D8A7A7]" aria-hidden="true" />
                  <span>{settings.instagram_handle}</span>
                </p>
              )}
            </div>
          </div>

          {/* Shop Links */}
          <div className="lg:col-span-2">
            <h3 className="font-serif text-lg font-medium text-[#FAF7F0] mb-4">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FAF7F0]/75">
              <li>
                <Link href="/shop" className="hover:text-[#FAF7F0] transition-colors">
                  All Products
                </Link>
              </li>
              {categories.slice(0, 5).map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/category/${cat.slug}`}
                    className="hover:text-[#FAF7F0] transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care */}
          <div className="lg:col-span-3">
            <h3 className="font-serif text-lg font-medium text-[#FAF7F0] mb-4">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FAF7F0]/75">
              <li>
                <Link href="/custom-order" className="hover:text-[#FAF7F0] transition-colors">
                  Custom Order Request
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-[#FAF7F0] transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-[#FAF7F0] transition-colors">
                  My Account & Refer & Earn
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-[#FAF7F0] transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#FAF7F0] transition-colors">
                  About DIY Florest
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#FAF7F0] transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-3">
            <h3 className="font-serif text-lg font-medium text-[#FAF7F0] mb-4">
              Studio Letters
            </h3>
            <p className="text-sm text-[#FAF7F0]/75 mb-4 leading-relaxed">
              Occasional notes on new floral palettes, festive gifting drops, and handmade care tips.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2.5">
              <label htmlFor="footer-newsletter-email" className="visually-hidden">
                Email address for newsletter
              </label>
              <div className="flex items-center bg-[#FAF7F0]/10 border border-[#FAF7F0]/25 rounded-full p-1">
                <input
                  id="footer-newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="bg-transparent text-sm text-[#FAF7F0] placeholder:text-[#FAF7F0]/55 px-3.5 py-2 flex-1 min-w-0 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  aria-label="Subscribe"
                  className="bg-[#FAF7F0] text-[#344E41] rounded-full p-2 hover:bg-[#F3EDE3] transition-colors shrink-0 min-w-[36px] min-h-[36px] inline-flex items-center justify-center"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {msg && (
                <p role="status" className="text-xs text-[#D8A7A7] px-2">
                  {msg}
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Bottom Legal & Policies Row */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF7F0]/65">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2">
            <Link href="/policies/shipping" className="hover:text-[#FAF7F0]">
              Shipping Policy
            </Link>
            <Link href="/policies/returns" className="hover:text-[#FAF7F0]">
              Returns & Refunds
            </Link>
            <Link href="/policies/privacy" className="hover:text-[#FAF7F0]">
              Privacy Policy
            </Link>
            <Link href="/policies/terms" className="hover:text-[#FAF7F0]">
              Terms & Conditions
            </Link>
          </div>
          <p>
            © {new Date().getFullYear()} DIY Florest. All rights reserved. Prices in INR (₹).
            {settings.gstin ? ` · GSTIN: ${settings.gstin}` : ""}
          </p>
        </div>
      </div>
    </footer>
  );
}
