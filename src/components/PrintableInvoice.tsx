"use client";

import React from "react";
import { Printer, CheckCircle2 } from "lucide-react";
import { formatDateTime, formatINR } from "@/lib/utils";
import { BrandLogo } from "./Logo";

export interface InvoiceData {
  order_number: string;
  invoice_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  order_status: string;
  payment_status: string;
  subtotal: number;
  discount_amount: number;
  commission_redeemed: number;
  tax_amount: number;
  total_amount: number;
  created_at: string;
  pickup_confirmed_at: string | null;
  items: Array<{
    product_name: string;
    product_sku?: string;
    quantity: number;
    unit_price: number;
    line_subtotal: number;
    selected_color?: string;
    selected_size?: string;
  }>;
  shop: {
    shop_name: string;
    business_address: string;
    contact_phone?: string;
    gstin?: string;
  };
}

export function PrintableInvoice({ data }: { data: InvoiceData }) {
  return (
    <div className="bg-white border border-[#E5DDD0] rounded-3xl p-6 sm:p-10 space-y-7 shadow-sm print:shadow-none print:border-0 print:p-0">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5DDD0] pb-6">
        <div className="space-y-2">
          <BrandLogo />
          <p className="text-xs text-[#5F5A52] max-w-xs leading-relaxed">
            {data.shop.shop_name}
            <br />
            {data.shop.business_address}
            {data.shop.contact_phone ? ` · Ph: ${data.shop.contact_phone}` : ""}
            {data.shop.gstin ? ` · GSTIN: ${data.shop.gstin}` : ""}
          </p>
        </div>

        <div className="text-left sm:text-right space-y-1">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#5F5A52]">
            Tax / Retail Invoice
          </p>
          <p className="font-serif text-3xl text-[#252525]">
            {data.invoice_number || `INV-${data.order_number}`}
          </p>
          <p className="text-xs text-[#5F5A52]">
            Order Ref: {data.order_number}
          </p>
          <span className="inline-flex items-center gap-1 bg-[#E6EFE8] text-[#344E41] text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full mt-1">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            Paid at Shop Counter
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm bg-[#FAF7F0] rounded-2xl p-4 sm:p-5">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#5F5A52]">Billed To</p>
          <p className="font-semibold text-[#252525]">{data.customer_name}</p>
          <p className="text-xs text-[#5F5A52]">Mobile: {data.customer_phone}</p>
          <p className="text-xs text-[#5F5A52]">Email: {data.customer_email}</p>
        </div>
        <div className="space-y-1 sm:text-right">
          <p className="text-[11px] uppercase tracking-wider text-[#5F5A52]">Dates</p>
          <p className="text-xs text-[#4A453E]">Reserved: {formatDateTime(data.created_at)}</p>
          <p className="text-xs text-[#4A453E]">
            Picked Up & Paid: {formatDateTime(data.pickup_confirmed_at || data.created_at)}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-[#D8CEC0] text-left text-xs uppercase tracking-wider text-[#5F5A52]">
              <th className="py-3 pr-3">Item</th>
              <th className="py-3 px-2 text-center">Qty</th>
              <th className="py-3 px-2 text-right">Rate</th>
              <th className="py-3 pl-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3EDE3]">
            {data.items.map((it, idx) => (
              <tr key={idx}>
                <td className="py-3.5 pr-3">
                  <p className="font-medium text-[#252525]">{it.product_name}</p>
                  <p className="text-xs text-[#5F5A52]">
                    {[it.product_sku, it.selected_color, it.selected_size]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </td>
                <td className="py-3.5 px-2 text-center">{it.quantity}</td>
                <td className="py-3.5 px-2 text-right">{formatINR(it.unit_price)}</td>
                <td className="py-3.5 pl-2 text-right font-medium">{formatINR(it.line_subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-[#E5DDD0] pt-4 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-5">
        <p className="text-xs text-[#5F5A52] max-w-sm">
          Thank you for supporting handmade art at DIY Florest. Every bloom is crafted by hand to last across seasons.
        </p>

        <dl className="w-full sm:w-64 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-[#5F5A52]">Subtotal</dt>
            <dd>{formatINR(data.subtotal)}</dd>
          </div>
          {data.discount_amount > 0 && (
            <div className="flex justify-between text-[#344E41]">
              <dt>Discount</dt>
              <dd>−{formatINR(data.discount_amount)}</dd>
            </div>
          )}
          {data.commission_redeemed > 0 && (
            <div className="flex justify-between text-[#344E41]">
              <dt>Commission Credit</dt>
              <dd>−{formatINR(data.commission_redeemed)}</dd>
            </div>
          )}
          {data.tax_amount > 0 && (
            <div className="flex justify-between">
              <dt className="text-[#5F5A52]">Tax</dt>
              <dd>{formatINR(data.tax_amount)}</dd>
            </div>
          )}
          <div className="flex justify-between text-base font-semibold border-t border-[#D8CEC0] pt-2 mt-1">
            <dt>Total Paid</dt>
            <dd className="text-[#344E41]">{formatINR(data.total_amount)}</dd>
          </div>
        </dl>
      </div>

      <div className="print:hidden pt-3 flex justify-end">
        <button
          type="button"
          onClick={() => window.print()}
          className="bg-[#344E41] hover:bg-[#283D33] text-[#FAF7F0] px-6 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-2"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          Print / Download Invoice (PDF)
        </button>
      </div>
    </div>
  );
}
