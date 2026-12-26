import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, logAudit } from "@/lib/db";
import {
  verifyDemoPaymentSignature,
  verifyRazorpayPaymentSignature,
} from "@/lib/server/razorpay";
import { createOrderCommissions } from "@/lib/server/referrals";
import { getOrCreateCartId } from "@/lib/server/cart";
import { generateId, getClientIp, verifySameOrigin } from "@/lib/server/security";

const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Incomplete payment verification payload." },
      { status: 400 }
    );
  }

  const db = getDb();
  const order = db
    .prepare(
      `SELECT id, order_number, total_amount, payment_status, payment_mode, razorpay_order_id, user_id
       FROM orders WHERE id = ?`
    )
    .get(parsed.data.orderId) as
    | {
        id: string;
        order_number: string;
        total_amount: number;
        payment_status: string;
        payment_mode: "live" | "test" | "demo" | "cod";
        razorpay_order_id: string | null;
        user_id: string | null;
      }
    | undefined;

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  if (order.razorpay_order_id !== parsed.data.razorpayOrderId) {
    return NextResponse.json(
      { error: "Payment order mismatch — verification rejected." },
      { status: 400 }
    );
  }

  // Idempotent guard: already verified
  if (order.payment_status === "paid") {
    return NextResponse.json({
      verified: true,
      orderId: order.id,
      orderNumber: order.order_number,
      alreadyProcessed: true,
    });
  }

  let signatureValid = false;
  if (order.payment_mode === "demo") {
    signatureValid = verifyDemoPaymentSignature(
      order.id,
      parsed.data.razorpayOrderId,
      parsed.data.razorpaySignature
    );
  } else {
    signatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: parsed.data.razorpayOrderId,
      razorpayPaymentId: parsed.data.razorpayPaymentId,
      signature: parsed.data.razorpaySignature,
    });
  }

  if (!signatureValid) {
    logAudit({
      actorUserId: order.user_id,
      action: "payment_verification_failed",
      entityType: "order",
      entityId: order.id,
      ipAddress: getClientIp(req),
      details: { razorpayOrderId: parsed.data.razorpayOrderId },
    });
    return NextResponse.json(
      { error: "Payment signature verification failed. Order was NOT marked paid." },
      { status: 400 }
    );
  }

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE orders
       SET payment_status = 'paid',
           razorpay_payment_id = ?,
           order_status = 'confirmed',
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(parsed.data.razorpayPaymentId, order.id);

    db.prepare(
      `INSERT OR IGNORE INTO payments (
        id, order_id, provider, provider_order_id, provider_payment_id,
        amount, currency, status, signature_verified, mode
      ) VALUES (?, ?, ?, ?, ?, ?, 'INR', 'captured', 1, ?)`
    ).run(
      generateId("pay"),
      order.id,
      order.payment_mode === "demo" ? "demo_razorpay" : "razorpay",
      parsed.data.razorpayOrderId,
      parsed.data.razorpayPaymentId,
      order.total_amount,
      order.payment_mode
    );

    db.prepare(
      `INSERT INTO order_status_history (id, order_id, status, note, updated_by)
       VALUES (?, ?, 'confirmed', ?, 'payment_verifier')`
    ).run(
      generateId("osh"),
      order.id,
      order.payment_mode === "demo"
        ? "Demo payment signature verified (not a live bank charge)."
        : "Razorpay payment signature verified on server."
    );

    // Idempotent referral commission creation
    createOrderCommissions(db, order.id);
  });
  tx();

  // Clear active shopping cart after verified payment
  const { cartId } = await getOrCreateCartId(false);
  if (cartId) {
    db.prepare("DELETE FROM cart_items WHERE cart_id = ?").run(cartId);
    db.prepare("UPDATE carts SET coupon_code = NULL, referral_code = NULL WHERE id = ?").run(
      cartId
    );
  }

  logAudit({
    actorUserId: order.user_id,
    action: "payment_verified",
    entityType: "order",
    entityId: order.id,
    ipAddress: getClientIp(req),
    details: { mode: order.payment_mode, paymentId: parsed.data.razorpayPaymentId },
  });

  return NextResponse.json({
    verified: true,
    orderId: order.id,
    orderNumber: order.order_number,
    mode: order.payment_mode,
  });
}
