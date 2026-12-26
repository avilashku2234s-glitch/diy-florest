import { NextRequest, NextResponse } from "next/server";
import { getDb, getStoreSettings, logAudit } from "@/lib/db";
import { requireAdmin } from "@/lib/server/auth";
import { getIntegrationStatus } from "@/lib/server/env";
import {
  generateId,
  getClientIp,
  safeErrorMessage,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/server/security";
import { safeJsonParse } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const type = req.nextUrl.searchParams.get("type") || "settings";
    const db = getDb();

    if (type === "customers") {
      const customers = db
        .prepare(
          `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at,
                  p.referral_code,
                  (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
                  (SELECT COALESCE(SUM(total_amount), 0) FROM orders o WHERE o.user_id = u.id AND o.order_status NOT IN ('cancelled','refunded')) AS total_spent
           FROM users u
           LEFT JOIN customer_referral_profiles p ON p.user_id = u.id
           ORDER BY u.created_at DESC LIMIT 200`
        )
        .all();
      return NextResponse.json({ customers });
    }
    if (type === "coupons") {
      return NextResponse.json({
        coupons: db.prepare("SELECT * FROM coupons ORDER BY created_at DESC").all(),
      });
    }
    if (type === "reviews") {
      return NextResponse.json({
        reviews: db
          .prepare(
            `SELECT r.*, p.name AS product_name FROM reviews r
             JOIN products p ON p.id = r.product_id
             ORDER BY r.is_approved ASC, r.created_at DESC`
          )
          .all(),
      });
    }
    if (type === "custom_orders") {
      const rows = db
        .prepare("SELECT * FROM custom_orders ORDER BY created_at DESC")
        .all() as Array<Record<string, unknown>>;
      return NextResponse.json({
        customOrders: rows.map((r) => ({
          ...r,
          reference_images: safeJsonParse<string[]>(
            String(r.reference_image_urls_json || "[]"),
            []
          ),
        })),
      });
    }
    if (type === "messages") {
      return NextResponse.json({
        messages: db.prepare("SELECT * FROM contact_messages ORDER BY created_at DESC").all(),
      });
    }
    if (type === "audit_logs") {
      return NextResponse.json({
        logs: db.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 150").all(),
      });
    }
    if (type === "faqs") {
      return NextResponse.json({
        faqs: db.prepare("SELECT * FROM faqs ORDER BY sort_order ASC").all(),
      });
    }
    return NextResponse.json({
      settings: getStoreSettings(),
      integrations: getIntegrationStatus(),
    });
  } catch (err) {
    const msg = safeErrorMessage(err);
    return NextResponse.json({ error: msg }, { status: msg.includes("Admin") ? 403 : 401 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const body = (await req.json()) as Record<string, unknown>;
    const type = String(body.type || "");
    const db = getDb();

    if (type === "coupon_create") {
      const code = sanitizeText(String(body.code || ""), 40).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      const discountType = body.discountType === "fixed" ? "fixed" : "percent";
      const discountValue = Number(body.discountValue || 0);
      if (!code || discountValue <= 0) {
        return NextResponse.json({ error: "Valid code and positive discount value required." }, { status: 400 });
      }
      const id = generateId("cpn");
      db.prepare(
        `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, is_active, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
      ).run(
        id,
        code,
        sanitizeText(String(body.description || ""), 200),
        discountType,
        discountValue,
        Math.max(0, Number(body.minOrderAmount || 0)),
        body.maxDiscountAmount ? Number(body.maxDiscountAmount) : null,
        body.usageLimit ? Number(body.usageLimit) : null,
        body.expiresAt ? String(body.expiresAt) : null
      );
      logAudit({
        actorUserId: admin.id,
        actorRole: admin.role,
        action: "coupon_created",
        entityType: "coupon",
        entityId: id,
        ipAddress: getClientIp(req),
        details: { code, discountType, discountValue },
      });
      return NextResponse.json({ id }, { status: 201 });
    }

    if (type === "faq_create") {
      const id = generateId("faq");
      db.prepare(
        "INSERT INTO faqs (id, category, question, answer, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)"
      ).run(
        id,
        sanitizeText(String(body.category || "General"), 80),
        sanitizeText(String(body.question || ""), 300),
        sanitizeText(String(body.answer || ""), 1500),
        Number(body.sortOrder || 10)
      );
      return NextResponse.json({ id }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const body = (await req.json()) as Record<string, unknown>;
    const type = String(body.type || "");
    const db = getDb();

    if (type === "settings") {
      const settings = body.settings as Record<string, string>;
      if (!settings || typeof settings !== "object") {
        return NextResponse.json({ error: "Invalid settings object." }, { status: 400 });
      }
      // Whitelist allowed editable non-secret store settings (API keys are NEVER stored in DB or exposed here)
      const allowedKeys = [
        "brand_name",
        "tagline",
        "announcement_text",
        "announcement_enabled",
        "contact_email",
        "contact_phone",
        "whatsapp_number",
        "whatsapp_default_message",
        "business_address",
        "shop_name",
        "shop_landmark",
        "shop_maps_url",
        "shop_pickup_note",
        "gstin",
        "tax_enabled",
        "tax_rate_percent",
        "cod_enabled",
        "cod_fee",
        "free_shipping_threshold",
        "flat_shipping_fee",
        "instagram_handle",
        "instagram_url",
        "facebook_url",
        "pinterest_url",
        "hero_heading",
        "hero_subheading",
        "custom_banner_heading",
        "custom_banner_text",
        "support_hours",
      ];
      const stmt = db.prepare(
        "INSERT INTO store_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
      );
      const changed: string[] = [];
      db.transaction(() => {
        for (const k of allowedKeys) {
          if (Object.prototype.hasOwnProperty.call(settings, k)) {
            stmt.run(k, sanitizeText(String(settings[k] ?? ""), 1000));
            changed.push(k);
          }
        }
      })();
      logAudit({
        actorUserId: admin.id,
        actorRole: admin.role,
        action: "store_settings_updated",
        entityType: "store_settings",
        ipAddress: getClientIp(req),
        details: { changedKeys: changed },
      });
      return NextResponse.json({ ok: true });
    }

    if (type === "coupon_toggle") {
      db.prepare("UPDATE coupons SET is_active = ? WHERE id = ?").run(
        body.isActive ? 1 : 0,
        String(body.id)
      );
      return NextResponse.json({ ok: true });
    }

    if (type === "review_moderate") {
      if (body.action === "delete") {
        db.prepare("DELETE FROM reviews WHERE id = ?").run(String(body.id));
      } else {
        db.prepare("UPDATE reviews SET is_approved = ? WHERE id = ?").run(
          body.isApproved ? 1 : 0,
          String(body.id)
        );
      }
      logAudit({
        actorUserId: admin.id,
        actorRole: admin.role,
        action: "review_moderated",
        entityType: "review",
        entityId: String(body.id),
        ipAddress: getClientIp(req),
        details: { action: body.action, isApproved: body.isApproved },
      });
      return NextResponse.json({ ok: true });
    }

    if (type === "custom_order_update") {
      db.prepare(
        "UPDATE custom_orders SET status = ?, admin_notes = ?, quoted_price = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(
        String(body.status || "reviewing"),
        sanitizeText(String(body.adminNotes || ""), 1000),
        body.quotedPrice !== undefined && body.quotedPrice !== null && body.quotedPrice !== ""
          ? Number(body.quotedPrice)
          : null,
        String(body.id)
      );
      logAudit({
        actorUserId: admin.id,
        actorRole: admin.role,
        action: "custom_order_updated",
        entityType: "custom_order",
        entityId: String(body.id),
        ipAddress: getClientIp(req),
        details: { status: body.status, quotedPrice: body.quotedPrice },
      });
      return NextResponse.json({ ok: true });
    }

    if (type === "message_status") {
      db.prepare("UPDATE contact_messages SET status = ? WHERE id = ?").run(
        sanitizeText(String(body.status || "resolved"), 30),
        String(body.id)
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported update type." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 400 });
  }
}
