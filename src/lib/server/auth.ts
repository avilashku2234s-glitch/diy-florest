import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb, assignUniqueReferralCode } from "@/lib/db";
import {
  generateId,
  generateToken,
  sha256,
  hashPassword,
  verifyPassword,
  publicError,
} from "./security";
import { serverEnv } from "./env";

export const SESSION_COOKIE_NAME = "df_session";
export const CART_COOKIE_NAME = "df_cart_key";
export const REF_COOKIE_NAME = "df_ref_code";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin";
  referral_code: string;
  created_at: string;
}

const CUSTOMER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const ADMIN_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_FAILED_ATTEMPTS = 6;
const LOCKOUT_MINUTES = 15;

export function setSessionCookie(
  res: NextResponse,
  rawToken: string,
  role: "customer" | "admin"
): void {
  const maxAge =
    role === "admin"
      ? Math.floor(ADMIN_SESSION_TTL_MS / 1000)
      : Math.floor(CUSTOMER_SESSION_TTL_MS / 1000);
  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: serverEnv.isProduction && serverEnv.appUrl.startsWith("https://"),
    path: "/",
    maxAge,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: serverEnv.isProduction && serverEnv.appUrl.startsWith("https://"),
    path: "/",
    maxAge: 0,
  });
}

export function createSession(
  userId: string,
  role: "customer" | "admin",
  meta?: { ip?: string; userAgent?: string }
): string {
  const db = getDb();
  const rawToken = generateToken(32);
  const tokenHash = sha256(rawToken);
  const ttl = role === "admin" ? ADMIN_SESSION_TTL_MS : CUSTOMER_SESSION_TTL_MS;
  const expiresAt = new Date(Date.now() + ttl).toISOString();

  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at, ip_address, user_agent)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    generateId("ses"),
    userId,
    tokenHash,
    expiresAt,
    meta?.ip ?? null,
    meta?.userAgent?.slice(0, 200) ?? null
  );
  return rawToken;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 32) return null;

  const db = getDb();
  const tokenHash = sha256(rawToken);
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at,
              s.id AS session_id, s.expires_at,
              COALESCE(p.referral_code, '') AS referral_code
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN customer_referral_profiles p ON p.user_id = u.id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | (AuthUser & { is_active: number; session_id: string; expires_at: string })
    | undefined;

  if (!row || !row.is_active) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(row.session_id);
    return null;
  }

  let refCode = row.referral_code;
  if (!refCode) {
    refCode = assignUniqueReferralCode(db, row.id);
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    referral_code: refCode,
    created_at: row.created_at,
  };
}

export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) throw publicError("Please sign in to continue.");
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) throw publicError("Authentication required.");
  if (user.role !== "admin") throw publicError("Admin access required.");
  return user;
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return;
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(rawToken));
}

export function registerUserAccount(params: {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role?: "customer" | "admin";
  approvalStatus?: "pending" | "approved" | "rejected";
  createdBy?: string | null;
  customCommissionType?: "percent" | "fixed" | null;
  customCommissionValue?: number | null;
}): AuthUser {
  const db = getDb();
  const email = params.email.trim().toLowerCase();
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(email) as { id: string } | undefined;
  if (existing) {
    throw publicError("An account with this email address already exists.");
  }

  const userId = generateId("usr");
  const passwordHash = hashPassword(params.password);
  const role = params.role ?? "customer";
  const approvalStatus = params.approvalStatus ?? "approved";
  const isActive = approvalStatus === "approved" ? 1 : 0;

  let referralCode = "";
  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO users (id, name, email, phone, password_hash, role, is_active, approval_status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      params.name.trim(),
      email,
      params.phone?.trim() ?? "",
      passwordHash,
      role,
      isActive,
      approvalStatus,
      params.createdBy ?? null
    );
    referralCode = assignUniqueReferralCode(db, userId);
    if (params.customCommissionType && params.customCommissionValue !== undefined && params.customCommissionValue !== null) {
      db.prepare(
        `UPDATE customer_referral_profiles SET custom_commission_type = ?, custom_commission_value = ? WHERE user_id = ?`
      ).run(params.customCommissionType, params.customCommissionValue, userId);
    }
  });
  tx();

  return {
    id: userId,
    name: params.name.trim(),
    email,
    phone: params.phone?.trim() ?? "",
    role,
    referral_code: referralCode,
    created_at: new Date().toISOString(),
  };
}

export function authenticateUser(emailInput: string, password: string): AuthUser {
  const db = getDb();
  const email = emailInput.trim().toLowerCase();
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.password_hash, u.is_active,
              u.approval_status, u.failed_login_attempts, u.locked_until, u.created_at
       FROM users u
       WHERE u.email = ?`
    )
    .get(email) as
    | {
        id: string;
        name: string;
        email: string;
        phone: string;
        role: "customer" | "admin";
        password_hash: string;
        is_active: number;
        approval_status: string;
        failed_login_attempts: number;
        locked_until: string | null;
        created_at: string;
      }
    | undefined;

  if (!row) {
    throw publicError("Invalid email or password.");
  }

  if (row.approval_status === "pending") {
    throw publicError("Your account request is waiting for admin approval.");
  }
  if (row.approval_status === "rejected") {
    throw publicError("Your account request was rejected by the store admin.");
  }
  if (!row.is_active) {
    throw publicError("This account is currently disabled. Please contact the shop admin.");
  }

  if (row.locked_until && new Date(row.locked_until).getTime() > Date.now()) {
    throw publicError(
      "Too many failed attempts. Please wait a few minutes and try again."
    );
  }

  if (!verifyPassword(password, row.password_hash)) {
    const nextAttempts = row.failed_login_attempts + 1;
    const lockedUntil =
      nextAttempts >= MAX_FAILED_ATTEMPTS
        ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString()
        : null;
    db.prepare(
      `UPDATE users SET failed_login_attempts = ?, locked_until = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(nextAttempts, lockedUntil, row.id);
    throw publicError("Invalid email or password.");
  }

  db.prepare(
    `UPDATE users SET failed_login_attempts = 0, locked_until = NULL, updated_at = datetime('now') WHERE id = ?`
  ).run(row.id);

  const referralCode = assignUniqueReferralCode(db, row.id);
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    referral_code: referralCode,
    created_at: row.created_at,
  };
}
