import { NextRequest, NextResponse } from "next/server";
import { getDb, getStoreSettings } from "@/lib/db";
import { getCurrentUser } from "@/lib/server/auth";
import { checkRateLimit, getClientIp } from "@/lib/server/security";

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`track:${ip}`, 30, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many tracking requests. Please wait a moment." },
      { status: 429 }
    );
  }

  const orderNumber = (req.nextUrl.searchParams.get("orderNumber") || "").trim().toUpperCase();
  const phone = (req.nextUrl.searchParams.get("phone") || "").replace(/\D/g, "").slice(-10);

  if (!orderNumber) {
    return NextResponse.json({ error: "Please enter your Order ID." }, { status: 400 });
  }

  const db = getDb();
  const user = await getCurrentUser();
  const settings = getStoreSettings();

  const order = db
    .prepare(
      `SELECT id, order_number, invoice_number, user_id, customer_name, customer_email, customer_phone,
              order_status, payment_method, payment_status,
              subtotal, discount_amount, commission_redeemed, tax_amount, total_amount,
              estimated_delivery_date, pickup_confirmed_at, created_at, updated_at
       FROM orders WHERE UPPER(order_number) = ?`
    )
    .get(orderNumber) as Record<string, unknown> | undefined;

  if (!order) {
    return NextResponse.json(
      { error: "No order found matching that Order ID and mobile number." },
      { status: 404 }
    );
  }

  const isOwner = user && (user.role === "admin" || order.user_id === user.id);
  const orderPhone = String(order.customer_phone || "").replace(/\D/g, "").slice(-10);
  const phoneMatches = phone.length === 10 && phone === orderPhone;

  if (!isOwner && !phoneMatches) {
    return NextResponse.json(
      { error: "Please enter the 10-digit mobile number used when placing this order." },
      { status: 403 }
    );
  }

  const history = db
    .prepare(
      "SELECT status, note, created_at FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC"
    )
    .all(String(order.id));

  const items = db
    .prepare(
      "SELECT product_name, product_image, product_sku, quantity, unit_price, line_subtotal, selected_color, selected_size, personalization_note FROM order_items WHERE order_id = ?"
    )
    .all(String(order.id));

  return NextResponse.json({
    order: {
      order_number: order.order_number,
      invoice_number: order.invoice_number,
      customer_name: order.customer_name,
      customer_email: order.customer_email,
      customer_phone: order.customer_phone,
      order_status: order.order_status,
      payment_method: order.payment_method,
      payment_status: order.payment_status,
      subtotal: order.subtotal,
      discount_amount: order.discount_amount,
      commission_redeemed: order.commission_redeemed,
      tax_amount: order.tax_amount,
      total_amount: order.total_amount,
      estimated_delivery_date: order.estimated_delivery_date,
      pickup_confirmed_at: order.pickup_confirmed_at,
      created_at: order.created_at,
    },
    shop: {
      shop_name: settings.shop_name || "DIY Florest Handmade Studio",
      business_address: settings.business_address || "",
      shop_landmark: settings.shop_landmark || "",
      shop_maps_url: settings.shop_maps_url || "",
      support_hours: settings.support_hours || "",
      contact_phone: settings.contact_phone || "",
      gstin: settings.gstin || "",
    },
    history,
    items,
  });
}
