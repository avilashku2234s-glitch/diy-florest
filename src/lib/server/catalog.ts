import "server-only";
import { getDb } from "@/lib/db";
import { safeJsonParse } from "@/lib/utils";

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_active: number;
  commission_rate: number | null;
  product_count?: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text: string;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  variant_type: "color" | "size";
  label: string;
  value: string;
  color_hex: string | null;
  price_delta: number;
  stock_qty: number | null;
  is_active: number;
}

export interface ProductRecord {
  id: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  sku: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  stock_qty: number;
  low_stock_threshold: number;
  is_made_to_order: number;
  lead_time_days: number;
  is_active: number;
  is_featured: number;
  is_bestseller: number;
  is_new_arrival: number;
  materials: string;
  care_instructions: string;
  customization_options: string[];
  popularity_score: number;
  commission_type: "percent" | "fixed" | null;
  commission_value: number | null;
  images: ProductImage[];
  variants: ProductVariant[];
  avg_rating: number | null;
  review_count: number;
  created_at: string;
}

function hydrateProducts(rows: Array<Record<string, unknown>>): ProductRecord[] {
  if (rows.length === 0) return [];
  const db = getDb();
  const ids = rows.map((r) => String(r.id));
  const placeholders = ids.map(() => "?").join(",");

  const images = db
    .prepare(
      `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`
    )
    .all(...ids) as ProductImage[];

  const variants = db
    .prepare(
      `SELECT * FROM product_variants WHERE product_id IN (${placeholders}) AND is_active = 1`
    )
    .all(...ids) as ProductVariant[];

  const reviewStats = db
    .prepare(
      `SELECT product_id, AVG(rating) AS avg_rating, COUNT(*) AS cnt
       FROM reviews
       WHERE product_id IN (${placeholders}) AND is_approved = 1
       GROUP BY product_id`
    )
    .all(...ids) as Array<{ product_id: string; avg_rating: number; cnt: number }>;

  const imgMap = new Map<string, ProductImage[]>();
  for (const img of images) {
    const arr = imgMap.get(img.product_id) ?? [];
    arr.push(img);
    imgMap.set(img.product_id, arr);
  }
  const varMap = new Map<string, ProductVariant[]>();
  for (const v of variants) {
    const arr = varMap.get(v.product_id) ?? [];
    arr.push(v);
    varMap.set(v.product_id, arr);
  }
  const revMap = new Map(reviewStats.map((s) => [s.product_id, s]));

  return rows.map((r) => {
    const id = String(r.id);
    const stat = revMap.get(id);
    return {
      id,
      category_id: String(r.category_id),
      category_name: String(r.category_name ?? ""),
      category_slug: String(r.category_slug ?? ""),
      sku: String(r.sku),
      name: String(r.name),
      slug: String(r.slug),
      short_description: String(r.short_description ?? ""),
      description: String(r.description ?? ""),
      price: Number(r.price),
      compare_at_price:
        r.compare_at_price === null || r.compare_at_price === undefined
          ? null
          : Number(r.compare_at_price),
      stock_qty: Number(r.stock_qty),
      low_stock_threshold: Number(r.low_stock_threshold),
      is_made_to_order: Number(r.is_made_to_order),
      lead_time_days: Number(r.lead_time_days),
      is_active: Number(r.is_active),
      is_featured: Number(r.is_featured),
      is_bestseller: Number(r.is_bestseller),
      is_new_arrival: Number(r.is_new_arrival),
      materials: String(r.materials ?? ""),
      care_instructions: String(r.care_instructions ?? ""),
      customization_options: safeJsonParse<string[]>(
        String(r.customization_options_json ?? "[]"),
        []
      ),
      popularity_score: Number(r.popularity_score ?? 0),
      commission_type: (r.commission_type as "percent" | "fixed" | null) ?? null,
      commission_value:
        r.commission_value === null || r.commission_value === undefined
          ? null
          : Number(r.commission_value),
      images: imgMap.get(id) ?? [],
      variants: varMap.get(id) ?? [],
      avg_rating: stat ? Number(stat.avg_rating.toFixed(1)) : null,
      review_count: stat ? Number(stat.cnt) : 0,
      created_at: String(r.created_at),
    };
  });
}

export function listCategories(includeInactive = false): CategoryRecord[] {
  const db = getDb();
  const where = includeInactive ? "" : "WHERE c.is_active = 1";
  return db
    .prepare(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
       ${where}
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    )
    .all() as CategoryRecord[];
}

export interface ProductFilterOptions {
  search?: string;
  category?: string; // slug or id
  minPrice?: number;
  maxPrice?: number;
  availability?: "all" | "in_stock" | "made_to_order";
  featured?: boolean;
  bestseller?: boolean;
  newArrival?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "popular";
  limit?: number;
  offset?: number;
  includeInactive?: boolean;
}

export function queryProducts(opts: ProductFilterOptions = {}): {
  products: ProductRecord[];
  total: number;
} {
  const db = getDb();
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (!opts.includeInactive) clauses.push("p.is_active = 1");

  if (opts.search?.trim()) {
    const q = `%${opts.search.trim().toLowerCase()}%`;
    clauses.push(
      "(LOWER(p.name) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(p.sku) LIKE ?)"
    );
    params.push(q, q, q, q, q);
  }
  if (opts.category?.trim() && opts.category !== "all") {
    clauses.push("(c.slug = ? OR c.id = ?)");
    params.push(opts.category.trim(), opts.category.trim());
  }
  if (typeof opts.minPrice === "number" && Number.isFinite(opts.minPrice)) {
    clauses.push("p.price >= ?");
    params.push(opts.minPrice);
  }
  if (typeof opts.maxPrice === "number" && Number.isFinite(opts.maxPrice)) {
    clauses.push("p.price <= ?");
    params.push(opts.maxPrice);
  }
  if (opts.availability === "in_stock") {
    clauses.push("p.stock_qty > 0 AND p.is_made_to_order = 0");
  } else if (opts.availability === "made_to_order") {
    clauses.push("p.is_made_to_order = 1");
  }
  if (opts.featured) clauses.push("p.is_featured = 1");
  if (opts.bestseller) clauses.push("p.is_bestseller = 1");
  if (opts.newArrival) clauses.push("p.is_new_arrival = 1");

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

  let orderSql = "ORDER BY p.popularity_score DESC, p.created_at DESC";
  if (opts.sort === "newest") orderSql = "ORDER BY p.created_at DESC, p.is_new_arrival DESC";
  else if (opts.sort === "price_asc") orderSql = "ORDER BY p.price ASC";
  else if (opts.sort === "price_desc") orderSql = "ORDER BY p.price DESC";
  else if (opts.sort === "popular")
    orderSql = "ORDER BY p.is_bestseller DESC, p.popularity_score DESC, p.created_at DESC";

  const countRow = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`
    )
    .get(...params) as { cnt: number };

  const limit = Math.min(100, Math.max(1, opts.limit ?? 24));
  const offset = Math.max(0, opts.offset ?? 0);

  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ${orderSql}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Array<Record<string, unknown>>;

  return { products: hydrateProducts(rows), total: countRow.cnt };
}

export function getProductBySlug(slug: string): ProductRecord | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? AND p.is_active = 1`
    )
    .get(slug) as Record<string, unknown> | undefined;
  if (!row) return null;
  return hydrateProducts([row])[0] ?? null;
}

export function getProductById(id: string): ProductRecord | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  return hydrateProducts([row])[0] ?? null;
}

export function getApprovedReviews(productId?: string, limit = 12) {
  const db = getDb();
  if (productId) {
    return db
      .prepare(
        `SELECT id, product_id, author_name, rating, title, comment, is_verified_purchase, created_at
         FROM reviews
         WHERE product_id = ? AND is_approved = 1
         ORDER BY created_at DESC LIMIT ?`
      )
      .all(productId, limit) as Array<{
      id: string;
      product_id: string;
      author_name: string;
      rating: number;
      title: string;
      comment: string;
      is_verified_purchase: number;
      created_at: string;
    }>;
  }
  return db
    .prepare(
      `SELECT r.id, r.product_id, p.name AS product_name, p.slug AS product_slug,
              r.author_name, r.rating, r.title, r.comment, r.is_verified_purchase, r.created_at
       FROM reviews r
       JOIN products p ON p.id = r.product_id
       WHERE r.is_approved = 1
       ORDER BY r.created_at DESC LIMIT ?`
    )
    .all(limit) as Array<{
    id: string;
    product_id: string;
    product_name: string;
    product_slug: string;
    author_name: string;
    rating: number;
    title: string;
    comment: string;
    is_verified_purchase: number;
    created_at: string;
  }>;
}
