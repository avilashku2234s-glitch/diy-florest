"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Clock,
  Gift,
  Check,
  AlertCircle,
  ExternalLink,
  Store,
  Wallet,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

interface ShopInfo {
  shop_name: string;
  business_address: string;
  shop_landmark: string;
  shop_maps_url: string;
  shop_pickup_note: string;
  support_hours: string;
  contact_phone: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, cart, cartLoading, referralBannerCode, refreshCart } = useApp();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [shop, setShop] = useState<ShopInfo | null>(null);
  const [availableCommission, setAvailableCommission] = useState(0);
  const [useCommissionWallet, setUseCommissionWallet] = useState(false);

  // Referral code state
  const [refInput, setRefInput] = useState("");
  const [appliedRef, setAppliedRef] = useState<{ code: string; referrerName?: string } | null>(null);
  const [refMessage, setRefMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [refBusy, setRefBusy] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
      setPhone((prev) => prev || user.phone.replace(/\D/g, "").slice(-10));
    }
  }, [user]);

  useEffect(() => {
    fetch("/api/shop-info", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { shop: ShopInfo; availableCommission: number }) => {
        setShop(d.shop);
        setAvailableCommission(Number(d.availableCommission || 0));
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    const prefill = cart.referralCode || referralBannerCode || "";
    if (prefill && !appliedRef) {
      setRefInput(prefill);
      setAppliedRef({ code: prefill });
      setRefMessage({ text: `Referral code ${prefill} applied.`, ok: true });
    }
  }, [cart.referralCode, referralBannerCode, appliedRef]);

  const applyReferral = async () => {
    const code = refInput.trim().toUpperCase();
    if (!code) return;
    setRefBusy(true);
    setRefMessage(null);
    try {
      const res = await fetch(`/api/referrals/track?code=${encodeURIComponent(code)}`);
      const data = (await res.json()) as {
        valid?: boolean;
        reason?: string;
        referral?: { referralCode: string; referrerName: string };
      };
      if (!res.ok || !data.valid || !data.referral) {
        setRefMessage({ text: data.reason || "Invalid referral code.", ok: false });
        setAppliedRef(null);
      } else {
        setAppliedRef({
          code: data.referral.referralCode,
          referrerName: data.referral.referrerName,
        });
        setRefMessage({
          text: `Valid referral code from ${data.referral.referrerName}!`,
          ok: true,
        });
      }
    } finally {
      setRefBusy(false);
    }
  };

  const netBeforeWallet = Math.max(
    0,
    cart.subtotal - cart.discountAmount + cart.taxAmount
  );
  const walletDiscount =
    useCommissionWallet && user
      ? Math.min(availableCommission, netBeforeWallet)
      : 0;
  const finalPayableAtShop = Math.max(0, netBeforeWallet - walletDiscount);

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone: phone.replace(/\D/g, "").slice(-10),
          notes,
          referralCode: appliedRef?.code || "",
          useCommissionWallet: useCommissionWallet && walletDiscount > 0,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        orderNumber?: string;
      };
      if (!res.ok || !data.orderNumber) {
        setFormError(data.error || "Unable to reserve your order.");
        return;
      }
      await refreshCart();
      router.push(`/order-success?order=${encodeURIComponent(data.orderNumber)}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (cartLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-[#5F5A52]">
        Loading shop pickup checkout...
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-serif text-4xl text-[#252525]">Nothing to reserve yet</h1>
        <p className="text-sm text-[#5F5A52]">
          Add handmade bouquets to your bag before confirming a shop pickup order.
        </p>
        <Link
          href="/shop"
          className="inline-block bg-[#344E41] text-[#FAF7F0] px-8 py-3 rounded-full text-sm font-medium"
        >
          Browse Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="mb-10">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#344E41] font-medium inline-flex items-center gap-1.5">
          <Store className="w-3.5 h-3.5" aria-hidden="true" />
          No Online Payment Required · Reserve & Pay at Shop
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#252525] mt-1">
          Confirm Order for Shop Pickup
        </h1>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-6 bg-[#FDF3F1] border border-[#E8BDB7] text-[#8F2D22] rounded-2xl p-4 text-sm flex items-center gap-2.5"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleConfirmOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-7">
          {/* Customer Details */}
          <fieldset className="bg-white border border-[#E5DDD0] rounded-3xl p-6 sm:p-7 space-y-4">
            <legend className="font-serif text-2xl text-[#252525] px-1">
              1. Your Contact Details
            </legend>
            <p className="text-xs text-[#5F5A52]">
              These details go straight to the DIY Florest shop admin so your order can be prepared and verified at pickup.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="co-name" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
                  Full Name *
                </label>
                <input
                  id="co-name"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]"
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
                  Mobile Number (10 digits) *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  required
                  inputMode="numeric"
                  pattern="[6-9][0-9]{9}"
                  autoComplete="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="9876543210"
                  className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]"
                />
              </div>
              <div>
                <label htmlFor="co-email" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
                  Email Address *
                </label>
                <input
                  id="co-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-notes" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
                  Preferred Pickup Day / Custom Note (Optional)
                </label>
                <textarea
                  id="co-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Will visit tomorrow evening around 5 PM, gift card message..."
                  className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
            </div>
          </fieldset>

          {/* Shop Pickup Location Preview */}
          <div className="bg-[#F3EDE3]/90 border border-[#E5DDD0] rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-[#344E41]">
              <MapPin className="w-5 h-5" aria-hidden="true" />
              <h2 className="font-serif text-2xl text-[#252525]">
                2. Shop Pickup Location (Offline Sale)
              </h2>
            </div>
            <div className="bg-[#FAF7F0] border border-[#E5DDD0] rounded-2xl p-4 sm:p-5 space-y-2 text-sm">
              <p className="font-semibold text-[#252525]">
                {shop?.shop_name || "DIY Florest Handmade Studio"}
              </p>
              <p className="text-[#4A453E] leading-relaxed">
                {shop?.business_address || "Shop address can be configured in Admin → Store Settings."}
              </p>
              {shop?.shop_landmark &&
                !shop.shop_landmark.toLowerCase().includes("configure") && (
                  <p className="text-xs text-[#5F5A52]">Landmark: {shop.shop_landmark}</p>
                )}
              {shop?.support_hours && (
                <p className="text-xs text-[#5F5A52] inline-flex items-center gap-1.5 pt-1">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {shop.support_hours}
                </p>
              )}
              {shop?.shop_maps_url && (
                <div className="pt-2">
                  <a
                    href={shop.shop_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#344E41] underline hover:text-[#C77D60]"
                  >
                    Open Shop in Google Maps <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
            <p className="text-xs text-[#5F5A52] leading-relaxed">
              No online payment is charged on this website. Visit the shop, inspect your handmade creation, pay at the counter, and receive your confirmed digital invoice on your account page.
            </p>
          </div>
        </div>

        {/* Right Summary Column */}
        <aside className="lg:col-span-5 space-y-5">
          {/* Commission Wallet Credit Redemption (for logged-in members with approved balance) */}
          {user && availableCommission > 0 && (
            <div className="bg-[#E6EFE8] border border-[#A3B18A] rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-serif text-xl text-[#344E41]">
                  <Wallet className="w-4 h-4" aria-hidden="true" />
                  Use Referral Commission
                </span>
                <span className="text-sm font-semibold text-[#344E41]">
                  {formatINR(availableCommission)} Available
                </span>
              </div>
              <label className="flex items-start gap-2.5 text-xs text-[#252525] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useCommissionWallet}
                  onChange={(e) => setUseCommissionWallet(e.target.checked)}
                  className="mt-0.5 accent-[#344E41] w-4 h-4"
                />
                <span>
                  Redeem up to <strong>{formatINR(Math.min(availableCommission, netBeforeWallet))}</strong> from my earned commission balance toward this order!
                </span>
              </label>
            </div>
          )}

          {/* Referral Code Box */}
          <div className="bg-[#FAF7F0] border border-[#A3B18A] rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#344E41]">
              <Gift className="w-4 h-4" aria-hidden="true" />
              <label htmlFor="co-referral" className="font-serif text-xl">
                Have a Referral Code?
              </label>
            </div>
            {appliedRef ? (
              <div className="flex items-center justify-between bg-[#F3EDE3] rounded-xl px-4 py-2.5 text-sm">
                <span className="inline-flex items-center gap-1.5 text-[#344E41] font-medium">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  {appliedRef.code}
                  {appliedRef.referrerName ? ` (${appliedRef.referrerName})` : ""}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedRef(null);
                    setRefInput("");
                    setRefMessage(null);
                  }}
                  className="text-xs text-[#9A3327] hover:underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  id="co-referral"
                  type="text"
                  value={refInput}
                  onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                  placeholder="e.g. FLOR8K2P"
                  autoCapitalize="characters"
                  className="flex-1 bg-white border border-[#D8CEC0] rounded-full px-4 py-2.5 text-sm uppercase min-h-[44px]"
                />
                <button
                  type="button"
                  disabled={refBusy || !refInput.trim()}
                  onClick={() => void applyReferral()}
                  className="bg-[#344E41] text-[#FAF7F0] px-5 py-2.5 rounded-full text-xs font-medium hover:bg-[#283D33] disabled:opacity-50 min-h-[44px]"
                >
                  {refBusy ? "..." : "Apply"}
                </button>
              </div>
            )}
            {refMessage && (
              <p role="status" className={`text-xs ${refMessage.ok ? "text-[#344E41]" : "text-[#9A3327]"}`}>
                {refMessage.text}
              </p>
            )}
          </div>

          <div className="bg-[#F3EDE3]/85 border border-[#E5DDD0] rounded-3xl p-6 sm:p-7 space-y-5 sticky top-28">
            <h2 className="font-serif text-2xl text-[#252525]">Order Summary</h2>
            <ul className="divide-y divide-[#E5DDD0] max-h-72 overflow-y-auto pr-1">
              {cart.items.map((it) => (
                <li key={it.id} className="py-3 flex gap-3 items-center">
                  <img
                    src={it.image}
                    alt={it.name}
                    className="w-14 h-16 rounded-lg object-cover bg-[#FAF7F0] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#252525] truncate">{it.name}</p>
                    <p className="text-xs text-[#5F5A52]">
                      Qty {it.quantity}
                      {it.selectedColor ? ` · ${it.selectedColor}` : ""}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-[#252525] shrink-0">
                    {formatINR(it.lineSubtotal)}
                  </p>
                </li>
              ))}
            </ul>

            <dl className="space-y-2 text-sm border-t border-[#E5DDD0] pt-4">
              <div className="flex justify-between">
                <dt className="text-[#5F5A52]">Subtotal</dt>
                <dd>{formatINR(cart.subtotal)}</dd>
              </div>
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-[#344E41]">
                  <dt>Coupon ({cart.couponCode})</dt>
                  <dd>−{formatINR(cart.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[#5F5A52]">Pickup Fee</dt>
                <dd className="text-[#344E41] font-medium">Free (Shop Pickup)</dd>
              </div>
              {cart.taxAmount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-[#5F5A52]">Tax</dt>
                  <dd>{formatINR(cart.taxAmount)}</dd>
                </div>
              )}
              {walletDiscount > 0 && (
                <div className="flex justify-between text-[#344E41] font-medium">
                  <dt>Commission Credit Applied</dt>
                  <dd>−{formatINR(walletDiscount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold border-t border-[#E5DDD0] pt-3">
                <dt>Pay at Shop Counter</dt>
                <dd className="text-[#344E41]">{formatINR(finalPayableAtShop)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#344E41] hover:bg-[#283D33] disabled:opacity-60 text-[#FAF7F0] py-4 rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors min-h-[50px]"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              {submitting ? "Confirming order..." : "Confirm Order for Shop Pickup"}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
