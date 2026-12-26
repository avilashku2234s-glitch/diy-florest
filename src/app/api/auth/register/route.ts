import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, registerUserAccount } from "@/lib/server/auth";
import { getDb, logAudit } from "@/lib/db";
import { attachReferralAttribution } from "@/lib/server/referrals";
import {
  checkRateLimit,
  getClientIp,
  safeErrorMessage,
  verifySameOrigin,
} from "@/lib/server/security";

const requestSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z.string().trim().min(10, "Enter a valid 10-digit mobile number.").max(20),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128)
    .regex(/(?=.*[a-zA-Z])(?=.*\d)/, "Password must include letters and a number."),
  referralCode: z.string().trim().max(20).optional(),
});

/**
 * Admin-only account policy:
 * Public visitors can only submit a Pending Account Request — only Admin can approve/activate or create accounts.
 * Logged-in non-admin customers are strictly blocked from creating accounts for others.
 */
export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const currentUser = await getCurrentUser();
  if (currentUser && currentUser.role !== "admin") {
    return NextResponse.json(
      {
        error:
          "Only the store Admin can create customer or admin accounts. Customers cannot create accounts for others.",
      },
      { status: 403 }
    );
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`auth:register:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many account requests. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid details." },
        { status: 400 }
      );
    }

    const user = registerUserAccount({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      password: parsed.data.password,
      role: "customer",
      approvalStatus: "pending",
      createdBy: "self_request",
    });

    if (parsed.data.referralCode?.trim()) {
      const db = getDb();
      attachReferralAttribution(db, {
        referredUserId: user.id,
        referredEmail: user.email,
        referredPhone: user.phone,
        referralCode: parsed.data.referralCode.trim(),
        source: "link",
      });
    }

    logAudit({
      actorUserId: user.id,
      actorRole: "applicant",
      action: "account_request_submitted",
      entityType: "user",
      entityId: user.id,
      ipAddress: ip,
      details: { email: user.email },
    });

    return NextResponse.json(
      {
        pendingApproval: true,
        message:
          "Your account request has been sent to the DIY Florest Admin. You will be able to sign in once the Admin approves your ID.",
      },
      { status: 202 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to submit account request.") },
      { status: 400 }
    );
  }
}
