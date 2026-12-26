import "server-only";
import crypto from "crypto";
import type Database from "better-sqlite3";
import { serverEnv } from "./env";
import { generateId, sha256, publicError } from "./security";
import { maskName } from "../utils";

export interface ReferralSettings {
  id: number;
  is_enabled: number;
  default_commission_percent: number;
  default_commission_type: "percent" | "fixed";
  default_fixed_commission: number;
  min_order_value: number;
  attribution_window_days: number;
  holding_period_days: number;
  include_shipping_in_commission: number;
  include_tax_in_commission: number;
  allow_manual_code_entry: number;
  min_payout_amount: number;
  payout_terms: string;
}

export function getReferralSettings(db: Database.Database): ReferralSettings {
  const row = db
    .prepare("SELECT * FROM referral_settings WHERE id = 1")
    .get() as ReferralSettings | undefined;
  if (row) return row;
  db.prepare("INSERT OR IGNORE INTO referral_settings (id) VALUES (1)").run();
  return db
    .prepare("SELECT * FROM referral_settings WHERE id = 1")
    .get() as ReferralSettings;
}

export function logReferralAudit(
  db: Database.Database,
  params: {
    actorUserId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    details?: Record<string, unknown>;
  }
): void {
  db.prepare(
    `INSERT INTO referral_audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    generateId("raud"),
    params.actorUserId ?? null,
    params.action,
    params.entityType,
    params.entityId ?? null,
    JSON.stringify(params.details ?? {})
  );
}

/** Encrypt sensitive payout destination (UPI ID or Bank details) at rest with AES-256-GCM. */
export function encryptPayoutDestination(plaintext: string): string {
  const key = crypto.createHash("sha256").update(serverEnv.authSecret).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

export function decryptPayoutDestination(ciphertext: string): string {
  const [ivHex, tagHex, dataHex] = ciphertext.split(":");
  if (!ivHex || !tagHex || !dataHex) return "";
  try {
    const key = crypto.createHash("sha256").update(serverEnv.authSecret).digest();
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);
    return dec.toString("utf8");
  } catch {
    return "[Encrypted — key rotated]";
  }
}

export function maskPayoutDestination(method: "upi" | "bank_transfer", raw: string): string {
  const clean = raw.trim();
  if (method === "upi") {
    const [user, handle] = clean.split("@");
    if (!user || !handle) return "UPI ****";
    const visible = user.slice(0, Math.min(2, user.length));
    return `${visible}***@${handle}`;
  }
  const digits = clean.replace(/\s+/g, "");
  if (digits.length <= 4) return "Bank ****";
  return `Bank ••••${digits.slice(-4)}`;
}

export interface ValidatedReferral {
  referrerUserId: string;
  referrerName: string;
  referralCode: string;
}

/** Validate a referral code strictly on the server, rejecting self-referrals and disabled codes. */
export function validateReferralCode(
  db: Database.Database,
  codeInput: string,
  currentUser?: { id?: string; email?: string; phone?: string } | null
): { valid: boolean; reason?: string; referral?: ValidatedReferral } {
  const settings = getReferralSettings(db);
  if (!settings.is_enabled) {
    return { valid: false, reason: "The referral program is currently paused." };
  }

  const code = codeInput.trim().toUpperCase();
  if (!/^[A-Z0-9]{5,16}$/.test(code)) {
    return { valid: false, reason: "Please enter a valid referral code." };
  }

  const row = db
    .prepare(
      `SELECT p.user_id, p.referral_code, p.is_active AS profile_active,
              u.name, u.email, u.phone, u.is_active AS user_active
       FROM customer_referral_profiles p
       JOIN users u ON u.id = p.user_id
       WHERE UPPER(p.referral_code) = ?`
    )
    .get(code) as
    | {
        user_id: string;
        referral_code: string;
        profile_active: number;
        name: string;
        email: string;
        phone: string;
        user_active: number;
      }
    | undefined;

  if (!row || !row.profile_active || !row.user_active) {
    return { valid: false, reason: "Referral code not found or no longer active." };
  }

  // Strict self-referral blocking
  if (currentUser?.id && currentUser.id === row.user_id) {
    return { valid: false, reason: "You cannot apply your own referral code." };
  }
  if (
    currentUser?.email &&
    currentUser.email.trim().toLowerCase() === row.email.trim().toLowerCase()
  ) {
    return { valid: false, reason: "Self-referrals are not permitted." };
  }
  if (currentUser?.phone && row.phone) {
    const cleanA = currentUser.phone.replace(/\D/g, "").slice(-10);
    const cleanB = row.phone.replace(/\D/g, "").slice(-10);
    if (cleanA.length === 10 && cleanA === cleanB) {
      return { valid: false, reason: "Self-referrals are not permitted." };
    }
  }

  return {
    valid: true,
    referral: {
      referrerUserId: row.user_id,
      referrerName: maskName(row.name),
      referralCode: row.referral_code,
    },
  };
}

/**
 * First-valid-referral-wins attribution attachment.
 * Enforces UNIQUE(referred_user_id) so a customer can never be reassigned or duplicated.
 */
export function attachReferralAttribution(
  db: Database.Database,
  params: {
    referredUserId: string;
    referredEmail?: string;
    referredPhone?: string;
    referralCode: string;
    source: "link" | "checkout_manual";
  }
): { attached: boolean; reason?: string; referralCode?: string; referrerUserId?: string } {
  // Check existing attribution first (first valid referral wins)
  const existing = db
    .prepare(
      "SELECT referrer_user_id, referral_code, expires_at FROM referral_attributions WHERE referred_user_id = ?"
    )
    .get(params.referredUserId) as
    | { referrer_user_id: string; referral_code: string; expires_at: string }
    | undefined;

  if (existing) {
    return {
      attached: false,
      reason: "A referral attribution is already recorded for this account.",
      referralCode: existing.referral_code,
      referrerUserId: existing.referrer_user_id,
    };
  }

  const check = validateReferralCode(db, params.referralCode, {
    id: params.referredUserId,
    email: params.referredEmail,
    phone: params.referredPhone,
  });

  if (!check.valid || !check.referral) {
    return { attached: false, reason: check.reason };
  }

  const settings = getReferralSettings(db);
  const expiresAt = new Date(
    Date.now() + Math.max(1, settings.attribution_window_days) * 86400000
  ).toISOString();

  try {
    db.prepare(
      `INSERT INTO referral_attributions (
        id, referred_user_id, referrer_user_id, referral_code, source, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      generateId("rattr"),
      params.referredUserId,
      check.referral.referrerUserId,
      check.referral.referralCode,
      params.source,
      expiresAt
    );

    logReferralAudit(db, {
      actorUserId: params.referredUserId,
      action: "attribution_created",
      entityType: "referral_attribution",
      entityId: params.referredUserId,
      details: {
        referrer_user_id: check.referral.referrerUserId,
        referral_code: check.referral.referralCode,
        source: params.source,
        expires_at: expiresAt,
      },
    });

    return {
      attached: true,
      referralCode: check.referral.referralCode,
      referrerUserId: check.referral.referrerUserId,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return { attached: false, reason: "Referral already attributed." };
    }
    throw err;
  }
}

export function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Resolve the effective commission rule — Referrer's admin-set custom rate takes highest priority. */
function resolveCommissionRule(
  db: Database.Database,
  settings: ReferralSettings,
  referrerUserId: string,
  productId: string | null,
  categoryId: string | null
): { type: "percent" | "fixed"; rate: number } {
  const refProfile = db
    .prepare(
      "SELECT custom_commission_type, custom_commission_value FROM customer_referral_profiles WHERE user_id = ?"
    )
    .get(referrerUserId) as
    | { custom_commission_type: "percent" | "fixed" | null; custom_commission_value: number | null }
    | undefined;
  if (
    refProfile?.custom_commission_type &&
    refProfile.custom_commission_value !== null &&
    refProfile.custom_commission_value !== undefined &&
    refProfile.custom_commission_value >= 0
  ) {
    return {
      type: refProfile.custom_commission_type,
      rate: refProfile.custom_commission_value,
    };
  }
  if (productId) {
    const prod = db
      .prepare("SELECT commission_type, commission_value FROM products WHERE id = ?")
      .get(productId) as
      | { commission_type: "percent" | "fixed" | null; commission_value: number | null }
      | undefined;
    if (prod?.commission_type && prod.commission_value !== null && prod.commission_value >= 0) {
      return { type: prod.commission_type, rate: prod.commission_value };
    }
  }
  if (categoryId) {
    const cat = db
      .prepare("SELECT commission_rate FROM categories WHERE id = ?")
      .get(categoryId) as { commission_rate: number | null } | undefined;
    if (cat?.commission_rate !== null && cat?.commission_rate !== undefined && cat.commission_rate >= 0) {
      return { type: "percent", rate: cat.commission_rate };
    }
  }
  if (settings.default_commission_type === "fixed") {
    return { type: "fixed", rate: settings.default_fixed_commission };
  }
  return { type: "percent", rate: settings.default_commission_percent };
}

/**
 * Create immutable per-product referral commission rows for an eligible order.
 * Idempotent via UNIQUE(order_item_id) — safe to invoke on order creation, payment verification, and webhooks.
 */
export function createOrderCommissions(
  db: Database.Database,
  orderId: string
): { created: number; flagged: boolean; totalCommission: number } {
  const settings = getReferralSettings(db);
  if (!settings.is_enabled) return { created: 0, flagged: false, totalCommission: 0 };

  const order = db
    .prepare(
      `SELECT id, user_id, customer_name, customer_email, customer_phone,
              shipping_phone_hash, shipping_address_hash,
              subtotal, discount_amount, shipping_fee, tax_amount, total_amount,
              referrer_user_id, referral_code_used, order_status
       FROM orders WHERE id = ?`
    )
    .get(orderId) as
    | {
        id: string;
        user_id: string | null;
        customer_name: string;
        customer_email: string;
        customer_phone: string;
        shipping_phone_hash: string;
        shipping_address_hash: string;
        subtotal: number;
        discount_amount: number;
        shipping_fee: number;
        tax_amount: number;
        total_amount: number;
        referrer_user_id: string | null;
        referral_code_used: string | null;
        order_status: string;
      }
    | undefined;

  if (!order || !order.referrer_user_id || !order.referral_code_used) {
    return { created: 0, flagged: false, totalCommission: 0 };
  }
  if (order.order_status === "cancelled" || order.order_status === "refunded") {
    return { created: 0, flagged: false, totalCommission: 0 };
  }
  // Never allow self-referral
  if (order.user_id && order.user_id === order.referrer_user_id) {
    return { created: 0, flagged: false, totalCommission: 0 };
  }
  // Respect minimum order value (post-discount product subtotal)
  const netProductSubtotal = Math.max(0, order.subtotal - order.discount_amount);
  if (netProductSubtotal < settings.min_order_value) {
    return { created: 0, flagged: false, totalCommission: 0 };
  }

  // Fraud heuristic: flag (do NOT auto-reject) if referrer shares same shipping phone/address hash or >5 orders in 24h
  let flagReason = "";
  const referrerOrders = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM orders
       WHERE user_id = ? AND (
         (shipping_phone_hash != '' AND shipping_phone_hash = ?)
         OR (shipping_address_hash != '' AND shipping_address_hash = ?)
       )`
    )
    .get(
      order.referrer_user_id,
      order.shipping_phone_hash,
      order.shipping_address_hash
    ) as { cnt: number };

  if (referrerOrders.cnt > 0) {
    flagReason = "Shipping contact or address matches referrer's previous order — flagged for manual review.";
  }

  if (!flagReason) {
    const recentSameRef = db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM referral_commissions
         WHERE referrer_user_id = ? AND created_at >= datetime('now', '-1 day')`
      )
      .get(order.referrer_user_id) as { cnt: number };
    if (recentSameRef.cnt >= 10) {
      flagReason = "Unusually high referral volume within 24 hours — flagged for manual review.";
    }
  }

  const items = db
    .prepare(
      `SELECT id, product_id, product_name, category_id, quantity, line_subtotal, line_discount, line_net_amount
       FROM order_items WHERE order_id = ?`
    )
    .all(orderId) as Array<{
    id: string;
    product_id: string | null;
    product_name: string;
    category_id: string | null;
    quantity: number;
    line_subtotal: number;
    line_discount: number;
    line_net_amount: number;
  }>;

  const totalLineNet = items.reduce((acc, it) => acc + it.line_net_amount, 0) || 1;
  const insertStmt = db.prepare(
    `INSERT OR IGNORE INTO referral_commissions (
      id, order_id, order_item_id, referrer_user_id, referred_user_id,
      referred_customer_label, referral_code, product_id, product_name,
      eligible_amount_snapshot, commission_type_snapshot, commission_rate_snapshot,
      commission_amount, status, flag_reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  let created = 0;
  let totalCommission = 0;
  const status = flagReason ? "under_review" : "pending";
  const customerLabel = maskName(order.customer_name);

  for (const item of items) {
    const rule = resolveCommissionRule(
      db,
      settings,
      order.referrer_user_id,
      item.product_id,
      item.category_id
    );
    // Calculate eligible base per product line (post-discount; shipping/tax only if admin explicitly enabled)
    let eligible = Math.max(0, item.line_net_amount);
    const ratio = item.line_net_amount / totalLineNet;
    if (settings.include_shipping_in_commission) {
      eligible += order.shipping_fee * ratio;
    }
    if (settings.include_tax_in_commission) {
      eligible += order.tax_amount * ratio;
    }
    eligible = roundMoney(eligible);

    const commissionAmount =
      rule.type === "fixed"
        ? roundMoney(Math.max(0, rule.rate * item.quantity))
        : roundMoney(Math.max(0, (eligible * rule.rate) / 100));

    if (commissionAmount <= 0) continue;

    const info = insertStmt.run(
      generateId("rcom"),
      order.id,
      item.id,
      order.referrer_user_id,
      order.user_id,
      customerLabel,
      order.referral_code_used,
      item.product_id,
      item.product_name,
      eligible,
      rule.type,
      rule.rate,
      commissionAmount,
      status,
      flagReason
    );
    if (info.changes > 0) {
      created++;
      totalCommission = roundMoney(totalCommission + commissionAmount);
    }
  }

  if (created > 0) {
    logReferralAudit(db, {
      actorUserId: order.user_id,
      action: "commissions_created",
      entityType: "order",
      entityId: order.id,
      details: {
        created,
        totalCommission,
        status,
        flagReason: flagReason || undefined,
      },
    });
  }

  return { created, flagged: Boolean(flagReason), totalCommission };
}

/** Update commission statuses when an order is delivered, cancelled, or refunded. */
export function syncCommissionsForOrderStatus(
  db: Database.Database,
  orderId: string,
  newStatus: string,
  actorUserId?: string | null,
  reason?: string
): number {
  const settings = getReferralSettings(db);

  if (newStatus === "cancelled" || newStatus === "refunded") {
    const res = db
      .prepare(
        `UPDATE referral_commissions
         SET status = 'reversed',
             status_reason = ?,
             updated_at = datetime('now')
         WHERE order_id = ? AND status IN ('pending', 'under_review', 'approved')`
      )
      .run(reason || `Order marked as ${newStatus}.`, orderId);

    if (res.changes > 0) {
      logReferralAudit(db, {
        actorUserId: actorUserId ?? null,
        action: "commissions_reversed",
        entityType: "order",
        entityId: orderId,
        details: { newStatus, count: res.changes, reason },
      });
    }
    return res.changes;
  }

  if (newStatus === "completed" || newStatus === "delivered") {
    // Ensure commissions exist (idempotent) when admin confirms shop sale
    createOrderCommissions(db, orderId);

    const immediate = newStatus === "completed" || settings.holding_period_days === 0;
    const holdingUntil = new Date(
      Date.now() + (immediate ? 0 : Math.max(0, settings.holding_period_days)) * 86400000
    ).toISOString();

    const res = db
      .prepare(
        `UPDATE referral_commissions
         SET holding_until = ?,
             status = CASE
               WHEN status IN ('pending', 'under_review') AND ? = 1 THEN 'approved'
               ELSE status
             END,
             approved_at = CASE
               WHEN status IN ('pending', 'under_review') AND ? = 1 THEN datetime('now')
               ELSE approved_at
             END,
             status_reason = CASE
               WHEN ? = 1 THEN 'Shop purchase confirmed by admin — ready to use or collect.'
               ELSE status_reason
             END,
             updated_at = datetime('now')
         WHERE order_id = ? AND status IN ('pending', 'under_review')`
      )
      .run(
        holdingUntil,
        immediate ? 1 : 0,
        immediate ? 1 : 0,
        immediate ? 1 : 0,
        orderId
      );

    if (res.changes > 0) {
      logReferralAudit(db, {
        actorUserId: actorUserId ?? null,
        action: newStatus === "completed" ? "commissions_approved_on_pickup" : "commissions_delivery_synced",
        entityType: "order",
        entityId: orderId,
        details: { holdingUntil, immediate, updated: res.changes },
      });
    }
    return res.changes;
  }

  return 0;
}

/** Auto-promote pending commissions whose delivery holding period has elapsed (skip flagged under_review). */
export function promoteMaturedCommissions(db: Database.Database): number {
  const res = db
    .prepare(
      `UPDATE referral_commissions
       SET status = 'approved',
           approved_at = datetime('now'),
           status_reason = 'Return holding period completed.',
           updated_at = datetime('now')
       WHERE status = 'pending'
         AND holding_until IS NOT NULL
         AND datetime(holding_until) <= datetime('now')`
    )
    .run();
  return res.changes;
}

export function hashForFraudCheck(value: string): string {
  const normalized = value.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!normalized) return "";
  return sha256(`${serverEnv.authSecret}:${normalized}`).slice(0, 32);
}

/** Get the exact commission balance currently available to spend or collect at shop counter. */
export function getCustomerAvailableBalance(
  db: Database.Database,
  userId: string
): number {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(commission_amount), 0) AS total
       FROM referral_commissions
       WHERE referrer_user_id = ? AND status = 'approved' AND redeemed_order_id IS NULL`
    )
    .get(userId) as { total: number };
  return roundMoney(Number(row.total || 0));
}

/** Atomically redeem approved commission balance as order credit on a new shop pickup order. */
export function redeemCommissionForOrder(
  db: Database.Database,
  params: { userId: string; orderId: string; requestedAmount: number }
): number {
  const cap = roundMoney(Math.max(0, params.requestedAmount));
  if (cap <= 0) return 0;

  const rows = db
    .prepare(
      `SELECT * FROM referral_commissions
       WHERE referrer_user_id = ? AND status = 'approved' AND redeemed_order_id IS NULL
       ORDER BY created_at ASC`
    )
    .all(params.userId) as Array<Record<string, unknown>>;

  let remaining = cap;
  let redeemed = 0;

  for (const r of rows) {
    if (remaining <= 0.001) break;
    const amt = roundMoney(Number(r.commission_amount));
    if (amt <= 0) continue;

    if (amt <= remaining + 0.001) {
      db.prepare(
        `UPDATE referral_commissions
         SET status = 'paid',
             settlement_type = 'order_credit',
             redeemed_order_id = ?,
             paid_at = datetime('now'),
             status_reason = 'Redeemed to purchase a new product.',
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(params.orderId, String(r.id));
      redeemed = roundMoney(redeemed + amt);
      remaining = roundMoney(Math.max(0, remaining - amt));
    } else {
      // Split row accurately: keep leftover amount as 'approved' on a fresh row, mark original as redeemed
      const leftover = roundMoney(amt - remaining);
      db.prepare(
        `UPDATE referral_commissions
         SET commission_amount = ?,
             status = 'paid',
             settlement_type = 'order_credit',
             redeemed_order_id = ?,
             paid_at = datetime('now'),
             status_reason = 'Partially redeemed to purchase a new product.',
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(remaining, params.orderId, String(r.id));

      db.prepare(
        `INSERT INTO referral_commissions (
          id, order_id, order_item_id, referrer_user_id, referred_user_id,
          referred_customer_label, referral_code, product_id, product_name,
          eligible_amount_snapshot, commission_type_snapshot, commission_rate_snapshot,
          commission_amount, status, status_reason, approved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', 'Remaining balance after partial order redemption.', datetime('now'))`
      ).run(
        generateId("rcom"),
        r.order_id,
        `${String(r.order_item_id)}_rem_${generateId("").slice(0, 6)}`,
        r.referrer_user_id,
        r.referred_user_id,
        r.referred_customer_label,
        r.referral_code,
        r.product_id,
        r.product_name,
        r.eligible_amount_snapshot,
        r.commission_type_snapshot,
        r.commission_rate_snapshot,
        leftover
      );
      redeemed = roundMoney(redeemed + remaining);
      remaining = 0;
    }
  }

  if (redeemed > 0) {
    db.prepare(
      "UPDATE customer_referral_profiles SET cash_collection_requested = 0 WHERE user_id = ?"
    ).run(params.userId);

    logReferralAudit(db, {
      actorUserId: params.userId,
      action: "commission_redeemed_for_order",
      entityType: "order",
      entityId: params.orderId,
      details: { redeemed },
    });
  }

  return redeemed;
}

/**
 * One-tap Admin action: Mark all approved/uncollected commissions for a customer as Cash Collected.
 * Immediately zeros the customer's visible commission balance!
 */
export function markAllCustomerCommissionsCollected(
  db: Database.Database,
  params: { referrerUserId: string; adminUserId: string; note?: string; includePending?: boolean }
): { collectedAmount: number; count: number } {
  const statusList = params.includePending
    ? "('approved', 'pending', 'under_review')"
    : "('approved')";

  const rows = db
    .prepare(
      `SELECT id, commission_amount FROM referral_commissions
       WHERE referrer_user_id = ? AND status IN ${statusList}`
    )
    .all(params.referrerUserId) as Array<{ id: string; commission_amount: number }>;

  const total = roundMoney(rows.reduce((s, r) => s + Number(r.commission_amount), 0));
  if (rows.length === 0 || total <= 0) {
    throw publicError("This customer has no commission balance available to mark as collected.");
  }

  const txRef = `SHOP-CASH-${Date.now().toString().slice(-6)}`;

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE referral_commissions
       SET status = 'paid',
           settlement_type = 'cash_collected',
           paid_at = datetime('now'),
           collected_by = ?,
           status_reason = ?,
           updated_at = datetime('now')
       WHERE referrer_user_id = ? AND status IN ${statusList}`
    ).run(
      params.adminUserId,
      params.note || "Cash collected from DIY Florest shop counter.",
      params.referrerUserId
    );

    db.prepare(
      `UPDATE referral_payout_requests
       SET status = 'paid', transaction_ref = ?, processed_at = datetime('now'), processed_by = ?
       WHERE referrer_user_id = ? AND status IN ('requested', 'approved')`
    ).run(txRef, params.adminUserId, params.referrerUserId);

    db.prepare(
      `UPDATE customer_referral_profiles
       SET cash_collection_requested = 0, cash_requested_at = NULL
       WHERE user_id = ?`
    ).run(params.referrerUserId);

    db.prepare(
      `INSERT INTO referral_payout_transactions (id, referrer_user_id, amount, payout_method, transaction_ref, recorded_by, note)
       VALUES (?, ?, ?, 'shop_cash', ?, ?, ?)`
    ).run(
      generateId("rtx"),
      params.referrerUserId,
      total,
      txRef,
      params.adminUserId,
      params.note || "Collected at shop counter"
    );

    logReferralAudit(db, {
      actorUserId: params.adminUserId,
      action: "commission_marked_collected",
      entityType: "user",
      entityId: params.referrerUserId,
      details: { collectedAmount: total, count: rows.length, txRef },
    });
  });
  tx();

  return { collectedAmount: total, count: rows.length };
}

/** Customer requests cash pickup at the shop counter. */
export function requestCustomerPayout(
  db: Database.Database,
  params: {
    userId: string;
    method?: string;
    destination?: string;
  }
): { requestId: string; amount: number } {
  const total = getCustomerAvailableBalance(db, params.userId);
  if (total <= 0) {
    throw publicError("You have no available commission balance to collect right now.");
  }

  const existing = db
    .prepare(
      "SELECT id FROM referral_payout_requests WHERE referrer_user_id = ? AND status = 'requested'"
    )
    .get(params.userId) as { id: string } | undefined;

  if (existing) {
    throw publicError("Your shop counter cash collection request is already active. Please visit the shop.");
  }

  const requestId = generateId("rpout");
  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO referral_payout_requests (
        id, referrer_user_id, amount, payout_method, payout_destination_encrypted, payout_destination_masked, status
      ) VALUES (?, ?, ?, 'shop_cash', '', 'Collect Cash at Shop Counter', 'requested')`
    ).run(requestId, params.userId, total);

    db.prepare(
      `UPDATE customer_referral_profiles
       SET cash_collection_requested = 1, cash_requested_at = datetime('now'),
           payout_method = 'shop_cash', payout_account_masked = 'Shop Counter Cash'
       WHERE user_id = ?`
    ).run(params.userId);

    logReferralAudit(db, {
      actorUserId: params.userId,
      action: "shop_cash_collection_requested",
      entityType: "referral_payout_request",
      entityId: requestId,
      details: { amount: total },
    });
  });
  tx();

  return { requestId, amount: total };
}

