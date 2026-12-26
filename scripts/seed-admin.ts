// Bootstrap or promote an Admin user directly in SQLite (works standalone via tsx without Next.js bundler).
// Usage: ADMIN_EMAIL=owner@yourdomain.com ADMIN_PASSWORD=StrongPassword123 npx tsx scripts/seed-admin.ts
import Database from "better-sqlite3";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { SCHEMA_SQL } from "../src/lib/db/schema";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD?.trim();
const name = process.env.ADMIN_NAME?.trim() || "DIY Florest Owner";
const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/diy-florest.db");

if (!email || !password || password.length < 8) {
  console.error(
    "Usage: ADMIN_EMAIL=owner@yourdomain.com ADMIN_PASSWORD=StrongPassword123 npx tsx scripts/seed-admin.ts"
  );
  process.exit(1);
}

function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

function generateReferralCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(5);
  return "FLOR" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(SCHEMA_SQL);

const existing = db.prepare("SELECT id, role FROM users WHERE email = ?").get(email) as
  | { id: string; role: string }
  | undefined;

if (existing) {
  db.prepare(
    "UPDATE users SET role = 'admin', is_active = 1, approval_status = 'approved', password_hash = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(hashPassword(password), existing.id);
  console.log(`Updated existing account ${email} to active admin.`);
} else {
  const id = `usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const code = generateReferralCode();
  db.transaction(() => {
    db.prepare(
      `INSERT INTO users (id, name, email, phone, password_hash, role, is_active, approval_status, created_by)
       VALUES (?, ?, ?, '', ?, 'admin', 1, 'approved', 'cli_seed')`
    ).run(id, name, email, hashPassword(password));
    db.prepare(
      "INSERT INTO customer_referral_profiles (id, user_id, referral_code, is_active) VALUES (?, ?, ?, 1)"
    ).run(`rprof_${crypto.randomUUID().slice(0, 12)}`, id, code);
  })();
  console.log(`Created admin account ${email} (referral code: ${code}).`);
}
db.close();
