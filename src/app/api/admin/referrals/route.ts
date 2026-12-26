import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/server/auth";
import {
  decryptPayoutDestination,
  getReferralSettings,
  logReferralAudit,
  markAllCustomerCommissionsCollected,
  promoteMaturedCommissions,
  roundMoney,
} from "@/lib/server/referrals";
import {
  escapeCsvCell,
  generateId,
  safeErrorMessage,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/server/security";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const db = getDb();
    promoteMaturedCommissions(db);

    const sp = req.nextUrl.searchParams;
    const format = sp.get("format");
    const statusFilter = sp.get("status") || "all";
    const search = (sp.get("q") || "").trim().toLowerCase();

    if (format === "csv") {
      const rows = db
        .prepare(
          `SELECT c.id, c.created_at, o.order_number, u.name AS referrer_name, u.email AS referrer_email,
                  c.referral_code, c.product_name, c.eligible_amount_snapshot,
                  c.commission_type_snapshot, c.commission_rate_snapshot, c.commission_amount,
                  c.status, c.flag_reason, c.approved_at, c.paid_at
           FROM referral_commissions c
           JOIN orders o ON o.id = c.order_id
           JOIN users u ON u.id = c.referrer_user_id
           ORDER BY c.created_at DESC`
        )
        .all() as Array<Record<string, unknown>>;

      const headers = [
        "Commission ID",
        "Date",
        "Order Number",
        "Referrer Name",
        "Referrer Email",
        "Code",
        "Product",
        "Eligible Amount (INR)",
        "Type",
        "Rate",
        "Commission (INR)",
        "Status",
        "Flag Reason",
        "Approved At",
        "Paid At",
      ];
      const csvLines = [
        headers.map(escapeCsvCell).join(","),
        ...rows.map((r) =>
          [
            r.id,
            r.created_at,
            r.order_number,
            r.referrer_name,
            r.referrer_email,
            r.referral_code,
            r.product_name,
            r.eligible_amount_snapshot,
            r.commission_type_snapshot,
            r.commission_rate_snapshot,
            r.commission_amount,
            r.status,
            r.flag_reason,
            r.approved_at,
            r.paid_at,
          ]
            .map(escapeCsvCell)
            .join(",")
        ),
      ];
      return new NextResponse(csvLines.join("\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="diy-florest-commissions.csv"',
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const totalReferralUsers = (
      db.prepare("SELECT COUNT(*) AS cnt FROM customer_referral_profiles").get() as { cnt: number }
    ).cnt;
    const totalSuccessfulReferrals = (
      db
        .prepare(
          "SELECT COUNT(DISTINCT order_id) AS cnt FROM referral_commissions WHERE status NOT IN ('rejected', 'reversed')"
        )
        .get() as { cnt: number }
    ).cnt;

    const statusTotalsRows = db
      .prepare(
        "SELECT status, COALESCE(SUM(commission_amount), 0) AS total FROM referral_commissions GROUP BY status"
      )
      .all() as Array<{ status: string; total: number }>;

    const byStatus: Record<string, number> = {
      pending: 0,
      under_review: 0,
      approved: 0,
      paid: 0,
      rejected: 0,
      reversed: 0,
    };
    for (const r of statusTotalsRows) byStatus[r.status] = roundMoney(Number(r.total));

    const whereClauses: string[] = [];
    const params: unknown[] = [];
    if (statusFilter !== "all") {
      whereClauses.push("c.status = ?");
      params.push(statusFilter);
    }
    if (search) {
      whereClauses.push(
        "(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(c.referral_code) LIKE ? OR LOWER(o.order_number) LIKE ?)"
      );
      const q = `%${search}%`;
      params.push(q, q, q, q);
    }
    const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(" AND ")}` : "";

    const commissions = db
      .prepare(
        `SELECT c.*, o.order_number, o.order_status, u.name AS referrer_name, u.email AS referrer_email
         FROM referral_commissions c
         JOIN orders o ON o.id = c.order_id
         JOIN users u ON u.id = c.referrer_user_id
         ${whereSql}
         ORDER BY c.created_at DESC LIMIT 200`
      )
      .all(...params);

    const referralUsers = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, p.referral_code, p.is_active,
                p.custom_commission_type, p.custom_commission_value,
                COALESCE(p.cash_collection_requested, 0) AS cash_collection_requested,
                u.created_at,
                (SELECT COUNT(*) FROM referral_attributions a WHERE a.referrer_user_id = u.id) AS total_referrals,
                (SELECT COALESCE(SUM(commission_amount), 0) FROM referral_commissions c WHERE c.referrer_user_id = u.id AND c.status IN ('pending','under_review')) AS pending_commission,
                (SELECT COALESCE(SUM(commission_amount), 0) FROM referral_commissions c WHERE c.referrer_user_id = u.id AND c.status = 'approved' AND c.redeemed_order_id IS NULL) AS available_commission,
                (SELECT COALESCE(SUM(commission_amount), 0) FROM referral_commissions c WHERE c.referrer_user_id = u.id AND c.status = 'paid' AND COALESCE(c.settlement_type,'cash_collected') = 'cash_collected') AS cash_collected_total,
                (SELECT COALESCE(SUM(commission_amount), 0) FROM referral_commissions c WHERE c.referrer_user_id = u.id AND c.status = 'paid' AND c.settlement_type = 'order_credit') AS order_credit_used,
                (SELECT COALESCE(SUM(commission_amount), 0) FROM referral_commissions c WHERE c.referrer_user_id = u.id AND c.status NOT IN ('rejected','reversed')) AS earned_total
         FROM customer_referral_profiles p
         JOIN users u ON u.id = p.user_id
         ORDER BY available_commission DESC, earned_total DESC, u.created_at DESC LIMIT 150`
      )
      .all();

    const payoutsRaw = db
      .prepare(
        `SELECT pr.*, u.name AS referrer_name, u.email AS referrer_email
         FROM referral_payout_requests pr
         JOIN users u ON u.id = pr.referrer_user_id
         ORDER BY pr.requested_at DESC LIMIT 100`
      )
      .all() as Array<Record<string, unknown>>;

    const payouts = payoutsRaw.map((p) => ({
      id: p.id,
      referrer_user_id: p.referrer_user_id,
      referrer_name: p.referrer_name,
      referrer_email: p.referrer_email,
      amount: p.amount,
      payout_method: p.payout_method,
      payout_destination_masked: p.payout_destination_masked,
      payout_destination_admin_view: decryptPayoutDestination(
        String(p.payout_destination_encrypted || "")
      ),
      status: p.status,
      transaction_ref: p.transaction_ref,
      admin_note: p.admin_note,
      requested_at: p.requested_at,
      processed_at: p.processed_at,
    }));

    const auditLogs = db
      .prepare("SELECT * FROM referral_audit_logs ORDER BY created_at DESC LIMIT 120")
      .all();

    return NextResponse.json({
      overview: {
        totalReferralUsers,
        totalSuccessfulReferrals,
        pendingCommission: roundMoney(byStatus.pending + byStatus.under_review),
        approvedCommission: byStatus.approved,
        paidCommission: byStatus.paid,
        reversedCommission: roundMoney(byStatus.reversed + byStatus.rejected),
      },
      settings: getReferralSettings(db),
      commissions,
      referralUsers,
      payouts,
      auditLogs,
    });
  } catch (err) {
    const msg = safeErrorMessage(err);
    return NextResponse.json({ error: msg }, { status: msg.includes("Admin") ? 403 : 401 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");
    const db = getDb();

    if (action === "mark_customer_collected") {
      const referrerUserId = String(body.referrerUserId || "");
      const note = sanitizeText(String(body.note || "Collected cash from shop counter."), 240);
      const includePending = Boolean(body.includePending);
      if (!referrerUserId) {
        return NextResponse.json({ error: "Missing customer ID." }, { status: 400 });
      }
      const result = markAllCustomerCommissionsCollected(db, {
        referrerUserId,
        adminUserId: admin.id,
        note,
        includePending,
      });
      return NextResponse.json({ ok: true, ...result });
    }

    if (action === "update_settings") {
      const s = body.settings as Record<string, unknown>;
      db.prepare(
        `UPDATE referral_settings SET
          is_enabled = ?,
          default_commission_percent = ?,
          default_commission_type = ?,
          default_fixed_commission = ?,
          min_order_value = ?,
          attribution_window_days = ?,
          holding_period_days = ?,
          include_shipping_in_commission = ?,
          include_tax_in_commission = ?,
          allow_manual_code_entry = ?,
          min_payout_amount = ?,
          payout_terms = ?,
          updated_at = datetime('now')
         WHERE id = 1`
      ).run(
        s.is_enabled ? 1 : 0,
        Math.min(80, Math.max(0, Number(s.default_commission_percent ?? 10))),
        s.default_commission_type === "fixed" ? "fixed" : "percent",
        Math.max(0, Number(s.default_fixed_commission ?? 0)),
        Math.max(0, Number(s.min_order_value ?? 0)),
        Math.max(1, Math.min(365, Number(s.attribution_window_days ?? 30))),
        Math.max(0, Math.min(90, Number(s.holding_period_days ?? 7))),
        s.include_shipping_in_commission ? 1 : 0,
        s.include_tax_in_commission ? 1 : 0,
        s.allow_manual_code_entry ? 1 : 0,
        Math.max(0, Number(s.min_payout_amount ?? 250)),
        sanitizeText(String(s.payout_terms ?? ""), 600)
      );

      logReferralAudit(db, {
        actorUserId: admin.id,
        action: "settings_updated",
        entityType: "referral_settings",
        entityId: "1",
        details: s,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "update_commission") {
      const id = String(body.id || "");
      const status = String(body.status || "");
      const reason = sanitizeText(String(body.reason || ""), 300);
      if (!["pending", "under_review", "approved", "paid", "rejected", "reversed"].includes(status)) {
        return NextResponse.json({ error: "Invalid commission status." }, { status: 400 });
      }
      db.prepare(
        `UPDATE referral_commissions
         SET status = ?,
             status_reason = ?,
             approved_at = CASE WHEN ? = 'approved' THEN datetime('now') ELSE approved_at END,
             paid_at = CASE WHEN ? = 'paid' THEN datetime('now') ELSE paid_at END,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(status, reason, status, status, id);

      logReferralAudit(db, {
        actorUserId: admin.id,
        action: `commission_${status}`,
        entityType: "referral_commission",
        entityId: id,
        details: { status, reason },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "process_payout") {
      const payoutId = String(body.id || "");
      const nextStatus = String(body.status || "");
      const txRef = sanitizeText(String(body.transactionRef || ""), 120);
      const note = sanitizeText(String(body.adminNote || ""), 300);

      if (!["approved", "paid", "rejected"].includes(nextStatus)) {
        return NextResponse.json({ error: "Invalid payout status." }, { status: 400 });
      }
      if (nextStatus === "paid" && !txRef) {
        return NextResponse.json(
          { error: "Please enter a transaction reference before marking payout as Paid." },
          { status: 400 }
        );
      }

      const pr = db
        .prepare("SELECT * FROM referral_payout_requests WHERE id = ?")
        .get(payoutId) as
        | { id: string; referrer_user_id: string; amount: number; payout_method: string }
        | undefined;
      if (!pr) {
        return NextResponse.json({ error: "Payout request not found." }, { status: 404 });
      }

      db.transaction(() => {
        db.prepare(
          `UPDATE referral_payout_requests
           SET status = ?, transaction_ref = ?, admin_note = ?, processed_at = datetime('now'), processed_by = ?
           WHERE id = ?`
        ).run(nextStatus, txRef, note, admin.id, payoutId);

        if (nextStatus === "paid") {
          db.prepare(
            `UPDATE referral_commissions
             SET status = 'paid', paid_at = datetime('now'), updated_at = datetime('now')
             WHERE payout_request_id = ?`
          ).run(payoutId);

          db.prepare(
            `INSERT INTO referral_payout_transactions (id, payout_request_id, referrer_user_id, amount, payout_method, transaction_ref, recorded_by, note)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            generateId("rtx"),
            payoutId,
            pr.referrer_user_id,
            pr.amount,
            pr.payout_method,
            txRef,
            admin.id,
            note
          );
        } else if (nextStatus === "rejected") {
          // Release commissions so customer can fix details and re-request
          db.prepare(
            `UPDATE referral_commissions SET payout_request_id = NULL, updated_at = datetime('now') WHERE payout_request_id = ?`
          ).run(payoutId);
        }

        logReferralAudit(db, {
          actorUserId: admin.id,
          action: `payout_${nextStatus}`,
          entityType: "referral_payout_request",
          entityId: payoutId,
          details: { amount: pr.amount, transactionRef: txRef, note },
        });
      })();

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported referral action." }, { status: 400 });
  } catch (err) {
    const msg = safeErrorMessage(err);
    return NextResponse.json({ error: msg }, { status: msg.includes("Admin") ? 403 : 400 });
  }
}
