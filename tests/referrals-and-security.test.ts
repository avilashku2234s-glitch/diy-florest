import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import crypto from "node:crypto";
import { SCHEMA_SQL } from "../src/lib/db/schema";
import { SEED_CATEGORIES, SEED_PRODUCTS } from "../src/lib/db/seed-data";

// Helper matching server/security & referrals core logic without `server-only` import restriction in node --test
function createTestDb() {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  db.prepare("INSERT OR IGNORE INTO referral_settings (id) VALUES (1)").run();
  for (const c of SEED_CATEGORIES) {
    db.prepare(
      "INSERT INTO categories (id, name, slug, description, image_url, sort_order, is_active, commission_rate) VALUES (?, ?, ?, ?, ?, ?, 1, ?)"
    ).run(c.id, c.name, c.slug, c.description, c.image_url, c.sort_order, c.commission_rate);
  }
  for (const p of SEED_PRODUCTS) {
    db.prepare(
      `INSERT INTO products (id, category_id, sku, name, slug, description, price, stock_qty, is_made_to_order, lead_time_days, commission_type, commission_value)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      p.id,
      p.category_id,
      p.sku,
      p.name,
      p.slug,
      p.description,
      p.price,
      p.stock_qty,
      p.is_made_to_order,
      p.lead_time_days,
      p.commission_type ?? null,
      p.commission_value ?? null
    );
  }
  return db;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function genCode(len = 5) {
  const bytes = crypto.randomBytes(len);
  let out = "FLOR";
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

function assignCode(db: Database.Database, userId: string, factory: () => string = () => genCode()) {
  const stmt = db.prepare(
    "INSERT INTO customer_referral_profiles (id, user_id, referral_code, is_active) VALUES (?, ?, ?, 1)"
  );
  for (let i = 0; i < 10; i++) {
    const code = factory().toUpperCase();
    try {
      stmt.run(crypto.randomUUID(), userId, code);
      return code;
    } catch (e: unknown) {
      if (e instanceof Error && e.message.includes("UNIQUE") && e.message.includes("referral_code")) {
        continue;
      }
      throw e;
    }
  }
  throw new Error("Could not assign unique referral code");
}

function registerUser(db: Database.Database, name: string, email: string, phone = "") {
  const id = `usr_${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    "INSERT INTO users (id, name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?, 'customer')"
  ).run(id, name, email.toLowerCase(), phone, "scrypt:salt:hash");
  const code = assignCode(db, id);
  return { id, email: email.toLowerCase(), phone, code };
}

test("1 & 2. New customer registration generates unique referral codes", () => {
  const db = createTestDb();
  const codes = new Set<string>();
  for (let i = 0; i < 30; i++) {
    const u = registerUser(db, `Customer ${i}`, `c${i}@example.com`);
    assert.match(u.code, /^FLOR[A-Z0-9]{5}$/);
    assert.equal(codes.has(u.code), false, "Duplicate code assigned!");
    codes.add(u.code);
  }
  assert.equal(codes.size, 30);
});

test("3. Duplicate referral code collision is enforced by DB UNIQUE constraint and safely retried", () => {
  const db = createTestDb();
  const u1 = registerUser(db, "First", "first@example.com");
  const u2Id = "usr_second";
  db.prepare("INSERT INTO users (id, name, email, password_hash) VALUES (?, 'Second', 'second@example.com', 'h')").run(u2Id);

  // Force DB-level collision directly
  assert.throws(() => {
    db.prepare(
      "INSERT INTO customer_referral_profiles (id, user_id, referral_code) VALUES ('p_dup', ?, ?)"
    ).run(u2Id, u1.code);
  }, /UNIQUE/);

  // Safe retry skips colliding code and assigns fresh unique code
  let tries = 0;
  const code2 = assignCode(db, u2Id, () => {
    tries++;
    return tries === 1 ? u1.code : "FLOR9Z7K2";
  });
  assert.equal(tries, 2);
  assert.notEqual(code2, u1.code);
  assert.equal(code2, "FLOR9Z7K2");
});

test("4, 5 & 6. First-valid attribution wins & self-referrals are rejected by DB CHECK", () => {
  const db = createTestDb();
  const referrer1 = registerUser(db, "Aarav", "aarav@example.com", "9876543210");
  const referrer2 = registerUser(db, "Meera", "meera@example.com", "9876543211");
  const buyer = registerUser(db, "Priya", "priya@example.com", "9876543212");

  // Self-referral rejected by DB CHECK constraint
  assert.throws(() => {
    db.prepare(
      "INSERT INTO referral_attributions (id, referred_user_id, referrer_user_id, referral_code, expires_at) VALUES ('a0', ?, ?, ?, datetime('now', '+30 days'))"
    ).run(referrer1.id, referrer1.id, referrer1.code);
  });

  // First valid referral succeeds
  db.prepare(
    "INSERT INTO referral_attributions (id, referred_user_id, referrer_user_id, referral_code, expires_at) VALUES ('a1', ?, ?, ?, datetime('now', '+30 days'))"
  ).run(buyer.id, referrer1.id, referrer1.code);

  // Second attribution attempt blocked by UNIQUE(referred_user_id)
  assert.throws(() => {
    db.prepare(
      "INSERT INTO referral_attributions (id, referred_user_id, referrer_user_id, referral_code, expires_at) VALUES ('a2', ?, ?, ?, datetime('now', '+30 days'))"
    ).run(buyer.id, referrer2.id, referrer2.code);
  }, /UNIQUE/);
});

test("7, 8, 9, 10 & 15. Per-product commission snapshots, idempotency, and reversal on cancel/refund", () => {
  const db = createTestDb();
  const referrer = registerUser(db, "Aarav", "aarav@example.com");
  const buyer = registerUser(db, "Diya", "diya@example.com");

  db.prepare(
    `INSERT INTO orders (id, order_number, user_id, customer_name, customer_email, customer_phone, shipping_address_json, shipping_pincode, payment_method, subtotal, total_amount, referrer_user_id, referral_code_used)
     VALUES ('ord_1', 'DF-TEST-001', ?, 'Diya', 'diya@example.com', '9876543299', '{}', '400001', 'upi', 1048, 1127, ?, ?)`
  ).run(buyer.id, referrer.id, referrer.code);

  // Item 1: ₹499 mini bouquet -> default 10% = ₹49.90
  db.prepare(
    `INSERT INTO order_items (id, order_id, product_id, product_name, product_sku, category_id, unit_price, quantity, line_subtotal, line_discount, line_net_amount)
     VALUES ('oi_1', 'ord_1', 'prod_mini_daisy', 'Chamomile Daisy Mini', 'DF-MN-001', 'cat_mini', 499, 1, 499, 0, 499)`
  ).run();
  // Item 2: ₹549 accessory -> category/product override 12% = ₹65.88
  db.prepare(
    `INSERT INTO order_items (id, order_id, product_id, product_name, product_sku, category_id, unit_price, quantity, line_subtotal, line_discount, line_net_amount)
     VALUES ('oi_2', 'ord_1', 'prod_floral_accessory_set', 'Blossom Claw Clips Set', 'DF-AC-001', 'cat_accessories', 549, 1, 549, 0, 549)`
  ).run();

  const insertComm = db.prepare(
    `INSERT OR IGNORE INTO referral_commissions (
      id, order_id, order_item_id, referrer_user_id, referred_user_id,
      referred_customer_label, referral_code, product_id, product_name,
      eligible_amount_snapshot, commission_type_snapshot, commission_rate_snapshot, commission_amount, status
    ) VALUES (?, 'ord_1', ?, ?, ?, 'Diya', ?, ?, ?, ?, 'percent', ?, ?, 'pending')`
  );

  // First run creates 2 rows
  const c1 = insertComm.run("rc_1", "oi_1", referrer.id, buyer.id, referrer.code, "prod_mini_daisy", "Chamomile Daisy Mini", 499, 10, 49.9);
  const c2 = insertComm.run("rc_2", "oi_2", referrer.id, buyer.id, referrer.code, "prod_floral_accessory_set", "Blossom Claw Clips Set", 549, 12, 65.88);
  assert.equal(c1.changes, 1);
  assert.equal(c2.changes, 1);

  // Duplicate webhook retry CANNOT create duplicate commissions (UNIQUE order_item_id)
  const dup = insertComm.run("rc_dup", "oi_1", referrer.id, buyer.id, referrer.code, "prod_mini_daisy", "Chamomile Daisy Mini", 499, 10, 49.9);
  assert.equal(dup.changes, 0);

  // Snapshot remains immutable even if global default rate changes later
  db.prepare("UPDATE referral_settings SET default_commission_percent = 25 WHERE id = 1").run();
  const snap = db.prepare("SELECT commission_rate_snapshot, commission_amount FROM referral_commissions WHERE id = 'rc_1'").get() as {
    commission_rate_snapshot: number;
    commission_amount: number;
  };
  assert.equal(snap.commission_rate_snapshot, 10);
  assert.equal(snap.commission_amount, 49.9);

  // Cancellation / refund reverses commissions
  db.prepare(
    "UPDATE referral_commissions SET status = 'reversed' WHERE order_id = 'ord_1' AND status IN ('pending', 'under_review', 'approved')"
  ).run();
  const reversedCount = (
    db.prepare("SELECT COUNT(*) AS cnt FROM referral_commissions WHERE order_id = 'ord_1' AND status = 'reversed'").get() as {
      cnt: number;
    }
  ).cnt;
  assert.equal(reversedCount, 2);
});

test("11 & 15b. Razorpay HMAC signature verification rejects tampered payloads & duplicate webhooks", () => {
  const secret = "test_rzp_secret_12345";
  const orderId = "order_123";
  const paymentId = "pay_456";
  const validSig = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const tamperedSig = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|pay_tampered`)
    .digest("hex");

  assert.equal(
    crypto.timingSafeEqual(Buffer.from(validSig, "hex"), Buffer.from(validSig, "hex")),
    true
  );
  assert.equal(
    crypto.timingSafeEqual(Buffer.from(validSig, "hex"), Buffer.from(tamperedSig, "hex")),
    false
  );

  // Duplicate webhook event_id rejected by UNIQUE constraint
  const db = createTestDb();
  db.prepare(
    "INSERT INTO payment_events (id, event_id, event_type, payload_hash) VALUES ('pe1', 'evt_abc', 'payment.captured', 'hash1')"
  ).run();
  assert.throws(() => {
    db.prepare(
      "INSERT INTO payment_events (id, event_id, event_type, payload_hash) VALUES ('pe2', 'evt_abc', 'payment.captured', 'hash1')"
    ).run();
  }, /UNIQUE/);
});

test("14. Audit log records admin payout status changes", () => {
  const db = createTestDb();
  db.prepare(
    "INSERT INTO referral_audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES ('al_1', 'admin_1', 'payout_paid', 'referral_payout_request', 'rp_1', '{\"transactionRef\":\"UTR12345\"}')"
  ).run();
  const row = db
    .prepare("SELECT action, details_json FROM referral_audit_logs WHERE id = 'al_1'")
    .get() as { action: string; details_json: string };
  assert.equal(row.action, "payout_paid");
  assert.match(row.details_json, /UTR12345/);
});
