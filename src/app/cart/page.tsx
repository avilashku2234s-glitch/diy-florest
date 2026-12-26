"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Tag } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

export default function CartPage() {
  const { cart, cartLoading, refreshCart, showToast } = useApp();
  const [couponInput, setCouponInput] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);

  const updateQty = async (itemId: string, quantity: number) => {
    setBusyId(itemId);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_qty", itemId, quantity }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) showToast(data.error || "Could not update quantity.", "error");
      await refreshCart();
    } finally {
      setBusyId(null);
    }
  };

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponBusy(true);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "apply_coupon", code: couponInput }),
      });
      const data = (await res.json()) as { error?: string; couponMessage?: string };
      if (!res.ok) {
        showToast(data.error || "Invalid coupon code.", "error");
      } else {
        showToast(data.couponMessage || "Coupon applied.");
        setCouponInput("");
        await refreshCart();
      }
    } finally {
      setCouponBusy(false);
    }
  };

  const removeCoupon = async () => {
    await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove_coupon" }),
    });
    await refreshCart();
  };

  if (cartLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-[#5F5A52]">
        Loading your shopping bag...
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-[#F3EDE3] text-[#344E41] mx-auto inline-flex items-center justify-center">
          <ShoppingBag className="w-7 h-7" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <h1 className="font-serif text-4xl text-[#252525]">Your bag is empty</h1>
        <p className="text-sm sm:text-base text-[#5F5A52] leading-relaxed">
          Explore hand-twisted bouquets, petite mini wraps, decorative crafts, and
          keepsake boxes made to bloom forever.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            href="/shop"
            className="bg-[#344E41] hover:bg-[#283D33] text-[#FAF7F0] px-8 py-3.5 rounded-full text-sm font-medium inline-flex items-center gap-2 min-h-[48px]"
          >
            Explore the Shop
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/custom-order"
            className="border border-[#344E41] text-[#344E41] px-7 py-3.5 rounded-full text-sm font-medium hover:bg-[#F3EDE3] min-h-[48px] inline-flex items-center"
          >
            Custom Gift Request
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
            Shopping Bag
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#252525] mt-1">
            Your Selections ({cart.itemCount})
          </h1>
        </div>
        <Link href="/shop" className="text-sm font-medium text-[#344E41] hover:text-[#C77D60]">
          ← Continue Shopping
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Line Items */}
        <div className="lg:col-span-8 divide-y divide-[#E5DDD0] border-y border-[#E5DDD0]">
          {cart.items.map((item) => (
            <article key={item.id} className="py-6 flex gap-4 sm:gap-6">
              <Link
                href={`/product/${item.slug}`}
                className="w-24 sm:w-28 aspect-[3/4] rounded-xl overflow-hidden bg-[#F3EDE3] shrink-0"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </Link>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/product/${item.slug}`}
                      className="font-serif text-xl sm:text-2xl text-[#252525] hover:text-[#344E41] leading-snug"
                    >
                      {item.name}
                    </Link>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#5F5A52]">
                      {item.selectedColor && <span>Color: {item.selectedColor}</span>}
                      {item.selectedSize && <span>Size: {item.selectedSize}</span>}
                      {item.isMadeToOrder && (
                        <span className="text-[#344E41] font-medium">
                          Made to Order ({item.leadTimeDays}d)
                        </span>
                      )}
                    </div>
                    {item.personalizationNote && (
                      <p className="mt-1.5 text-xs text-[#4A453E] bg-[#F3EDE3] rounded-lg px-2.5 py-1.5 inline-block">
                        Note: {item.personalizationNote}
                      </p>
                    )}
                  </div>
                  <p className="text-base font-semibold text-[#252525] shrink-0">
                    {formatINR(item.lineSubtotal)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center border border-[#D8CEC0] bg-white rounded-full">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void updateQty(item.id, item.quantity - 1)}
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="w-9 h-9 inline-flex items-center justify-center hover:text-[#344E41]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void updateQty(item.id, item.quantity + 1)}
                      aria-label={`Increase quantity of ${item.name}`}
                      className="w-9 h-9 inline-flex items-center justify-center hover:text-[#344E41]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => void updateQty(item.id, 0)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#5F5A52] hover:text-[#9A3327]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-4">
          <div className="bg-[#F3EDE3]/80 border border-[#E5DDD0] rounded-3xl p-6 sm:p-7 space-y-5 sticky top-28">
            <h2 className="font-serif text-2xl text-[#252525]">Order Summary</h2>

            {/* Coupon Code */}
            <div className="space-y-2">
              {cart.couponCode ? (
                <div className="flex items-center justify-between bg-[#FAF7F0] border border-[#A3B18A] rounded-xl px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#344E41] font-medium">
                    <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                    {cart.couponCode} applied
                  </span>
                  <button
                    type="button"
                    onClick={() => void removeCoupon()}
                    className="text-[#9A3327] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={applyCoupon} className="flex gap-2">
                  <label htmlFor="cart-coupon" className="visually-hidden">
                    Coupon code
                  </label>
                  <input
                    id="cart-coupon"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon code"
                    className="flex-1 bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-4 py-2 text-sm uppercase focus:border-[#344E41] focus:outline-none min-h-[42px]"
                  />
                  <button
                    type="submit"
                    disabled={couponBusy || !couponInput.trim()}
                    className="bg-[#344E41] text-[#FAF7F0] px-5 py-2 rounded-full text-xs font-medium hover:bg-[#283D33] disabled:opacity-50 min-h-[42px]"
                  >
                    Apply
                  </button>
                </form>
              )}
            </div>

            <dl className="space-y-2.5 text-sm border-t border-[#E5DDD0] pt-4">
              <div className="flex justify-between">
                <dt className="text-[#5F5A52]">Subtotal</dt>
                <dd className="font-medium text-[#252525]">{formatINR(cart.subtotal)}</dd>
              </div>
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-[#344E41]">
                  <dt>Discount ({cart.couponCode})</dt>
                  <dd className="font-medium">−{formatINR(cart.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[#5F5A52]">Pickup Fee</dt>
                <dd className="font-medium text-[#344E41]">
                  Free (Shop Pickup)
                </dd>
              </div>
              {cart.taxAmount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-[#5F5A52]">Tax ({cart.taxRatePercent}%)</dt>
                  <dd className="font-medium text-[#252525]">{formatINR(cart.taxAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold border-t border-[#E5DDD0] pt-3 mt-2">
                <dt>Pay at Shop Counter</dt>
                <dd className="text-[#344E41]">{formatINR(cart.totalAmount)}</dd>
              </div>
            </dl>

            <p className="text-xs text-[#5F5A52]">
              No online payment required — reserve now and pay when you pick up from our shop.
            </p>

            <Link
              href="/checkout"
              className="w-full bg-[#344E41] hover:bg-[#283D33] text-[#FAF7F0] py-3.5 rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors min-h-[48px]"
            >
              Reserve for Shop Pickup
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
