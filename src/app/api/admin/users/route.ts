import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, logAudit } from "@/lib/db";
import { requireAdmin, registerUserAccount } from "@/lib/server/auth";
import { logReferralAudit, roundMoney } from "@/lib/server/referrals";
import { getClientIp, safeErrorMessage, sanitizeText, verifySameOrigin } from "@/lib/server/security";

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();

    const rows = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active,
                COALESCE(u.approval_status, 'approved') AS approval_status,
                COALESCE(u.rejection_reason, '') AS rejection_reason,
                u.created_at,
                p.referral_code,
                p.custom_commission_type,
                p.custom_commission_value,
                COALESCE(p.cash_collection_requested, 0) AS cash_collection_requested,
                (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
                (SELECT COUNT(*) FROM referral_attributions a WHERE a.referrer_user_id = u.id) AS referral_count,
                (SELECT COALESCE(SUM(commission_amount), 0) FROM referral_commissions c WHERE c.referrer_user_id = u.id AND c.status IN ('pending','under_review')) AS pending_commission,
                (SELECT COALESCE(SUM(commission_amount), 0) FROM referral_commissions c WHERE c.referrer_user_id = u.id AND c.status = 'approved' AND c.redeemed_order_id IS NULL) AS available_commission,
                (SELECT COALESCE(SUM(commission_amount), 0) FROM referral_commissions c WHERE c.referrer_user_id = u.id AND c.status = 'paid' AND COALESCE(c.settlement_type,'cash_collected') = 'cash_collected') AS cash_collected_total,
                (SELECT COALESCE(SUM(commission_amount), 0) FROM referral_commissions c WHERE c.referrer_user_id = u.id AND c.status = 'paid' AND c.settlement_type = 'order_credit') AS order_credit_used
         FROM users u
         LEFT JOIN customer_referral_profiles p ON p.user_id = u.id
         ORDER BY CASE COALESCE(u.approval_status, 'approved') WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, u.created_at DESC`
      )
      .all() as Array<Record<string, unknown>>;

    return NextResponse.json({
      users: rows.map((r) => ({
        ...r,
        pending_commission: roundMoney(Number(r.pending_commission || 0)),
        available_commission: roundMoney(Number(r.available_commission || 0)),
        cash_collected_total: roundMoney(Number(r.cash_collected_total || 0)),
        order_credit_used: roundMoney(Number(r.order_credit_used || 0)),
      })),
    });
  } catch (err) {
    const msg = safeErrorMessage(err);
    return NextResponse.json({ error: msg }, { status: msg.includes("Admin") ? 403 : 401 });
  }
}

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(20).optional().default(""),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
  role: z.enum(["customer", "admin"]).default("customer"),
  customCommissionType: z.enum(["percent", "fixed"]).nullable().optional(),
  customCommissionValue: z.number().min(0).max(10000).nullable().optional(),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const parsed = createUserSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid account details." },
        { status: 400 }
      );
    }

    const user = registerUserAccount({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      password: parsed.data.password,
      role: parsed.data.role,
      approvalStatus: "approved",
      createdBy: admin.id,
      customCommissionType: parsed.data.customCommissionType ?? null,
      customCommissionValue: parsed.data.customCommissionValue ?? null,
    });

    logAudit({
      actorUserId: admin.id,
      actorRole: admin.role,
      action: "admin_created_user",
      entityType: "user",
      entityId: user.id,
      ipAddress: getClientIp(req),
      details: {
        role: user.role,
        email: user.email,
        customCommissionType: parsed.data.customCommissionType ?? null,
        customCommissionValue: parsed.data.customCommissionValue ?? null,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to create user account.") },
      { status: 400 }
    );
  }
}

const patchUserSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    userId: z.string().min(1),
  }),
  z.object({
    action: z.literal("reject"),
    userId: z.string().min(1),
    reason: z.string().max(240).optional().default(""),
  }),
  z.object({
    action: z.literal("toggle_active"),
    userId: z.string().min(1),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("set_role"),
    userId: z.string().min(1),
    role: z.enum(["customer", "admin"]),
  }),
  z.object({
    action: z.literal("set_commission"),
    userId: z.string().min(1),
    commissionType: z.enum(["percent", "fixed"]).nullable(),
    commissionValue: z.number().min(0).max(10000).nullable(),
  }),
]);

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const parsed = patchUserSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid user update request." }, { status: 400 });
    }
    const db = getDb();
    const d = parsed.data;

    if (d.action === "approve") {
      db.prepare(
        "UPDATE users SET approval_status = 'approved', is_active = 1, rejection_reason = '', updated_at = datetime('now') WHERE id = ?"
      ).run(d.userId);
    } else if (d.action === "reject") {
      if (d.userId === admin.id) {
        return NextResponse.json({ error: "You cannot reject your own admin account." }, { status: 400 });
      }
      db.prepare(
        "UPDATE users SET approval_status = 'rejected', is_active = 0, rejection_reason = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(sanitizeText(d.reason, 240), d.userId);
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(d.userId);
    } else if (d.action === "toggle_active") {
      if (d.userId === admin.id && !d.isActive) {
        return NextResponse.json({ error: "You cannot deactivate your own admin account." }, { status: 400 });
      }
      db.prepare("UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?").run(
        d.isActive ? 1 : 0,
        d.userId
      );
      if (!d.isActive) db.prepare("DELETE FROM sessions WHERE user_id = ?").run(d.userId);
    } else if (d.action === "set_role") {
      if (d.userId === admin.id && d.role !== "admin") {
        return NextResponse.json({ error: "You cannot demote yourself." }, { status: 400 });
      }
      db.prepare("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?").run(
        d.role,
        d.userId
      );
    } else if (d.action === "set_commission") {
      db.prepare(
        `UPDATE customer_referral_profiles
         SET custom_commission_type = ?, custom_commission_value = ?
         WHERE user_id = ?`
      ).run(d.commissionType, d.commissionValue, d.userId);

      logReferralAudit(db, {
        actorUserId: admin.id,
        action: "customer_commission_rate_updated",
        entityType: "user",
        entityId: d.userId,
        details: { type: d.commissionType, value: d.commissionValue },
      });
    }

    logAudit({
      actorUserId: admin.id,
      actorRole: admin.role,
      action: `admin_user_${d.action}`,
      entityType: "user",
      entityId: d.userId,
      ipAddress: getClientIp(req),
      details: d as unknown as Record<string, unknown>,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = safeErrorMessage(err);
    return NextResponse.json({ error: msg }, { status: msg.includes("Admin") ? 403 : 400 });
  }
}
