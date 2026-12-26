"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { CheckCircle2, Store, FileText } from "lucide-react";
import { formatDateTime, formatINR, ORDER_STAGES } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

interface AdminOrder {
  id: string;
  order_number: string;
  invoice_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  order_status: string;
  payment_status: string;
  commission_redeemed: number;
  total_amount: number;
  notes: string;
  referral_code_used: string | null;
  created_at: string;
  items: Array<{ product_name: string; quantity: number; unit_price: number; personalization_note: string }>;
}

export default function AdminOrdersPage() {
  const { showToast } = useApp();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/orders", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { orders: AdminOrder[] };
      setOrders(data.orders);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmShopSale = async (o: AdminOrder) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: o.id, action: "confirm_shop_sale" }),
    });
    const data = (await res.json()) as { invoiceNumber?: string; error?: string };
    if (res.ok) {
      showToast(
        `Sale confirmed! Invoice ${data.invoiceNumber} unlocked & referral commission approved.`
      );
      await load();
    } else {
      showToast(data.error || "Could not confirm sale.", "error");
    }
  };

  const updateOrder = async (o: AdminOrder, nextStatus?: string) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: o.id,
        action: "update_status",
        orderStatus: nextStatus || selectedStatus[o.id] || o.order_status,
      }),
    });
    if (res.ok) {
      showToast(`Order ${o.order_number} updated.`);
      await load();
    } else {
      showToast("Failed to update order.", "error");
    }
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
          Offline Shop Pickup Queue
        </p>
        <h1 className="font-serif text-4xl text-[#252525] mt-1">
          Orders & Pickup Confirmation
        </h1>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white border border-[#E5DDD0] rounded-3xl p-10 text-center text-sm text-[#5F5A52]">
          No pickup reservations yet. When customers reserve an order online, their name, phone, email, and items appear here instantly.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <article key={o.id} className="bg-white border border-[#E5DDD0] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap justify-between gap-3 border-b border-[#F3EDE3] pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif text-2xl text-[#252525]">{o.order_number}</h2>
                    <span
                      className={`text-[11px] uppercase px-2.5 py-0.5 rounded-full font-semibold ${
                        o.order_status === "completed"
                          ? "bg-[#E6EFE8] text-[#344E41]"
                          : o.order_status === "cancelled"
                          ? "bg-[#FDF3F1] text-[#8F2D22]"
                          : "bg-[#FCEEE4] text-[#9B5125]"
                      }`}
                    >
                      {o.order_status.replace(/_/g, " ")}
                    </span>
                    {o.invoice_number && (
                      <span className="text-[11px] font-mono bg-[#FAF7F0] border border-[#E5DDD0] px-2 py-0.5 rounded-full text-[#344E41]">
                        {o.invoice_number}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#252525] font-medium">
                    {o.customer_name} · <span className="font-normal text-[#4A453E]">{o.customer_phone}</span> · <span className="font-normal text-[#5F5A52]">{o.customer_email}</span>
                  </p>
                  <p className="text-xs text-[#5F5A52]">
                    Reserved {formatDateTime(o.created_at)}
                    {o.referral_code_used ? ` · Referred by code: ${o.referral_code_used}` : ""}
                  </p>
                </div>

                <div className="text-right text-sm">
                  <p className="font-serif text-2xl font-semibold text-[#344E41]">
                    {formatINR(o.total_amount)}
                  </p>
                  <p className="text-xs text-[#5F5A52]">
                    {o.payment_status === "paid" ? "Paid at Shop Counter" : "To Pay at Shop"}
                  </p>
                  {Number(o.commission_redeemed || 0) > 0 && (
                    <p className="text-[11px] text-[#344E41]">
                      Credit used: {formatINR(o.commission_redeemed)}
                    </p>
                  )}
                </div>
              </div>

              <ul className="text-xs text-[#4A453E] space-y-1">
                {o.items.map((it, i) => (
                  <li key={i}>
                    • <strong>{it.product_name}</strong> × {it.quantity} ({formatINR(it.unit_price)})
                    {it.personalization_note ? ` — Note: "${it.personalization_note}"` : ""}
                  </li>
                ))}
              </ul>
              {o.notes && (
                <p className="text-xs bg-[#FAF7F0] rounded-xl px-3 py-2 text-[#4A453E]">
                  Customer Note: {o.notes}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {o.order_status !== "completed" && o.order_status !== "cancelled" && (
                  <button
                    type="button"
                    onClick={() => void confirmShopSale(o)}
                    className="bg-[#344E41] hover:bg-[#283D33] text-[#FAF7F0] px-5 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Confirm Purchased at Shop & Issue Invoice
                  </button>
                )}
                {o.order_status === "reserved" && (
                  <button
                    type="button"
                    onClick={() => void updateOrder(o, "ready_for_pickup")}
                    className="border border-[#344E41] text-[#344E41] px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#F3EDE3]"
                  >
                    <Store className="w-3.5 h-3.5" /> Mark Ready for Pickup
                  </button>
                )}
                {o.order_status === "completed" && (
                  <Link
                    href={`/order-success?order=${encodeURIComponent(o.order_number)}`}
                    target="_blank"
                    className="border border-[#344E41] text-[#344E41] px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#F3EDE3]"
                  >
                    <FileText className="w-3.5 h-3.5" /> View / Print Invoice
                  </Link>
                )}

                <select
                  value={selectedStatus[o.id] ?? o.order_status}
                  onChange={(e) => setSelectedStatus({ ...selectedStatus, [o.id]: e.target.value })}
                  className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-3 py-1.5 text-xs ml-auto"
                >
                  {ORDER_STAGES.map((s) => (
                    <option key={s.key} value={s.key}>{s.label}</option>
                  ))}
                  <option value="cancelled">Cancelled (Reverses Commission)</option>
                </select>
                <button
                  type="button"
                  onClick={() => void updateOrder(o)}
                  className="bg-[#F3EDE3] text-[#252525] px-4 py-1.5 rounded-full text-xs font-medium hover:bg-[#E5DDD0]"
                >
                  Update Status
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
