import { NextRequest, NextResponse } from "next/server";
import { getDb, logAudit } from "@/lib/db";
import { verifyRazorpayWebhookSignature } from "@/lib/server/razorpay";
import {
  createOrderCommissions,
  syncCommissionsForOrderStatus,
} from "@/lib/server/referrals";
import { generateId, sha256 } from "@/lib/server/security";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") || "";

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string; amount?: number; currency?: string } };
      refund?: { entity?: { payment_id?: string } };
    };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const eventId =
    req.headers.get("x-razorpay-event-id") || sha256(`${payload.event}:${rawBody}`);
  const db = getDb();

  // Strict idempotency guard — duplicate webhook events cannot double-process or double-create commissions
  const existingEvent = db
    .prepare("SELECT id FROM payment_events WHERE event_id = ?")
    .get(eventId) as { id: string } | undefined;

  if (existingEvent) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const tx = db.transaction(() => {
    db.prepare(
      "INSERT INTO payment_events (id, event_id, event_type, payload_hash) VALUES (?, ?, ?, ?)"
    ).run(generateId("pevt"), eventId, payload.event || "unknown", sha256(rawBody));

    if (payload.event === "payment.captured") {
      const entity = payload.payload?.payment?.entity;
      if (entity?.order_id && entity?.id) {
        const order = db
          .prepare("SELECT id, total_amount FROM orders WHERE razorpay_order_id = ?")
          .get(entity.order_id) as { id: string; total_amount: number } | undefined;

        if (
          order &&
          entity.currency === "INR" &&
          Math.round(order.total_amount * 100) === entity.amount
        ) {
          db.prepare(
            `UPDATE orders SET payment_status = 'paid', razorpay_payment_id = ?, order_status = CASE WHEN order_status = 'placed' THEN 'confirmed' ELSE order_status END, updated_at = datetime('now') WHERE id = ?`
          ).run(entity.id, order.id);

          db.prepare(
            `INSERT OR IGNORE INTO payments (id, order_id, provider, provider_order_id, provider_payment_id, amount, currency, status, signature_verified, mode)
             VALUES (?, ?, 'razorpay_webhook', ?, ?, ?, 'INR', 'captured', 1, 'live')`
          ).run(generateId("pay"), order.id, entity.order_id, entity.id, order.total_amount);

          createOrderCommissions(db, order.id);
        }
      }
    } else if (payload.event === "refund.processed") {
      const payId = payload.payload?.refund?.entity?.payment_id;
      if (payId) {
        const order = db
          .prepare("SELECT id FROM orders WHERE razorpay_payment_id = ?")
          .get(payId) as { id: string } | undefined;
        if (order) {
          db.prepare(
            `UPDATE orders SET payment_status = 'refunded', order_status = 'refunded', refund_status = 'refunded', updated_at = datetime('now') WHERE id = ?`
          ).run(order.id);
          syncCommissionsForOrderStatus(db, order.id, "refunded", null, "Refund confirmed via Razorpay webhook.");
        }
      }
    }
  });
  tx();

  logAudit({
    actorRole: "webhook",
    action: "razorpay_webhook_processed",
    entityType: "payment_event",
    entityId: eventId,
    details: { event: payload.event },
  });

  return NextResponse.json({ received: true });
}
