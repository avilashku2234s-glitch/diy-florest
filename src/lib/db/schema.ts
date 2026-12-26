export const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  phone TEXT DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
  is_active INTEGER NOT NULL DEFAULT 1,
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK(approval_status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT DEFAULT '',
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS addresses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT 'Home',
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  house_flat TEXT NOT NULL,
  street TEXT NOT NULL,
  landmark TEXT DEFAULT '',
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  commission_rate REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  short_description TEXT DEFAULT '',
  description TEXT NOT NULL,
  price REAL NOT NULL CHECK(price >= 0),
  compare_at_price REAL CHECK(compare_at_price IS NULL OR compare_at_price >= 0),
  stock_qty INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 3,
  is_made_to_order INTEGER NOT NULL DEFAULT 0,
  lead_time_days INTEGER NOT NULL DEFAULT 3,
  is_active INTEGER NOT NULL DEFAULT 1,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_bestseller INTEGER NOT NULL DEFAULT 0,
  is_new_arrival INTEGER NOT NULL DEFAULT 0,
  materials TEXT DEFAULT '',
  care_instructions TEXT DEFAULT '',
  customization_options_json TEXT DEFAULT '[]',
  popularity_score INTEGER NOT NULL DEFAULT 0,
  commission_type TEXT CHECK(commission_type IS NULL OR commission_type IN ('percent', 'fixed')),
  commission_value REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  variant_type TEXT NOT NULL CHECK(variant_type IN ('color', 'size')),
  label TEXT NOT NULL,
  value TEXT NOT NULL,
  color_hex TEXT,
  price_delta REAL NOT NULL DEFAULT 0,
  stock_qty INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS wishlists (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS carts (
  id TEXT PRIMARY KEY,
  user_id TEXT UNIQUE,
  session_key TEXT UNIQUE,
  coupon_code TEXT,
  referral_code TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cart_items (
  id TEXT PRIMARY KEY,
  cart_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity > 0 AND quantity <= 50),
  selected_color TEXT DEFAULT '',
  selected_size TEXT DEFAULT '',
  personalization_note TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  description TEXT DEFAULT '',
  discount_type TEXT NOT NULL CHECK(discount_type IN ('percent', 'fixed')),
  discount_value REAL NOT NULL CHECK(discount_value > 0),
  min_order_amount REAL NOT NULL DEFAULT 0,
  max_discount_amount REAL,
  usage_limit INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  starts_at TEXT,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  invoice_number TEXT DEFAULT '',
  user_id TEXT,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  shipping_address_json TEXT NOT NULL,
  shipping_pincode TEXT NOT NULL DEFAULT '',
  shipping_phone_hash TEXT DEFAULT '',
  shipping_address_hash TEXT DEFAULT '',
  payment_method TEXT NOT NULL DEFAULT 'shop_pickup',
  payment_status TEXT NOT NULL DEFAULT 'pending_pickup',
  payment_mode TEXT NOT NULL DEFAULT 'shop_pickup',
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  order_status TEXT NOT NULL DEFAULT 'reserved',
  subtotal REAL NOT NULL,
  discount_amount REAL NOT NULL DEFAULT 0,
  commission_redeemed REAL NOT NULL DEFAULT 0,
  coupon_code TEXT,
  shipping_fee REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL,
  estimated_delivery_date TEXT,
  tracking_number TEXT DEFAULT '',
  courier_name TEXT DEFAULT 'Shop Pickup',
  shiprocket_order_id TEXT DEFAULT '',
  shiprocket_shipment_id TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  referrer_user_id TEXT,
  referral_code_used TEXT,
  pickup_confirmed_at TEXT,
  pickup_confirmed_by TEXT,
  delivered_at TEXT,
  cancelled_at TEXT,
  refund_status TEXT DEFAULT 'none',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (referrer_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  product_sku TEXT NOT NULL,
  product_image TEXT DEFAULT '',
  category_id TEXT,
  unit_price REAL NOT NULL,
  quantity INTEGER NOT NULL,
  line_subtotal REAL NOT NULL,
  line_discount REAL NOT NULL DEFAULT 0,
  line_net_amount REAL NOT NULL,
  selected_color TEXT DEFAULT '',
  selected_size TEXT DEFAULT '',
  personalization_note TEXT DEFAULT '',
  is_made_to_order INTEGER NOT NULL DEFAULT 0,
  lead_time_days INTEGER NOT NULL DEFAULT 3,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS order_status_history (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  status TEXT NOT NULL,
  note TEXT DEFAULT '',
  updated_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_order_id TEXT,
  provider_payment_id TEXT UNIQUE,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL,
  signature_verified INTEGER NOT NULL DEFAULT 0,
  mode TEXT NOT NULL DEFAULT 'shop_pickup',
  raw_metadata_json TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payment_events (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  processed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  user_id TEXT,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
  title TEXT DEFAULT '',
  comment TEXT NOT NULL,
  is_verified_purchase INTEGER NOT NULL DEFAULT 0,
  is_approved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS custom_orders (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  product_type TEXT NOT NULL,
  preferred_colors TEXT NOT NULL,
  approximate_size TEXT NOT NULL,
  budget_range TEXT NOT NULL,
  personalization_details TEXT NOT NULL,
  reference_image_urls_json TEXT DEFAULT '[]',
  needed_by_date TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'reviewing', 'quoted', 'accepted', 'in_progress', 'completed', 'declined')),
  admin_notes TEXT DEFAULT '',
  quoted_price REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  subscribed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS store_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS faqs (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

-- =====================================================================
-- REFERRAL & COMMISSION SYSTEM TABLES
-- =====================================================================

CREATE TABLE IF NOT EXISTS referral_settings (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  is_enabled INTEGER NOT NULL DEFAULT 1,
  default_commission_percent REAL NOT NULL DEFAULT 10,
  default_commission_type TEXT NOT NULL DEFAULT 'percent' CHECK(default_commission_type IN ('percent', 'fixed')),
  default_fixed_commission REAL NOT NULL DEFAULT 0,
  min_order_value REAL NOT NULL DEFAULT 0,
  attribution_window_days INTEGER NOT NULL DEFAULT 30,
  holding_period_days INTEGER NOT NULL DEFAULT 0,
  include_shipping_in_commission INTEGER NOT NULL DEFAULT 0,
  include_tax_in_commission INTEGER NOT NULL DEFAULT 0,
  allow_manual_code_entry INTEGER NOT NULL DEFAULT 1,
  min_payout_amount REAL NOT NULL DEFAULT 1,
  payout_terms TEXT NOT NULL DEFAULT 'Once your referred friend purchases their order at the DIY Florest shop and admin confirms it, your commission becomes immediately available. Use it to discount a new order or collect cash directly from our shop counter.',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customer_referral_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  referral_code TEXT NOT NULL UNIQUE,
  is_active INTEGER NOT NULL DEFAULT 1,
  custom_commission_type TEXT CHECK(custom_commission_type IS NULL OR custom_commission_type IN ('percent', 'fixed')),
  custom_commission_value REAL,
  cash_collection_requested INTEGER NOT NULL DEFAULT 0,
  cash_requested_at TEXT,
  payout_method TEXT DEFAULT '',
  payout_account_masked TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS referral_attributions (
  id TEXT PRIMARY KEY,
  referred_user_id TEXT NOT NULL UNIQUE,
  referrer_user_id TEXT NOT NULL,
  referral_code TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'link' CHECK(source IN ('link', 'checkout_manual')),
  attributed_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  first_order_id TEXT,
  is_flagged INTEGER NOT NULL DEFAULT 0,
  flag_reason TEXT DEFAULT '',
  FOREIGN KEY (referred_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (referrer_user_id) REFERENCES users(id) ON DELETE CASCADE,
  CHECK(referred_user_id != referrer_user_id)
);

CREATE TABLE IF NOT EXISTS referral_commissions (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  order_item_id TEXT NOT NULL UNIQUE,
  referrer_user_id TEXT NOT NULL,
  referred_user_id TEXT,
  referred_customer_label TEXT NOT NULL,
  referral_code TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  eligible_amount_snapshot REAL NOT NULL,
  commission_type_snapshot TEXT NOT NULL CHECK(commission_type_snapshot IN ('percent', 'fixed')),
  commission_rate_snapshot REAL NOT NULL,
  commission_amount REAL NOT NULL CHECK(commission_amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'under_review', 'approved', 'paid', 'rejected', 'reversed')),
  settlement_type TEXT DEFAULT '' CHECK(settlement_type IN ('', 'cash_collected', 'order_credit')),
  redeemed_order_id TEXT,
  flag_reason TEXT DEFAULT '',
  status_reason TEXT DEFAULT '',
  holding_until TEXT,
  approved_at TEXT,
  paid_at TEXT,
  collected_by TEXT,
  payout_request_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE,
  FOREIGN KEY (referrer_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (referred_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS referral_payout_requests (
  id TEXT PRIMARY KEY,
  referrer_user_id TEXT NOT NULL,
  amount REAL NOT NULL CHECK(amount > 0),
  payout_method TEXT NOT NULL DEFAULT 'shop_cash',
  payout_destination_encrypted TEXT NOT NULL DEFAULT '',
  payout_destination_masked TEXT NOT NULL DEFAULT 'Shop Counter Cash',
  status TEXT NOT NULL DEFAULT 'requested' CHECK(status IN ('requested', 'approved', 'paid', 'rejected')),
  admin_note TEXT DEFAULT '',
  transaction_ref TEXT DEFAULT '',
  requested_at TEXT NOT NULL DEFAULT (datetime('now')),
  processed_at TEXT,
  processed_by TEXT,
  FOREIGN KEY (referrer_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS referral_payout_transactions (
  id TEXT PRIMARY KEY,
  payout_request_id TEXT,
  referrer_user_id TEXT NOT NULL,
  amount REAL NOT NULL,
  payout_method TEXT NOT NULL,
  transaction_ref TEXT NOT NULL,
  recorded_by TEXT NOT NULL,
  note TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (referrer_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS referral_audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details_json TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  ip_address TEXT,
  details_json TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ref_profiles_code ON customer_referral_profiles(referral_code);
CREATE INDEX IF NOT EXISTS idx_ref_comm_referrer ON referral_commissions(referrer_user_id);
CREATE INDEX IF NOT EXISTS idx_ref_comm_order ON referral_commissions(order_id);
CREATE INDEX IF NOT EXISTS idx_ref_comm_status ON referral_commissions(status);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id, is_approved);
`;
