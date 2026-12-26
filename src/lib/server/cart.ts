import "server-only";
import { cookies } from "next/headers";
import { getDb, getStoreSettings } from "@/lib/db";
import { generateId, generateToken } from "./security";
import { CART_COOKIE_NAME, getCurrentUser } from "./auth";
import { roundMoney } from "./referrals";

export interface CartItemView {
  id: string;
  productId: string;
  slug: string;
  sku: string;
  name: string;
  image: string;
  unitPrice: number;
  basePrice: number;
  variantDelta: number;
  quantity: number;
  lineSubtotal: number;
  selectedColor: string;
  selectedSize: string;
  personalizationNote: string;
  isMadeToOrder: boolean;
  leadTimeDays: number;
  stockQty: number;
  categoryId: string;
}

export interface CartSummary {
  cartId: string | null;
  items: CartItemView[];
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  couponMessage: string | null;
  referralCode: string | null;
  shippingFee: number;
  freeShippingThreshold: number;
  taxAmount: number;
  taxRatePercent: number;
  totalAmount: number;
  maxLeadTimeDays: number;
}

export async function getOrCreateCartId(createIfMissing = false): Promise<{
  cartId: string | null;
  newSessionKey?: string;
}> {
  const db = getDb();
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const sessionKey = cookieStore.get(CART_COOKIE_NAME)?.value || null;

  if (user) {
    let userCart = db
      .prepare("SELECT id FROM carts WHERE user_id = ?")
      .get(user.id) as { id: string } | undefined;

    // Merge guest cart into authenticated user cart seamlessly
    if (sessionKey) {
      const guestCart = db
        .prepare("SELECT id, coupon_code, referral_code FROM carts WHERE session_key = ? AND user_id IS NULL")
        .get(sessionKey) as
        | { id: string; coupon_code: string | null; referral_code: string | null }
        | undefined;
      if (guestCart) {
        if (!userCart) {
          db.prepare("UPDATE carts SET user_id = ?, session_key = NULL WHERE id = ?").run(
            user.id,
            guestCart.id
          );
          userCart = { id: guestCart.id };
        } else {
          db.prepare("UPDATE cart_items SET cart_id = ? WHERE cart_id = ?").run(
            userCart.id,
            guestCart.id
          );
          if (guestCart.coupon_code) {
            db.prepare(
              "UPDATE carts SET coupon_code = COALESCE(coupon_code, ?) WHERE id = ?"
            ).run(guestCart.coupon_code, userCart.id);
          }
          if (guestCart.referral_code) {
            db.prepare(
              "UPDATE carts SET referral_code = COALESCE(referral_code, ?) WHERE id = ?"
            ).run(guestCart.referral_code, userCart.id);
          }
          db.prepare("DELETE FROM carts WHERE id = ?").run(guestCart.id);
        }
      }
    }

    if (!userCart && createIfMissing) {
      const id = generateId("crt");
      db.prepare("INSERT INTO carts (id, user_id) VALUES (?, ?)").run(id, user.id);
      return { cartId: id };
    }
    return { cartId: userCart?.id ?? null };
  }

  if (sessionKey) {
    const guest = db
      .prepare("SELECT id FROM carts WHERE session_key = ?")
      .get(sessionKey) as { id: string } | undefined;
    if (guest) return { cartId: guest.id };
  }

  if (createIfMissing) {
    const id = generateId("crt");
    const newKey = generateToken(24);
    db.prepare("INSERT INTO carts (id, session_key) VALUES (?, ?)").run(id, newKey);
    return { cartId: id, newSessionKey: newKey };
  }

  return { cartId: null };
}

export function validateCouponCode(
  codeInput: string,
  subtotal: number
): { valid: boolean; discountAmount: number; code: string; message: string } {
  const db = getDb();
  const code = codeInput.trim().toUpperCase();
  if (!code) {
    return { valid: false, discountAmount: 0, code: "", message: "Enter a coupon code." };
  }

  const coupon = db
    .prepare("SELECT * FROM coupons WHERE UPPER(code) = ?")
    .get(code) as
    | {
        code: string;
        discount_type: "percent" | "fixed";
        discount_value: number;
        min_order_amount: number;
        max_discount_amount: number | null;
        usage_limit: number | null;
        used_count: number;
        is_active: number;
        starts_at: string | null;
        expires_at: string | null;
      }
    | undefined;

  if (!coupon || !coupon.is_active) {
    return { valid: false, discountAmount: 0, code, message: "Invalid or inactive coupon code." };
  }
  const now = Date.now();
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) {
    return { valid: false, discountAmount: 0, code, message: "This coupon is not active yet." };
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) {
    return { valid: false, discountAmount: 0, code, message: "This coupon has expired." };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, discountAmount: 0, code, message: "This coupon usage limit has been reached." };
  }
  if (subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      discountAmount: 0,
      code,
      message: `Minimum order value of ₹${coupon.min_order_amount} required.`,
    };
  }

  let discount =
    coupon.discount_type === "percent"
      ? (subtotal * coupon.discount_value) / 100
      : coupon.discount_value;

  if (coupon.max_discount_amount !== null) {
    discount = Math.min(discount, coupon.max_discount_amount);
  }
  discount = roundMoney(Math.min(discount, subtotal));

  return {
    valid: true,
    discountAmount: discount,
    code: coupon.code,
    message:
      coupon.discount_type === "percent"
        ? `Coupon applied (${coupon.discount_value}% off).`
        : `Coupon applied (₹${coupon.discount_value} off).`,
  };
}

/** Authoritative server-side cart total computation (never trusts browser prices). */
export async function computeCartSummary(cartId: string | null): Promise<CartSummary> {
  const settings = getStoreSettings();
  const freeShippingThreshold = Number(settings.free_shipping_threshold || 1499);
  const flatShippingFee = Number(settings.flat_shipping_fee || 79);
  const taxEnabled = settings.tax_enabled === "true";
  const taxRatePercent = taxEnabled ? Number(settings.tax_rate_percent || 0) : 0;

  if (!cartId) {
    return {
      cartId: null,
      items: [],
      itemCount: 0,
      subtotal: 0,
      discountAmount: 0,
      couponCode: null,
      couponMessage: null,
      referralCode: null,
      shippingFee: 0,
      freeShippingThreshold,
      taxAmount: 0,
      taxRatePercent,
      totalAmount: 0,
      maxLeadTimeDays: 0,
    };
  }

  const db = getDb();
  const cartRow = db
    .prepare("SELECT coupon_code, referral_code FROM carts WHERE id = ?")
    .get(cartId) as { coupon_code: string | null; referral_code: string | null } | undefined;

  const rows = db
    .prepare(
      `SELECT ci.id, ci.product_id, ci.quantity, ci.selected_color, ci.selected_size,
              ci.personalization_note,
              p.slug, p.sku, p.name, p.price, p.stock_qty, p.is_made_to_order, p.lead_time_days,
              p.category_id, p.is_active,
              (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = ? AND p.is_active = 1
       ORDER BY ci.created_at ASC`
    )
    .all(cartId) as Array<{
    id: string;
    product_id: string;
    quantity: number;
    selected_color: string;
    selected_size: string;
    personalization_note: string;
    slug: string;
    sku: string;
    name: string;
    price: number;
    stock_qty: number;
    is_made_to_order: number;
    lead_time_days: number;
    category_id: string;
    image: string | null;
  }>;

  const items: CartItemView[] = [];
  let subtotal = 0;
  let itemCount = 0;
  let maxLeadTimeDays = 0;

  for (const r of rows) {
    let variantDelta = 0;
    if (r.selected_size) {
      const sizeVar = db
        .prepare(
          `SELECT price_delta FROM product_variants
           WHERE product_id = ? AND variant_type = 'size' AND (label = ? OR value = ?) AND is_active = 1`
        )
        .get(r.product_id, r.selected_size, r.selected_size) as
        | { price_delta: number }
        | undefined;
      if (sizeVar) variantDelta += Number(sizeVar.price_delta);
    }
    const unitPrice = Math.max(1, roundMoney(Number(r.price) + variantDelta));
    const lineSubtotal = roundMoney(unitPrice * r.quantity);
    subtotal = roundMoney(subtotal + lineSubtotal);
    itemCount += r.quantity;
    if (r.lead_time_days > maxLeadTimeDays) maxLeadTimeDays = r.lead_time_days;

    items.push({
      id: r.id,
      productId: r.product_id,
      slug: r.slug,
      sku: r.sku,
      name: r.name,
      image: r.image || "/images/bouquet-rose-tulip.jpg",
      unitPrice,
      basePrice: Number(r.price),
      variantDelta,
      quantity: r.quantity,
      lineSubtotal,
      selectedColor: r.selected_color,
      selectedSize: r.selected_size,
      personalizationNote: r.personalization_note,
      isMadeToOrder: Boolean(r.is_made_to_order),
      leadTimeDays: r.lead_time_days,
      stockQty: r.stock_qty,
      categoryId: r.category_id,
    });
  }

  let discountAmount = 0;
  let couponCode: string | null = null;
  let couponMessage: string | null = null;

  if (cartRow?.coupon_code && items.length > 0) {
    const check = validateCouponCode(cartRow.coupon_code, subtotal);
    if (check.valid) {
      discountAmount = check.discountAmount;
      couponCode = check.code;
      couponMessage = check.message;
    } else {
      couponMessage = check.message;
    }
  }

  const netSubtotal = Math.max(0, roundMoney(subtotal - discountAmount));
  // Offline Shop Pickup mode: zero shipping fee
  const shippingFee = 0;
  const taxAmount =
    taxEnabled && taxRatePercent > 0
      ? roundMoney((netSubtotal * taxRatePercent) / 100)
      : 0;
  const totalAmount = roundMoney(netSubtotal + shippingFee + taxAmount);

  return {
    cartId,
    items,
    itemCount,
    subtotal,
    discountAmount,
    couponCode,
    couponMessage,
    referralCode: cartRow?.referral_code ?? null,
    shippingFee,
    freeShippingThreshold,
    taxAmount,
    taxRatePercent,
    totalAmount,
    maxLeadTimeDays,
  };
}
