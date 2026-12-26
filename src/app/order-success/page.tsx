import React from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, Clock, ExternalLink, Store } from "lucide-react";
import { getDb, getStoreSettings } from "@/lib/db";
import { formatINR } from "@/lib/utils";
import { PrintableInvoice } from "@/components/PrintableInvoice";

export const dynamic = "force-dynamic";

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const sp = await searchParams;
  const orderNumber = (sp.order || "").trim().toUpperCase();
  const db = getDb();
  const settings = getStoreSettings();

  const order = orderNumber
    ? (db
        .prepare("SELECT * FROM orders WHERE UPPER(order_number) = ?")
        .get(orderNumber) as Record<string, unknown> | undefined)
    : undefined;

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-serif text-4xl text-[#252525]">Order lookup unavailable</h1>
        <p className="text-sm text-[#5F5A52]">
          We could not find a shop pickup reservation matching that reference.
        </p>
        <Link href="/track-order" className="inline-block bg-[#344E41] text-[#FAF7F0] px-7 py-3 rounded-full text-sm font-medium">
          Check Order Status
        </Link>
      </div>
    );
  }

  const items = db
    .prepare(
      "SELECT product_name, product_sku, quantity, unit_price, line_subtotal, selected_color, selected_size FROM order_items WHERE order_id = ?"
    )
    .all(String(order.id)) as Array<{
    product_name: string;
    product_sku: string;
    quantity: number;
    unit_price: number;
    line_subtotal: number;
    selected_color: string;
    selected_size: string;
  }>;

  const isCompleted = order.order_status === "completed";

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {isCompleted ? (
        <div className="space-y-4">
          <p className="text-center text-xs uppercase tracking-[0.22em] text-[#344E41] font-semibold">
            Purchase Confirmed at Shop Counter — Your Official Invoice
          </p>
          <PrintableInvoice
            data={{
              order_number: String(order.order_number),
              invoice_number: String(order.invoice_number || `INV-${order.order_number}`),
              customer_name: String(order.customer_name),
              customer_email: String(order.customer_email),
              customer_phone: String(order.customer_phone),
              order_status: String(order.order_status),
              payment_status: String(order.payment_status),
              subtotal: Number(order.subtotal),
              discount_amount: Number(order.discount_amount || 0),
              commission_redeemed: Number(order.commission_redeemed || 0),
              tax_amount: Number(order.tax_amount || 0),
              total_amount: Number(order.total_amount),
              created_at: String(order.created_at),
              pickup_confirmed_at: order.pickup_confirmed_at
                ? String(order.pickup_confirmed_at)
                : null,
              items,
              shop: {
                shop_name: settings.shop_name || "DIY Florest Handmade Studio",
                business_address: settings.business_address || "",
                contact_phone: settings.contact_phone || "",
                gstin: settings.gstin || "",
              },
            }}
          />
        </div>
      ) : (
        <div className="bg-white border border-[#E5DDD0] rounded-3xl p-7 sm:p-10 space-y-7 shadow-sm">
          <div className="text-center space-y-3 pb-6 border-b border-[#E5DDD0]">
            <CheckCircle2 className="w-12 h-12 text-[#344E41] mx-auto" strokeWidth={1.6} />
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#344E41] font-semibold">
              Order Confirmed · Reserved for Shop Pickup
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-[#252525]">
              Your blooms are reserved!
            </h1>
            <p className="text-sm text-[#5F5A52]">
              Pickup Order ID:{" "}
              <strong className="text-[#252525] font-semibold text-base">
                {String(order.order_number)}
              </strong>
            </p>
          </div>

          {/* Shop Pickup Location Box */}
          <div className="bg-[#F3EDE3] border border-[#D8CEC0] rounded-2xl p-5 sm:p-6 space-y-2.5">
            <p className="text-xs uppercase tracking-[0.16em] text-[#344E41] font-semibold inline-flex items-center gap-1.5">
              <Store className="w-4 h-4" aria-hidden="true" />
              Visit Our Shop To Collect & Pay
            </p>
            <h2 className="font-serif text-2xl text-[#252525]">
              {settings.shop_name || "DIY Florest Handmade Studio"}
            </h2>
            <p className="text-sm text-[#4A453E] flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#344E41] mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                {settings.business_address || "Shop address configured in Admin → Store Settings."}
                {settings.shop_landmark &&
                !settings.shop_landmark.toLowerCase().includes("configure")
                  ? ` (${settings.shop_landmark})`
                  : ""}
              </span>
            </p>
            {settings.support_hours && (
              <p className="text-xs text-[#5F5A52] flex items-center gap-2">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{settings.support_hours}</span>
              </p>
            )}
            {settings.shop_maps_url && (
              <div className="pt-1">
                <a
                  href={settings.shop_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#344E41] text-[#FAF7F0] px-5 py-2 rounded-full text-xs font-medium hover:bg-[#283D33]"
                >
                  Get Directions on Google Maps <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
            <p className="text-xs text-[#5F5A52] pt-2 border-t border-[#D8CEC0]">
              {settings.shop_pickup_note ||
                "Please show your Order ID at the counter. Once you pick up and pay, your full digital invoice will unlock on this page and inside My Orders."}
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-2xl text-[#252525]">Reserved Items</h2>
            <ul className="divide-y divide-[#E5DDD0]">
              {items.map((it, idx) => (
                <li key={idx} className="py-3 flex justify-between text-sm">
                  <div>
                    <p className="font-medium text-[#252525]">
                      {it.product_name} × {it.quantity}
                    </p>
                    <p className="text-xs text-[#5F5A52]">
                      {[it.selected_color, it.selected_size].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <span className="font-medium">{formatINR(it.line_subtotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="border-t border-[#E5DDD0] pt-3 space-y-1 text-sm">
              {Number(order.discount_amount || 0) > 0 && (
                <div className="flex justify-between text-[#344E41]">
                  <dt>Coupon Discount</dt>
                  <dd>−{formatINR(Number(order.discount_amount))}</dd>
                </div>
              )}
              {Number(order.commission_redeemed || 0) > 0 && (
                <div className="flex justify-between text-[#344E41]">
                  <dt>Commission Credit Applied</dt>
                  <dd>−{formatINR(Number(order.commission_redeemed))}</dd>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold pt-1">
                <dt>Payable at Shop Counter</dt>
                <dd className="text-[#344E41]">{formatINR(Number(order.total_amount))}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3 print:hidden">
        <Link
          href={`/track-order?order=${encodeURIComponent(String(order.order_number))}`}
          className="flex-1 text-center bg-[#344E41] text-[#FAF7F0] py-3.5 rounded-full text-sm font-medium hover:bg-[#283D33] min-h-[48px] inline-flex items-center justify-center"
        >
          View Order Status & Invoice
        </Link>
        <Link
          href="/shop"
          className="flex-1 text-center border border-[#344E41] text-[#344E41] py-3.5 rounded-full text-sm font-medium hover:bg-[#F3EDE3] min-h-[48px] inline-flex items-center justify-center"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
