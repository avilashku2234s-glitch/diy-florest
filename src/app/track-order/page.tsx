"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Search, MapPin, ExternalLink } from "lucide-react";
import { ORDER_STAGES, formatDateTime, formatINR } from "@/lib/utils";
import { PrintableInvoice } from "@/components/PrintableInvoice";

interface TrackedOrder {
  order: {
    order_number: string;
    invoice_number: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    order_status: string;
    payment_method: string;
    payment_status: string;
    subtotal: number;
    discount_amount: number;
    commission_redeemed: number;
    tax_amount: number;
    total_amount: number;
    estimated_delivery_date: string | null;
    pickup_confirmed_at: string | null;
    created_at: string;
  };
  shop: {
    shop_name: string;
    business_address: string;
    shop_landmark: string;
    shop_maps_url: string;
    support_hours: string;
    contact_phone: string;
    gstin: string;
  };
  history: Array<{ status: string; note: string; created_at: string }>;
  items: Array<{
    product_name: string;
    product_sku: string;
    quantity: number;
    unit_price: number;
    line_subtotal: number;
    selected_color: string;
    selected_size: string;
  }>;
}

function TrackInner() {
  const sp = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(sp.get("order") || "");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const performLookup = async (ord: string, ph: string) => {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const qs = new URLSearchParams({ orderNumber: ord });
      if (ph.trim()) qs.set("phone", ph.trim());
      const res = await fetch(`/api/orders/track?${qs.toString()}`, { cache: "no-store" });
      const data = (await res.json()) as TrackedOrder & { error?: string };
      if (!res.ok) setError(data.error || "Order not found.");
      else setResult(data);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const pre = sp.get("order");
    if (pre) void performLookup(pre, "");
  }, [sp]);

  const currentIdx = result
    ? ORDER_STAGES.findIndex((s) => s.key === result.order.order_status)
    : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="text-center space-y-2.5 print:hidden">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
          Shop Pickup Status & Invoice
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#252525]">
          Track Your Pickup Order
        </h1>
        <p className="text-sm text-[#5F5A52] max-w-md mx-auto">
          Enter your Order ID and 10-digit mobile number (or sign in) to check pickup status, shop location, and download your invoice once purchased.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void performLookup(orderNumber, phone);
        }}
        className="print:hidden bg-white border border-[#E5DDD0] rounded-3xl p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <div className="sm:col-span-5">
          <label htmlFor="trk-id" className="visually-hidden">Order ID</label>
          <input
            id="trk-id"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="Order ID (e.g. DF-202612-...)"
            className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-4 py-3 text-sm uppercase min-h-[46px]"
          />
        </div>
        <div className="sm:col-span-4">
          <label htmlFor="trk-phone" className="visually-hidden">Mobile number</label>
          <input
            id="trk-phone"
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
            placeholder="10-digit mobile"
            className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-4 py-3 text-sm min-h-[46px]"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-[#344E41] text-[#FAF7F0] rounded-full py-3 text-sm font-medium inline-flex items-center justify-center gap-1.5 min-h-[46px]"
          >
            <Search className="w-4 h-4" />
            {busy ? "..." : "Check"}
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="bg-[#FDF3F1] border border-[#E8BDB7] text-[#8F2D22] text-sm rounded-2xl p-4 text-center">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-7">
          <div className="print:hidden bg-white border border-[#E5DDD0] rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap justify-between items-start gap-4 border-b border-[#E5DDD0] pb-5">
              <div>
                <h2 className="font-serif text-3xl text-[#252525]">{result.order.order_number}</h2>
                <p className="text-xs text-[#5F5A52] mt-1">
                  Total: {formatINR(result.order.total_amount)} ·{" "}
                  {result.order.payment_status === "paid" ? "Paid at Shop Counter" : "Pay at Shop Pickup"}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#344E41] bg-[#E6EFE8] px-3 py-1 rounded-full uppercase tracking-wider">
                {result.order.order_status.replace(/_/g, " ")}
              </span>
            </div>

            {result.order.order_status === "cancelled" || result.order.order_status === "refunded" ? (
              <div className="bg-[#FDF3F1] border border-[#E8BDB7] rounded-2xl p-5 text-sm text-[#8F2D22]">
                This order has been marked as <strong>{result.order.order_status}</strong>.
              </div>
            ) : (
              <ol className="space-y-4">
                {ORDER_STAGES.map((stage, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <li key={stage.key} className="flex items-start gap-4">
                      <span
                        className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 text-xs font-semibold ${
                          done
                            ? "bg-[#344E41] text-[#FAF7F0]"
                            : "bg-[#F3EDE3] text-[#5F5A52] border border-[#E5DDD0]"
                        }`}
                      >
                        {done ? <Check className="w-4 h-4" /> : idx + 1}
                      </span>
                      <div>
                        <p className={`text-sm font-medium ${done ? "text-[#252525]" : "text-[#7E776D]"}`}>
                          {stage.label}
                        </p>
                        <p className="text-xs text-[#5F5A52]">{stage.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="bg-[#F3EDE3] rounded-2xl p-4 text-xs space-y-1.5">
              <p className="font-semibold text-[#344E41] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Shop Location: {result.shop.shop_name}
              </p>
              <p className="text-[#4A453E]">{result.shop.business_address}</p>
              {result.shop.shop_maps_url && (
                <a href={result.shop.shop_maps_url} target="_blank" rel="noopener noreferrer" className="text-[#344E41] underline inline-flex items-center gap-1">
                  Google Maps Directions <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {result.history.length > 0 && (
              <ul className="border-t border-[#E5DDD0] pt-4 space-y-2 text-xs text-[#5F5A52]">
                {result.history.map((h, i) => (
                  <li key={i} className="flex justify-between gap-4">
                    <span>
                      <strong className="text-[#252525] capitalize">{h.status.replace(/_/g, " ")}</strong> — {h.note}
                    </span>
                    <span className="shrink-0">{formatDateTime(h.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Unlock Full Printable Invoice automatically once Admin confirms purchase at shop! */}
          {result.order.order_status === "completed" && (
            <PrintableInvoice
              data={{
                ...result.order,
                items: result.items,
                shop: result.shop,
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-[#5F5A52]">Loading...</div>}>
      <TrackInner />
    </Suspense>
  );
}
