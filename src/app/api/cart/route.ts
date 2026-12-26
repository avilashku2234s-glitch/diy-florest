import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  computeCartSummary,
  getOrCreateCartId,
  validateCouponCode,
} from "@/lib/server/cart";
import { CART_COOKIE_NAME, getCurrentUser } from "@/lib/server/auth";
import { serverEnv } from "@/lib/server/env";
import { validateReferralCode, getReferralSettings } from "@/lib/server/referrals";
import { generateId, sanitizeText, verifySameOrigin } from "@/lib/server/security";

function attachCartCookie(res: NextResponse, newKey?: string): NextResponse {
  if (newKey) {
    res.cookies.set(CART_COOKIE_NAME, newKey, {
      httpOnly: true,
      sameSite: "lax",
      secure: serverEnv.isProduction && serverEnv.appUrl.startsWith("https://"),
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });
  }
  return res;
}

export async function GET() {
  const { cartId } = await getOrCreateCartId(false);
  const summary = await computeCartSummary(cartId);
  return NextResponse.json(summary);
}

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(25).default(1),
  selectedColor: z.string().max(80).optional().default(""),
  selectedSize: z.string().max(80).optional().default(""),
  personalizationNote: z.string().max(300).optional().default(""),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const body = await req.json();
  const parsed = addItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid cart item." },
      { status: 400 }
    );
  }

  const db = getDb();
  const prod = db
    .prepare("SELECT id, stock_qty, is_made_to_order, is_active FROM products WHERE id = ?")
    .get(parsed.data.productId) as
    | { id: string; stock_qty: number; is_made_to_order: number; is_active: number }
    | undefined;

  if (!prod || !prod.is_active) {
    return NextResponse.json({ error: "Product not found or unavailable." }, { status: 404 });
  }
  if (!prod.is_made_to_order && prod.stock_qty < parsed.data.quantity) {
    return NextResponse.json(
      { error: `Only ${prod.stock_qty} available in stock right now.` },
      { status: 400 }
    );
  }

  const { cartId, newSessionKey } = await getOrCreateCartId(true);
  if (!cartId) {
    return NextResponse.json({ error: "Could not initialize cart." }, { status: 500 });
  }

  const color = sanitizeText(parsed.data.selectedColor, 80);
  const size = sanitizeText(parsed.data.selectedSize, 80);
  const note = sanitizeText(parsed.data.personalizationNote, 300);

  const existing = db
    .prepare(
      `SELECT id, quantity FROM cart_items
       WHERE cart_id = ? AND product_id = ? AND selected_color = ? AND selected_size = ? AND personalization_note = ?`
    )
    .get(cartId, prod.id, color, size, note) as
    | { id: string; quantity: number }
    | undefined;

  if (existing) {
    const nextQty = Math.min(25, existing.quantity + parsed.data.quantity);
    if (!prod.is_made_to_order && nextQty > prod.stock_qty) {
      return NextResponse.json(
        { error: `Only ${prod.stock_qty} available in stock.` },
        { status: 400 }
      );
    }
    db.prepare("UPDATE cart_items SET quantity = ? WHERE id = ?").run(nextQty, existing.id);
  } else {
    db.prepare(
      `INSERT INTO cart_items (id, cart_id, product_id, quantity, selected_color, selected_size, personalization_note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(generateId("ci"), cartId, prod.id, parsed.data.quantity, color, size, note);
  }

  db.prepare("UPDATE carts SET updated_at = datetime('now') WHERE id = ?").run(cartId);
  const summary = await computeCartSummary(cartId);
  return attachCartCookie(NextResponse.json(summary, { status: 201 }), newSessionKey);
}

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_qty"),
    itemId: z.string().min(1),
    quantity: z.number().int().min(0).max(25),
  }),
  z.object({
    action: z.literal("apply_coupon"),
    code: z.string().max(40),
  }),
  z.object({
    action: z.literal("remove_coupon"),
  }),
  z.object({
    action: z.literal("apply_referral"),
    code: z.string().max(24),
  }),
  z.object({
    action: z.literal("remove_referral"),
  }),
]);

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart update." }, { status: 400 });
  }

  const { cartId } = await getOrCreateCartId(false);
  if (!cartId) {
    return NextResponse.json(await computeCartSummary(null));
  }
  const db = getDb();

  if (parsed.data.action === "update_qty") {
    if (parsed.data.quantity === 0) {
      db.prepare("DELETE FROM cart_items WHERE id = ? AND cart_id = ?").run(
        parsed.data.itemId,
        cartId
      );
    } else {
      const row = db
        .prepare(
          `SELECT ci.id, p.stock_qty, p.is_made_to_order
           FROM cart_items ci JOIN products p ON p.id = ci.product_id
           WHERE ci.id = ? AND ci.cart_id = ?`
        )
        .get(parsed.data.itemId, cartId) as
        | { id: string; stock_qty: number; is_made_to_order: number }
        | undefined;
      if (!row) {
        return NextResponse.json({ error: "Cart item not found." }, { status: 404 });
      }
      if (!row.is_made_to_order && parsed.data.quantity > row.stock_qty) {
        return NextResponse.json(
          { error: `Only ${row.stock_qty} available in stock.` },
          { status: 400 }
        );
      }
      db.prepare("UPDATE cart_items SET quantity = ? WHERE id = ? AND cart_id = ?").run(
        parsed.data.quantity,
        parsed.data.itemId,
        cartId
      );
    }
  } else if (parsed.data.action === "apply_coupon") {
    const current = await computeCartSummary(cartId);
    const check = validateCouponCode(parsed.data.code, current.subtotal);
    if (!check.valid) {
      return NextResponse.json({ error: check.message }, { status: 400 });
    }
    db.prepare("UPDATE carts SET coupon_code = ?, updated_at = datetime('now') WHERE id = ?").run(
      check.code,
      cartId
    );
  } else if (parsed.data.action === "remove_coupon") {
    db.prepare("UPDATE carts SET coupon_code = NULL, updated_at = datetime('now') WHERE id = ?").run(
      cartId
    );
  } else if (parsed.data.action === "apply_referral") {
    const refSettings = getReferralSettings(db);
    if (!refSettings.allow_manual_code_entry) {
      return NextResponse.json(
        { error: "Manual referral code entry is currently disabled." },
        { status: 400 }
      );
    }
    const user = await getCurrentUser();
    const check = validateReferralCode(db, parsed.data.code, user);
    if (!check.valid || !check.referral) {
      return NextResponse.json({ error: check.reason || "Invalid referral code." }, { status: 400 });
    }
    db.prepare("UPDATE carts SET referral_code = ?, updated_at = datetime('now') WHERE id = ?").run(
      check.referral.referralCode,
      cartId
    );
  } else if (parsed.data.action === "remove_referral") {
    db.prepare("UPDATE carts SET referral_code = NULL, updated_at = datetime('now') WHERE id = ?").run(
      cartId
    );
  }

  return NextResponse.json(await computeCartSummary(cartId));
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const { cartId } = await getOrCreateCartId(false);
  if (cartId) {
    const db = getDb();
    db.prepare("DELETE FROM cart_items WHERE cart_id = ?").run(cartId);
    db.prepare("UPDATE carts SET coupon_code = NULL WHERE id = ?").run(cartId);
  }
  return NextResponse.json(await computeCartSummary(null));
}
