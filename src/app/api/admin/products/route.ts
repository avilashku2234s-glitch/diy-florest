import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, logAudit } from "@/lib/db";
import { requireAdmin } from "@/lib/server/auth";
import { queryProducts } from "@/lib/server/catalog";
import { saveSafeUploadedImage } from "@/lib/server/uploads";
import {
  generateId,
  getClientIp,
  safeErrorMessage,
  verifySameOrigin,
} from "@/lib/server/security";
import { slugify } from "@/lib/utils";

const productSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().min(1),
  sku: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().optional(),
  shortDescription: z.string().trim().max(260).optional().default(""),
  description: z.string().trim().min(10).max(4000),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().nullable().optional(),
  stockQty: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(3),
  isMadeToOrder: z.boolean().default(false),
  leadTimeDays: z.number().int().min(0).max(60).default(3),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  materials: z.string().max(400).optional().default(""),
  careInstructions: z.string().max(400).optional().default(""),
  imageUrl: z.string().trim().optional(),
  commissionType: z.enum(["percent", "fixed"]).nullable().optional(),
  commissionValue: z.number().min(0).nullable().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const { products } = queryProducts({ includeInactive: true, limit: 100 });
    return NextResponse.json({ products });
  } catch (err) {
    const msg = safeErrorMessage(err);
    return NextResponse.json({ error: msg }, { status: msg.includes("Admin") ? 403 : 401 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      const file = fd.get("image");
      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
      }
      const saved = await saveSafeUploadedImage(file);
      return NextResponse.json(saved, { status: 201 });
    }

    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const id = generateId("prod");
    const slug = slugify(d.slug || d.name) || id;

    db.transaction(() => {
      db.prepare(
        `INSERT INTO products (
          id, category_id, sku, name, slug, short_description, description,
          price, compare_at_price, stock_qty, low_stock_threshold,
          is_made_to_order, lead_time_days, is_active, is_featured,
          is_bestseller, is_new_arrival, materials, care_instructions,
          commission_type, commission_value
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        d.categoryId,
        d.sku.toUpperCase(),
        d.name,
        slug,
        d.shortDescription,
        d.description,
        d.price,
        d.compareAtPrice ?? null,
        d.stockQty,
        d.lowStockThreshold,
        d.isMadeToOrder ? 1 : 0,
        d.leadTimeDays,
        d.isActive ? 1 : 0,
        d.isFeatured ? 1 : 0,
        d.isBestseller ? 1 : 0,
        d.isNewArrival ? 1 : 0,
        d.materials,
        d.careInstructions,
        d.commissionType ?? null,
        d.commissionValue ?? null
      );

      if (d.imageUrl) {
        db.prepare(
          "INSERT INTO product_images (id, product_id, url, alt_text, sort_order) VALUES (?, ?, ?, ?, 0)"
        ).run(generateId("img"), id, d.imageUrl, d.name);
      }
    })();

    logAudit({
      actorUserId: admin.id,
      actorRole: admin.role,
      action: "product_created",
      entityType: "product",
      entityId: id,
      ipAddress: getClientIp(req),
      details: { name: d.name, price: d.price, sku: d.sku },
    });

    return NextResponse.json({ id, slug }, { status: 201 });
  } catch (err) {
    const msg = safeErrorMessage(err, "Unable to create product.");
    return NextResponse.json(
      { error: msg },
      { status: msg.includes("Admin") ? 403 : msg.includes("Auth") ? 401 : 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json({ error: "Valid product ID and fields required." }, { status: 400 });
    }
    const d = parsed.data;
    const db = getDb();

    db.prepare(
      `UPDATE products SET
        category_id = ?, sku = ?, name = ?, short_description = ?, description = ?,
        price = ?, compare_at_price = ?, stock_qty = ?, low_stock_threshold = ?,
        is_made_to_order = ?, lead_time_days = ?, is_active = ?, is_featured = ?,
        is_bestseller = ?, is_new_arrival = ?, materials = ?, care_instructions = ?,
        commission_type = ?, commission_value = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      d.categoryId,
      d.sku.toUpperCase(),
      d.name,
      d.shortDescription,
      d.description,
      d.price,
      d.compareAtPrice ?? null,
      d.stockQty,
      d.lowStockThreshold,
      d.isMadeToOrder ? 1 : 0,
      d.leadTimeDays,
      d.isActive ? 1 : 0,
      d.isFeatured ? 1 : 0,
      d.isBestseller ? 1 : 0,
      d.isNewArrival ? 1 : 0,
      d.materials,
      d.careInstructions,
      d.commissionType ?? null,
      d.commissionValue ?? null,
      d.id
    );

    if (d.imageUrl) {
      const existingImg = db
        .prepare("SELECT id FROM product_images WHERE product_id = ? ORDER BY sort_order ASC LIMIT 1")
        .get(d.id) as { id: string } | undefined;
      if (existingImg) {
        db.prepare("UPDATE product_images SET url = ?, alt_text = ? WHERE id = ?").run(
          d.imageUrl,
          d.name,
          existingImg.id
        );
      } else {
        db.prepare(
          "INSERT INTO product_images (id, product_id, url, alt_text, sort_order) VALUES (?, ?, ?, ?, 0)"
        ).run(generateId("img"), d.id, d.imageUrl, d.name);
      }
    }

    logAudit({
      actorUserId: admin.id,
      actorRole: admin.role,
      action: "product_updated",
      entityType: "product",
      entityId: d.id,
      ipAddress: getClientIp(req),
      details: { name: d.name, price: d.price },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = safeErrorMessage(err, "Unable to update product.");
    return NextResponse.json({ error: msg }, { status: msg.includes("Admin") ? 403 : 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const id = req.nextUrl.searchParams.get("id") || "";
    if (!id) return NextResponse.json({ error: "Missing product id." }, { status: 400 });
    const db = getDb();
    db.prepare("DELETE FROM products WHERE id = ?").run(id);
    logAudit({
      actorUserId: admin.id,
      actorRole: admin.role,
      action: "product_deleted",
      entityType: "product",
      entityId: id,
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = safeErrorMessage(err);
    return NextResponse.json({ error: msg }, { status: msg.includes("Admin") ? 403 : 400 });
  }
}
