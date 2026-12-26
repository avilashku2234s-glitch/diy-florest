import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, logAudit } from "@/lib/db";
import { requireAdmin } from "@/lib/server/auth";
import { syncCommissionsForOrderStatus } from "@/lib/server/referrals";
import { createShiprocketShipment } from "@/lib/server/shiprocket";
import { sendWhatsappOrderNotification } from "@/lib/server/whatsapp";
import {
  generateId,
  getClientIp,
  safeErrorMessage,
  verifySameOrigin,
} from "@/lib/server/security";
import { safeJsonParse, ORDER_STAGES } from "@/lib/utils";

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();
    const orders = db
      .prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 200")
      .all() as Array<Record<string, unknown>>;

    const items = db
      .prepare("SELECT * FROM order_items")
      .all() as Array<{ order_id: string }>;
    const itemMap = new Map<string, Array<{ order_id: string }>>();
    for (const it of items) {
      const arr = itemMap.get(it.order_id) ?? [];
      arr.push(it);
      itemMap.set(it.order_id, arr);
    }

    return NextResponse.json({
      orders: orders.map((o) => ({
        ...o,
        shipping_address: safeJsonParse(String(o.shipping_address_json || "{}"), {}),
        items: itemMap.get(String(o.id)) ?? [],
      })),
    });
  } catch (err) {
    const msg = safeErrorMessage(err);
    return NextResponse.json({ error: msg }, { status: msg.includes("Admin") ? 403 : 401 });
  }
}

const updateOrderSchema = z.object({
  orderId: z.string().min(1),
  action: z
    .enum(["update_status", "confirm_shop_sale", "create_shipment", "update_refund"])
    .default("update_status"),
  orderStatus: z
    .enum([
      "reserved",
      "preparing",
      "ready_for_pickup",
      "completed",
      "placed",
      "confirmed",
      "ready_to_ship",
      "shipped",
      "out_for_delivery",
      "delivered",
      "cancelled",
      "refunded",
    ])
    .optional(),
  trackingNumber: z.string().trim().max(80).optional(),
  courierName: z.string().trim().max(80).optional(),
  note: z.string().trim().max(300).optional(),
  refundStatus: z.enum(["none", "requested", "processing", "refunded", "rejected"]).optional(),
});

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const parsed = updateOrderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid order update payload." }, { status: 400 });
    }
    const db = getDb();
    const order = db
      .prepare("SELECT * FROM orders WHERE id = ?")
      .get(parsed.data.orderId) as Record<string, unknown> | undefined;
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (parsed.data.action === "confirm_shop_sale") {
      const existingInv = String(order.invoice_number || "");
      const invoiceNumber =
        existingInv ||
        `INV-${String(order.order_number).replace(/^DF-/, "")}`;

      db.transaction(() => {
        db.prepare(
          `UPDATE orders
           SET order_status = 'completed',
               payment_status = 'paid',
               invoice_number = ?,
               pickup_confirmed_at = COALESCE(pickup_confirmed_at, datetime('now')),
               pickup_confirmed_by = ?,
               delivered_at = COALESCE(delivered_at, datetime('now')),
               updated_at = datetime('now')
           WHERE id = ?`
        ).run(invoiceNumber, admin.id, parsed.data.orderId);

        db.prepare(
          `INSERT INTO order_status_history (id, order_id, status, note, updated_by)
           VALUES (?, ?, 'completed', ?, ?)`
        ).run(
          generateId("osh"),
          parsed.data.orderId,
          parsed.data.note || `Customer bought & picked up at shop counter. Invoice ${invoiceNumber} issued.`,
          admin.id
        );

        // Immediately approve referral commission so Referrer A can use or collect right away!
        syncCommissionsForOrderStatus(
          db,
          parsed.data.orderId,
          "completed",
          admin.id,
          `Confirmed sale at shop (Invoice ${invoiceNumber}).`
        );
      })();

      logAudit({
        actorUserId: admin.id,
        actorRole: admin.role,
        action: "shop_sale_confirmed",
        entityType: "order",
        entityId: parsed.data.orderId,
        ipAddress: getClientIp(req),
        details: { invoiceNumber, orderNumber: order.order_number },
      });

      return NextResponse.json({ ok: true, invoiceNumber });
    }

    if (parsed.data.action === "create_shipment") {
      const addr = safeJsonParse<{
        house_flat: string;
        street: string;
        landmark?: string;
        city: string;
        state: string;
        pincode: string;
      }>(String(order.shipping_address_json || "{}"), {
        house_flat: "",
        street: "",
        city: "",
        state: "",
        pincode: "",
      });
      const items = db
        .prepare("SELECT product_name AS name, product_sku AS sku, quantity, unit_price AS price FROM order_items WHERE order_id = ?")
        .all(parsed.data.orderId) as Array<{ name: string; sku: string; quantity: number; price: number }>;

      const shipment = await createShiprocketShipment({
        orderNumber: String(order.order_number),
        customerName: String(order.customer_name),
        email: String(order.customer_email),
        phone: String(order.customer_phone),
        address: addr,
        items,
        totalAmount: Number(order.total_amount),
        paymentMethod: String(order.payment_method),
      });

      db.prepare(
        `UPDATE orders SET shiprocket_order_id = ?, shiprocket_shipment_id = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(shipment.orderId, shipment.shipmentId, parsed.data.orderId);

      logAudit({
        actorUserId: admin.id,
        actorRole: admin.role,
        action: "shipment_created",
        entityType: "order",
        entityId: parsed.data.orderId,
        ipAddress: getClientIp(req),
        details: shipment,
      });

      return NextResponse.json({ shipment });
    }

    if (parsed.data.action === "update_refund" && parsed.data.refundStatus) {
      const nextPaymentStatus =
        parsed.data.refundStatus === "refunded" ? "refunded" : String(order.payment_status);
      const nextOrderStatus =
        parsed.data.refundStatus === "refunded" ? "refunded" : String(order.order_status);

      db.transaction(() => {
        db.prepare(
          `UPDATE orders SET refund_status = ?, payment_status = ?, order_status = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(parsed.data.refundStatus, nextPaymentStatus, nextOrderStatus, parsed.data.orderId);

        if (parsed.data.refundStatus === "refunded") {
          syncCommissionsForOrderStatus(
            db,
            parsed.data.orderId,
            "refunded",
            admin.id,
            parsed.data.note || "Order refunded by admin."
          );
        }
      })();

      logAudit({
        actorUserId: admin.id,
        actorRole: admin.role,
        action: "order_refund_updated",
        entityType: "order",
        entityId: parsed.data.orderId,
        ipAddress: getClientIp(req),
        details: { refundStatus: parsed.data.refundStatus },
      });

      return NextResponse.json({ ok: true });
    }

    const nextStatus = parsed.data.orderStatus || String(order.order_status);
    db.transaction(() => {
      db.prepare(
        `UPDATE orders
         SET order_status = ?,
             tracking_number = COALESCE(?, tracking_number),
             courier_name = COALESCE(?, courier_name),
             delivered_at = CASE WHEN ? = 'delivered' AND delivered_at IS NULL THEN datetime('now') ELSE delivered_at END,
             cancelled_at = CASE WHEN ? = 'cancelled' AND cancelled_at IS NULL THEN datetime('now') ELSE cancelled_at END,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        nextStatus,
        parsed.data.trackingNumber !== undefined ? parsed.data.trackingNumber : null,
        parsed.data.courierName !== undefined ? parsed.data.courierName : null,
        nextStatus,
        nextStatus,
        parsed.data.orderId
      );

      db.prepare(
        `INSERT INTO order_status_history (id, order_id, status, note, updated_by)
         VALUES (?, ?, ?, ?, ?)`
      ).run(
        generateId("osh"),
        parsed.data.orderId,
        nextStatus,
        parsed.data.note || `Status updated to ${nextStatus.replace(/_/g, " ")}.`,
        admin.id
      );

      // Sync referral commissions on delivered/cancelled/refunded
      syncCommissionsForOrderStatus(
        db,
        parsed.data.orderId,
        nextStatus,
        admin.id,
        parsed.data.note
      );
    })();

    const stageLabel =
      ORDER_STAGES.find((s) => s.key === nextStatus)?.label || nextStatus;
    void sendWhatsappOrderNotification({
      recipientPhone: String(order.customer_phone),
      orderNumber: String(order.order_number),
      statusLabel: stageLabel,
    });

    logAudit({
      actorUserId: admin.id,
      actorRole: admin.role,
      action: "order_status_updated",
      entityType: "order",
      entityId: parsed.data.orderId,
      ipAddress: getClientIp(req),
      details: {
        nextStatus,
        trackingNumber: parsed.data.trackingNumber,
        courierName: parsed.data.courierName,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = safeErrorMessage(err);
    return NextResponse.json({ error: msg }, { status: msg.includes("Admin") ? 403 : 400 });
  }
}
