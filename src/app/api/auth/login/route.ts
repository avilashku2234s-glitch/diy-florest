import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateUser,
  createSession,
  setSessionCookie,
  REF_COOKIE_NAME,
} from "@/lib/server/auth";
import { getDb, logAudit } from "@/lib/db";
import { attachReferralAttribution } from "@/lib/server/referrals";
import {
  checkRateLimit,
  getClientIp,
  safeErrorMessage,
  verifySameOrigin,
} from "@/lib/server/security";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`auth:login:${ip}`, 20, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials." },
        { status: 400 }
      );
    }

    const user = authenticateUser(parsed.data.email, parsed.data.password);

    // If a customer arrived via referral link before logging in, apply first-valid-wins only if not already attributed
    const cookieRef = req.cookies.get(REF_COOKIE_NAME)?.value?.trim();
    if (cookieRef && user.role === "customer") {
      const db = getDb();
      attachReferralAttribution(db, {
        referredUserId: user.id,
        referredEmail: user.email,
        referredPhone: user.phone,
        referralCode: cookieRef,
        source: "link",
      });
    }

    const token = createSession(user.id, user.role, {
      ip,
      userAgent: req.headers.get("user-agent") ?? undefined,
    });

    logAudit({
      actorUserId: user.id,
      actorRole: user.role,
      action: "user_login",
      entityType: "user",
      entityId: user.id,
      ipAddress: ip,
    });

    const res = NextResponse.json({ user });
    setSessionCookie(res, token, user.role);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Invalid email or password.") },
      { status: 401 }
    );
  }
}
