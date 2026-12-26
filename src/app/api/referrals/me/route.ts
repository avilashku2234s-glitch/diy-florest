import { NextRequest, NextResponse } from "next/server";
import { getDb, assignUniqueReferralCode } from "@/lib/db";
import { getCurrentUser } from "@/lib/server/auth";
import { serverEnv } from "@/lib/server/env";
import {
  getCustomerAvailableBalance,
  getReferralSettings,
  promoteMaturedCommissions,
  requestCustomerPayout,
  roundMoney,
} from "@/lib/server/referrals";
import { safeErrorMessage, verifySameOrigin } from "@/lib/server/security";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  promoteMaturedCommissions(db);

  const referralCode = assignUniqueReferralCode(db, user.id);
  const settings = getReferralSettings(db);

  const profile = db
    .prepare(
      `SELECT referral_code, is_active, custom_commission_type, custom_commission_value,
              COALESCE(cash_collection_requested, 0) AS cash_collection_requested,
              cash_requested_at, created_at
       FROM customer_referral_profiles WHERE user_id = ?`
    )
    .get(user.id) as {
    referral_code: string;
    is_active: number;
    custom_commission_type: "percent" | "fixed" | null;
    custom_commission_value: number | null;
    cash_collection_requested: number;
    cash_requested_at: string | null;
    created_at: string;
  };

  const totalReferrals = (
    db
      .prepare("SELECT COUNT(*) AS cnt FROM referral_attributions WHERE referrer_user_id = ?")
      .get(user.id) as { cnt: number }
  ).cnt;

  const successfulReferrals = (
    db
      .prepare(
        "SELECT COUNT(DISTINCT order_id) AS cnt FROM referral_commissions WHERE referrer_user_id = ? AND status NOT IN ('rejected', 'reversed')"
      )
      .get(user.id) as { cnt: number }
  ).cnt;

  const pendingCommission = roundMoney(
    (
      db
        .prepare(
          "SELECT COALESCE(SUM(commission_amount), 0) AS total FROM referral_commissions WHERE referrer_user_id = ? AND status IN ('pending', 'under_review')"
        )
        .get(user.id) as { total: number }
    ).total
  );

  const availableForPayout = getCustomerAvailableBalance(db, user.id);

  const cashCollectedTotal = roundMoney(
    (
      db
        .prepare(
          "SELECT COALESCE(SUM(commission_amount), 0) AS total FROM referral_commissions WHERE referrer_user_id = ? AND status = 'paid' AND COALESCE(settlement_type, 'cash_collected') = 'cash_collected'"
        )
        .get(user.id) as { total: number }
    ).total
  );

  const usedOnOrdersTotal = roundMoney(
    (
      db
        .prepare(
          "SELECT COALESCE(SUM(commission_amount), 0) AS total FROM referral_commissions WHERE referrer_user_id = ? AND status = 'paid' AND settlement_type = 'order_credit'"
        )
        .get(user.id) as { total: number }
    ).total
  );

  const reversedCommission = roundMoney(
    (
      db
        .prepare(
          "SELECT COALESCE(SUM(commission_amount), 0) AS total FROM referral_commissions WHERE referrer_user_id = ? AND status IN ('reversed', 'rejected')"
        )
        .get(user.id) as { total: number }
    ).total
  );

  const referrals = db
    .prepare(
      `SELECT a.id, a.attributed_at, a.source,
              SUBSTR(u.name, 1, 1) || '***' AS customer_masked
       FROM referral_attributions a
       JOIN users u ON u.id = a.referred_user_id
       WHERE a.referrer_user_id = ?
       ORDER BY a.attributed_at DESC LIMIT 50`
    )
    .all(user.id);

  const commissions = db
    .prepare(
      `SELECT c.id, c.created_at, o.order_number, c.referred_customer_label,
              c.product_name, c.eligible_amount_snapshot, c.commission_type_snapshot,
              c.commission_rate_snapshot, c.commission_amount, c.status,
              COALESCE(c.settlement_type, '') AS settlement_type,
              c.status_reason, c.approved_at, c.paid_at
       FROM referral_commissions c
       JOIN orders o ON o.id = c.order_id
       WHERE c.referrer_user_id = ?
       ORDER BY c.created_at DESC LIMIT 100`
    )
    .all(user.id);

  const payouts = db
    .prepare(
      `SELECT id, amount, payout_method, payout_destination_masked, status,
              transaction_ref, admin_note, requested_at, processed_at
       FROM referral_payout_requests
       WHERE referrer_user_id = ?
       ORDER BY requested_at DESC LIMIT 30`
    )
    .all(user.id);

  const myRateLabel =
    profile.custom_commission_type && profile.custom_commission_value !== null
      ? profile.custom_commission_type === "percent"
        ? `${profile.custom_commission_value}%`
        : `₹${profile.custom_commission_value} per item`
      : `${settings.default_commission_percent}%`;

  return NextResponse.json({
    referralCode,
    referralLink: `${serverEnv.appUrl}/?ref=${referralCode}`,
    profile,
    programEnabled: Boolean(settings.is_enabled),
    myRateLabel,
    defaultCommissionPercent: settings.default_commission_percent,
    payoutTerms: settings.payout_terms,
    summary: {
      totalReferrals,
      successfulReferrals,
      pendingCommission,
      approvedCommission: availableForPayout,
      availableForPayout,
      cashCollectedTotal,
      usedOnOrdersTotal,
      paidCommission: roundMoney(cashCollectedTotal + usedOnOrdersTotal),
      reversedCommission,
      cashCollectionRequested: Boolean(profile.cash_collection_requested),
    },
    referrals,
    commissions,
    payouts,
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const result = requestCustomerPayout(db, { userId: user.id });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to request shop cash collection.") },
      { status: 400 }
    );
  }
}
