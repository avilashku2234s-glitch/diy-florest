import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  checkRateLimit,
  generateId,
  generateToken,
  getClientIp,
  hashPassword,
  sha256,
  verifySameOrigin,
} from "@/lib/server/security";
import { serverEnv } from "@/lib/server/env";

const forgotSchema = z.object({
  email: z.string().trim().email(),
});

const resetSchema = z.object({
  token: z.string().trim().min(20),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/(?=.*[a-zA-Z])(?=.*\d)/, "Password must include letters and a number."),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`auth:reset:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reset requests. Please try again later." },
      { status: 429 }
    );
  }

  const body = await req.json();

  // If token & password provided, execute reset
  if (typeof body?.token === "string") {
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reset request." },
        { status: 400 }
      );
    }
    const db = getDb();
    const tokenHash = sha256(parsed.data.token);
    const row = db
      .prepare(
        "SELECT id, user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?"
      )
      .get(tokenHash) as
      | { id: string; user_id: string; expires_at: string; used_at: string | null }
      | undefined;

    if (!row || row.used_at || new Date(row.expires_at).getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "This reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    const tx = db.transaction(() => {
      db.prepare(
        "UPDATE users SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL, updated_at = datetime('now') WHERE id = ?"
      ).run(hashPassword(parsed.data.password), row.user_id);
      db.prepare(
        "UPDATE password_resets SET used_at = datetime('now') WHERE id = ?"
      ).run(row.id);
      // Revoke all existing sessions for security
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(row.user_id);
    });
    tx();
    return NextResponse.json({
      message: "Your password has been updated. Please sign in with your new password.",
    });
  }

  // Otherwise, request a reset link
  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  const db = getDb();
  const user = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(parsed.data.email.toLowerCase()) as { id: string } | undefined;

  let devResetUrl: string | undefined;
  if (user) {
    const rawToken = generateToken(24);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    db.prepare(
      "INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)"
    ).run(generateId("pwr"), user.id, sha256(rawToken), expiresAt);
    // In local dev/demo mode where no email provider is configured, surface link safely
    if (serverEnv.demoMode && !serverEnv.isProduction) {
      devResetUrl = `/account/reset-password?token=${rawToken}`;
    }
  }

  // Always return generic response to prevent account enumeration
  return NextResponse.json({
    message:
      "If an account exists for that email address, a password reset link has been prepared.",
    ...(devResetUrl ? { demoResetLink: devResetUrl } : {}),
  });
}
