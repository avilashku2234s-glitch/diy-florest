import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getStoreSettings, logAudit } from "@/lib/db";
import { getCurrentUser, REF_COOKIE_NAME } from "@/lib/server/auth";
import { computeCartSummary, getOrCreateCartId } from "@/lib/server/cart";
import {
  attachReferralAttribution,
  createOrderCommissions,
  getCustomerAvailableBalance,
  hashForFraudCheck,
  redeemCommissionForOrder,
  roundMoney,
  validateReferralCode,
} from "@/lib/server/referrals";
import {
  checkRateLimit,
  generateId,
  generateOrderNumber,
  getClientIp,
  safeErrorMessage,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/server/security";

const pickupOrderSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(100),
  email: z.string().trim().email("Valid email address is required.").max(160),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  notes: z.string().trim().max(400).optional().default(""),
  referralCode: z.string().trim().max(24).optional().default(""),
  useCommissionWallet: z.boolean().optional().default(false),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const orders = db
    .prepare(
      `SELECT id, order_number, invoice_number, order_status, payment_method, payment_status,
              subtotal, discount_amount, commission_redeemed, tax_amount, total_amount,
              pickup_confirmed_at, created_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`pickup:create:${ip}`, 20, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many orders placed. Please pause and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = pickupOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check your details." },
        { status: 400 }
      );
    }

    const db = getDb();
    const settings = getStoreSettings();
    const user = await getCurrentUser();
    const { cartId } = await getOrCreateCartId(false);
    const cart = await computeCartSummary(cartId);

    if (cart.items.length === 0) {
      return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
    }

    // Offline Shop Pickup: zero shipping fee
    const netBeforeWallet = Math.max(
      0,
      roundMoney(cart.subtotal - cart.discountAmount + cart.taxAmount)
    );

    // Optional commission wallet credit redemption for authenticated customer
    let plannedWalletRedeem = 0;
    if (parsed.data.useCommissionWallet && user) {
      const avail = getCustomerAvailableBalance(db, user.id);
      plannedWalletRedeem = roundMoney(Math.min(avail, netBeforeWallet));
    }

    // Resolve referral code (first-valid-wins for logged-in users)
    let referrerUserId: string | null = null;
    let referralCodeUsed: string | null = null;

    if (user) {
      const existingAttr = db
        .prepare(
          "SELECT referrer_user_id, referral_code, expires_at FROM referral_attributions WHERE referred_user_id = ?"
        )
        .get(user.id) as
        | { referrer_user_id: string; referral_code: string; expires_at: string }
        | undefined;
      if (existingAttr && new Date(existingAttr.expires_at).getTime() > Date.now()) {
        referrerUserId = existingAttr.referrer_user_id;
        referralCodeUsed = existingAttr.referral_code;
      }
    }

    const candidateCode = (
      parsed.data.referralCode ||
      cart.referralCode ||
      req.cookies.get(REF_COOKIE_NAME)?.value ||
      ""
    )
      .trim()
      .toUpperCase();

    if (!referrerUserId && candidateCode) {
      const check = validateReferralCode(db, candidateCode, {
        id: user?.id,
        email: parsed.data.email,
        phone: parsed.data.phone,
      });
      if (check.valid && check.referral) {
        referrerUserId = check.referral.referrerUserId;
        referralCodeUsed = check.referral.referralCode;
        if (user) {
          attachReferralAttribution(db, {
            referredUserId: user.id,
            referredEmail: parsed.data.email,
            referredPhone: parsed.data.phone,
            referralCode: check.referral.referralCode,
            source: parsed.data.referralCode ? "checkout_manual" : "link",
          });
        }
      }
    }

    const orderId = generateId("ord");
    const orderNumber = generateOrderNumber();
    const estReadyDate = new Date(
      Date.now() + Math.max(0, cart.maxLeadTimeDays) * 86400000
    )
      .toISOString()
      .slice(0, 10);

    const shopPickupInfo = {
      type: "shop_pickup",
      shop_name: settings.shop_name || "DIY Florest Handmade Studio",
      address: settings.business_address || "",
      landmark: settings.shop_landmark || "",
      maps_url: settings.shop_maps_url || "",
      hours: settings.support_hours || "",
    };

    const phoneHash = hashForFraudCheck(parsed.data.phone);
    let actualWalletRedeemed = 0;
    let finalPayable = netBeforeWallet;

    const tx = db.transaction(() => {
      for (const item of cart.items) {
        if (!item.isMadeToOrder) {
          const updated = db
            .prepare(
              "UPDATE products SET stock_qty = stock_qty - ? WHERE id = ? AND stock_qty >= ?"
            )
            .run(item.quantity, item.productId, item.quantity);
          if (updated.changes === 0) {
            throw new Error(`PUBLIC:Insufficient stock for "${item.name}".`);
          }
        }
      }

      if (plannedWalletRedeem > 0 && user) {
        // Reserve order row first so foreign references stay clean, then redeem commission
        db.prepare(
          `INSERT INTO orders (
            id, order_number, user_id, customer_name, customer_email, customer_phone,
            shipping_address_json, shipping_pincode, shipping_phone_hash, shipping_address_hash,
            payment_method, payment_status, payment_mode,
            order_status, subtotal, discount_amount, commission_redeemed, coupon_code,
            shipping_fee, tax_amount, total_amount, estimated_delivery_date,
            courier_name, notes, referrer_user_id, referral_code_used
          ) VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, '', 'shop_pickup', 'pending_pickup', 'shop_pickup', 'reserved', ?, ?, 0, ?, 0, ?, ?, ?, 'Shop Pickup', ?, ?, ?)`
        ).run(
          orderId,
          orderNumber,
          user.id,
          sanitizeText(parsed.data.fullName, 100),
          parsed.data.email.toLowerCase(),
          parsed.data.phone,
          JSON.stringify(shopPickupInfo),
          phoneHash,
          cart.subtotal,
          cart.discountAmount,
          cart.couponCode,
          cart.taxAmount,
          netBeforeWallet,
          estReadyDate,
          sanitizeText(parsed.data.notes, 400),
          referrerUserId,
          referralCodeUsed
        );

        actualWalletRedeemed = redeemCommissionForOrder(db, {
          userId: user.id,
          orderId,
          requestedAmount: plannedWalletRedeem,
        });
        finalPayable = roundMoney(Math.max(0, netBeforeWallet - actualWalletRedeemed));

        db.prepare(
          `UPDATE orders SET commission_redeemed = ?, total_amount = ? WHERE id = ?`
        ).run(actualWalletRedeemed, finalPayable, orderId);
      } else {
        db.prepare(
          `INSERT INTO orders (
            id, order_number, user_id, customer_name, customer_email, customer_phone,
            shipping_address_json, shipping_pincode, shipping_phone_hash, shipping_address_hash,
            payment_method, payment_status, payment_mode,
            order_status, subtotal, discount_amount, commission_redeemed, coupon_code,
            shipping_fee, tax_amount, total_amount, estimated_delivery_date,
            courier_name, notes, referrer_user_id, referral_code_used
          ) VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, '', 'shop_pickup', 'pending_pickup', 'shop_pickup', 'reserved', ?, ?, 0, ?, 0, ?, ?, ?, 'Shop Pickup', ?, ?, ?)`
        ).run(
          orderId,
          orderNumber,
          user?.id ?? null,
          sanitizeText(parsed.data.fullName, 100),
          parsed.data.email.toLowerCase(),
          parsed.data.phone,
          JSON.stringify(shopPickupInfo),
          phoneHash,
          cart.subtotal,
          cart.discountAmount,
          cart.couponCode,
          cart.taxAmount,
          finalPayable,
          estReadyDate,
          sanitizeText(parsed.data.notes, 400),
          referrerUserId,
          referralCodeUsed
        );
      }

      // Line items with exact post-discount net amount for commission snapshots
      let allocatedDiscount = 0;
      const insertItem = db.prepare(
        `INSERT INTO order_items (
          id, order_id, product_id, product_name, product_sku, product_image, category_id,
          unit_price, quantity, line_subtotal, line_discount, line_net_amount,
          selected_color, selected_size, personalization_note, is_made_to_order, lead_time_days
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      cart.items.forEach((item, idx) => {
        const isLast = idx === cart.items.length - 1;
        const itemDiscount =
          cart.discountAmount > 0 && cart.subtotal > 0
            ? isLast
              ? roundMoney(cart.discountAmount - allocatedDiscount)
              : roundMoney((item.lineSubtotal / cart.subtotal) * cart.discountAmount)
            : 0;
        allocatedDiscount = roundMoney(allocatedDiscount + itemDiscount);
        const lineNet = Math.max(0, roundMoney(item.lineSubtotal - itemDiscount));

        insertItem.run(
          generateId("oi"),
          orderId,
          item.productId,
          item.name,
          item.sku,
          item.image,
          item.categoryId,
          item.unitPrice,
          item.quantity,
          item.lineSubtotal,
          itemDiscount,
          lineNet,
          item.selectedColor,
          item.selectedSize,
          item.personalizationNote,
          item.isMadeToOrder ? 1 : 0,
          item.leadTimeDays
        );
      });

      db.prepare(
        `INSERT INTO order_status_history (id, order_id, status, note, updated_by)
         VALUES (?, ?, 'reserved', 'Order reserved online for shop pickup. Please visit the shop to pay & collect.', ?)`
      ).run(generateId("osh"), orderId, user?.id ?? "guest");

      // Record pending referral commission right away so Referrer A sees incoming reward!
      createOrderCommissions(db, orderId);

      if (cart.couponCode) {
        db.prepare("UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = ?").run(
          cart.couponCode.toUpperCase()
        );
      }

      if (cartId) {
        db.prepare("DELETE FROM cart_items WHERE cart_id = ?").run(cartId);
        db.prepare("UPDATE carts SET coupon_code = NULL, referral_code = NULL WHERE id = ?").run(
          cartId
        );
      }
    });

    tx();

    logAudit({
      actorUserId: user?.id ?? null,
      actorRole: user?.role ?? "guest",
      action: "pickup_order_reserved",
      entityType: "order",
      entityId: orderId,
      ipAddress: ip,
      details: {
        orderNumber,
        finalPayable,
        commissionRedeemed: actualWalletRedeemed,
        referralCodeUsed,
      },
    });

    return NextResponse.json(
      {
        orderId,
        orderNumber,
        paymentMethod: "shop_pickup",
        verified: true,
        commissionRedeemed: actualWalletRedeemed,
        totalAmount: finalPayable,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to reserve order right now.") },
      { status: 400 }
    );
  }
}
