import "server-only";
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { SCHEMA_SQL } from "./schema";
import {
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_FAQS,
  SEED_STORE_SETTINGS,
} from "./seed-data";
import { serverEnv } from "../server/env";
import { generateId, generateReferralCode, hashPassword } from "../server/security";

let dbInstance: Database.Database | null = null;

function resolveDbPath(): string {
  const configured = serverEnv.databasePath;
  if (configured === ":memory:") return ":memory:";
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
}

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;

  const dbPath = resolveDbPath();
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 10000");

  db.exec(SCHEMA_SQL);
  ensureOfflineColumns(db);
  ensureSeeded(db);
  backfillReferralCodes(db);

  dbInstance = db;
  return db;
}

function addColIfMissing(
  db: Database.Database,
  table: string,
  column: string,
  definition: string
): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function ensureOfflineColumns(db: Database.Database): void {
  addColIfMissing(db, "users", "approval_status", "TEXT NOT NULL DEFAULT 'approved'");
  addColIfMissing(db, "users", "rejection_reason", "TEXT DEFAULT ''");
  addColIfMissing(db, "users", "created_by", "TEXT");
  addColIfMissing(db, "orders", "invoice_number", "TEXT DEFAULT ''");
  addColIfMissing(db, "orders", "commission_redeemed", "REAL NOT NULL DEFAULT 0");
  addColIfMissing(db, "orders", "pickup_confirmed_at", "TEXT");
  addColIfMissing(db, "orders", "pickup_confirmed_by", "TEXT");
  addColIfMissing(db, "customer_referral_profiles", "custom_commission_type", "TEXT");
  addColIfMissing(db, "customer_referral_profiles", "custom_commission_value", "REAL");
  addColIfMissing(db, "customer_referral_profiles", "cash_collection_requested", "INTEGER NOT NULL DEFAULT 0");
  addColIfMissing(db, "customer_referral_profiles", "cash_requested_at", "TEXT");
  addColIfMissing(db, "referral_commissions", "settlement_type", "TEXT DEFAULT ''");
  addColIfMissing(db, "referral_commissions", "redeemed_order_id", "TEXT");
  addColIfMissing(db, "referral_commissions", "collected_by", "TEXT");
}

/** Testing helper: create an isolated in-memory database with full schema & seed. */
export function createIsolatedTestDb(): Database.Database {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  ensureSeeded(db);
  return db;
}

function ensureSeeded(db: Database.Database): void {
  const insertSettings = db.prepare(
    "INSERT OR IGNORE INTO store_settings (key, value) VALUES (?, ?)"
  );
  const insertFaq = db.prepare(
    "INSERT OR IGNORE INTO faqs (id, category, question, answer, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)"
  );

  const tx = db.transaction(() => {
    const catCount = (
      db.prepare("SELECT COUNT(*) AS count FROM categories").get() as { count: number }
    ).count;

    // Ensure single referral_settings row
    db.prepare(
      `INSERT OR IGNORE INTO referral_settings (id) VALUES (1)`
    ).run();

    for (const [key, value] of Object.entries(SEED_STORE_SETTINGS)) {
      insertSettings.run(key, value);
    }

    for (const faq of SEED_FAQS) {
      insertFaq.run(faq.id, faq.category, faq.question, faq.answer, faq.sort_order);
    }

    if (catCount === 0) {
      const insertCat = db.prepare(
        `INSERT OR IGNORE INTO categories (id, name, slug, description, image_url, sort_order, is_active, commission_rate)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
      );
      for (const c of SEED_CATEGORIES) {
        insertCat.run(
          c.id,
          c.name,
          c.slug,
          c.description,
          c.image_url,
          c.sort_order,
          c.commission_rate
        );
      }

      const insertProd = db.prepare(
        `INSERT OR IGNORE INTO products (
          id, category_id, sku, name, slug, short_description, description,
          price, compare_at_price, stock_qty, low_stock_threshold,
          is_made_to_order, lead_time_days, is_active, is_featured,
          is_bestseller, is_new_arrival, materials, care_instructions,
          customization_options_json, popularity_score, commission_type, commission_value
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const insertImg = db.prepare(
        `INSERT OR IGNORE INTO product_images (id, product_id, url, alt_text, sort_order) VALUES (?, ?, ?, ?, ?)`
      );
      const insertVar = db.prepare(
        `INSERT OR IGNORE INTO product_variants (id, product_id, variant_type, label, value, color_hex, price_delta, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
      );

      for (const p of SEED_PRODUCTS) {
        insertProd.run(
          p.id,
          p.category_id,
          p.sku,
          p.name,
          p.slug,
          p.short_description,
          p.description,
          p.price,
          p.compare_at_price,
          p.stock_qty,
          p.low_stock_threshold,
          p.is_made_to_order,
          p.lead_time_days,
          p.is_featured,
          p.is_bestseller,
          p.is_new_arrival,
          p.materials,
          p.care_instructions,
          JSON.stringify(p.customization_options),
          p.is_bestseller ? 10 : p.is_featured ? 5 : 1,
          p.commission_type ?? null,
          p.commission_value ?? null
        );
        p.images.forEach((img, idx) => {
          insertImg.run(generateId("img"), p.id, img.url, img.alt_text, idx);
        });
        p.variants.forEach((v) => {
          insertVar.run(
            generateId("var"),
            p.id,
            v.variant_type,
            v.label,
            v.value,
            v.color_hex ?? null,
            v.price_delta ?? 0
          );
        });
      }
    }

    // Bootstrap initial admin account only from explicit env variables (never hardcoded password in prod)
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD?.trim();
    const adminName = process.env.ADMIN_NAME?.trim() || "DIY Florest Owner";

    if (adminEmail && adminPassword && adminPassword.length >= 8) {
      const existing = db
        .prepare("SELECT id FROM users WHERE email = ?")
        .get(adminEmail) as { id: string } | undefined;
      if (!existing) {
        db.prepare(
          `INSERT INTO users (id, name, email, phone, password_hash, role)
           VALUES (?, ?, ?, '', ?, 'admin')`
        ).run(generateId("usr"), adminName, adminEmail, hashPassword(adminPassword));
      }
    }
  });

  tx();
}

/** Safe idempotent migration: assign unique referral codes to any user lacking one. */
export function backfillReferralCodes(db: Database.Database): number {
  const missing = db
    .prepare(
      `SELECT u.id FROM users u
       LEFT JOIN customer_referral_profiles p ON p.user_id = u.id
       WHERE p.id IS NULL`
    )
    .all() as Array<{ id: string }>;

  let created = 0;
  for (const row of missing) {
    assignUniqueReferralCode(db, row.id);
    created++;
  }
  return created;
}

/** Assign a cryptographically unique FLOR... referral code with retry on UNIQUE constraint. */
export function assignUniqueReferralCode(
  db: Database.Database,
  userId: string,
  maxAttempts = 12,
  codeFactory: () => string = () => generateReferralCode(5)
): string {
  const existing = db
    .prepare("SELECT referral_code FROM customer_referral_profiles WHERE user_id = ?")
    .get(userId) as { referral_code: string } | undefined;
  if (existing) return existing.referral_code;

  const insertStmt = db.prepare(
    `INSERT INTO customer_referral_profiles (id, user_id, referral_code, is_active)
     VALUES (?, ?, ?, 1)`
  );

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const code = codeFactory().toUpperCase();
    try {
      insertStmt.run(generateId("rprof"), userId, code);
      return code;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("UNIQUE") && msg.includes("referral_code")) {
        continue; // Retry with a fresh random code
      }
      if (msg.includes("UNIQUE") && msg.includes("user_id")) {
        const refetched = db
          .prepare("SELECT referral_code FROM customer_referral_profiles WHERE user_id = ?")
          .get(userId) as { referral_code: string } | undefined;
        if (refetched) return refetched.referral_code;
      }
      throw err;
    }
  }
  // Fallback longer code if high collision pressure
  const fallbackCode = generateReferralCode(8).toUpperCase();
  insertStmt.run(generateId("rprof"), userId, fallbackCode);
  return fallbackCode;
}

export function getStoreSettings(): Record<string, string> {
  const db = getDb();
  const rows = db
    .prepare("SELECT key, value FROM store_settings")
    .all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

export function logAudit(params: {
  actorUserId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  ipAddress?: string | null;
  details?: Record<string, unknown>;
}): void {
  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO audit_logs (id, actor_user_id, actor_role, action, entity_type, entity_id, ip_address, details_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      generateId("aud"),
      params.actorUserId ?? null,
      params.actorRole ?? null,
      params.action,
      params.entityType,
      params.entityId ?? null,
      params.ipAddress ?? null,
      JSON.stringify(params.details ?? {})
    );
  } catch {
    // Audit logging must not crash caller unexpectedly
  }
}
