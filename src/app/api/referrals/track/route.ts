import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getCurrentUser, REF_COOKIE_NAME } from "@/lib/server/auth";
import {
  attachReferralAttribution,
  getReferralSettings,
  validateReferralCode,
} from "@/lib/server/referrals";
import { serverEnv } from "@/lib/server/env";
import { verifySameOrigin } from "@/lib/server/security";

const trackSchema = z.object({
  code: z.string().trim().min(4).max(24),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ valid: false, error: "Invalid code format." }, { status: 400 });
  }

  const db = getDb();
  const settings = getReferralSettings(db);
  if (!settings.is_enabled) {
    return NextResponse.json({ valid: false, reason: "Referral program is paused." });
  }

  const user = await getCurrentUser();
  const check = validateReferralCode(db, parsed.data.code, user);
  if (!check.valid || !check.referral) {
    return NextResponse.json({ valid: false, reason: check.reason });
  }

  // First valid referral wins: do not overwrite an existing attribution cookie or DB record
  const existingCookie = req.cookies.get(REF_COOKIE_NAME)?.value;
  if (user) {
    const resAttr = attachReferralAttribution(db, {
      referredUserId: user.id,
      referredEmail: user.email,
      referredPhone: user.phone,
      referralCode: check.referral.referralCode,
      source: "link",
    });
    const finalCode = resAttr.referralCode || check.referral.referralCode;
    const res = NextResponse.json({
      valid: true,
      referralCode: finalCode,
      referrerName: check.referral.referrerName,
      attached: resAttr.attached,
    });
    if (!existingCookie) {
      res.cookies.set(REF_COOKIE_NAME, finalCode, {
        httpOnly: true,
        sameSite: "lax",
        secure: serverEnv.isProduction && serverEnv.appUrl.startsWith("https://"),
        path: "/",
        maxAge: Math.max(1, settings.attribution_window_days) * 86400,
      });
    }
    return res;
  }

  const res = NextResponse.json({
    valid: true,
    referralCode: existingCookie || check.referral.referralCode,
    referrerName: check.referral.referrerName,
    preservedExisting: Boolean(existingCookie),
  });

  if (!existingCookie) {
    res.cookies.set(REF_COOKIE_NAME, check.referral.referralCode, {
      httpOnly: true,
      sameSite: "lax",
      secure: serverEnv.isProduction && serverEnv.appUrl.startsWith("https://"),
      path: "/",
      maxAge: Math.max(1, settings.attribution_window_days) * 86400,
    });
  }

  return res;
}

export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") || "").trim();
  const db = getDb();
  const user = await getCurrentUser();
  const check = validateReferralCode(db, code, user);
  return NextResponse.json(check, { status: check.valid ? 200 : 400 });
}
