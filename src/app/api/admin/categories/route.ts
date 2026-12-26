import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, logAudit } from "@/lib/db";
import { requireAdmin } from "@/lib/server/auth";
import { listCategories } from "@/lib/server/catalog";
import {
  generateId,
  getClientIp,
  safeErrorMessage,
  verifySameOrigin,
} from "@/lib/server/security";
import { slugify } from "@/lib/utils";

const catSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).optional().default(""),
  imageUrl: z.string().trim().optional().default(""),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  commissionRate: z.number().min(0).max(80).nullable().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ categories: listCategories(true) });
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
    const parsed = catSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category details." }, { status: 400 });
    }
    const db = getDb();
    const id = generateId("cat");
    const slug = slugify(parsed.data.name) || id;
    db.prepare(
      `INSERT INTO categories (id, name, slug, description, image_url, sort_order, is_active, commission_rate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      parsed.data.name,
      slug,
      parsed.data.description,
      parsed.data.imageUrl,
      parsed.data.sortOrder,
      parsed.data.isActive ? 1 : 0,
      parsed.data.commissionRate ?? null
    );
    logAudit({
      actorUserId: admin.id,
      actorRole: admin.role,
      action: "category_created",
      entityType: "category",
      entityId: id,
      ipAddress: getClientIp(req),
      details: { name: parsed.data.name },
    });
    return NextResponse.json({ id, slug }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const parsed = catSchema.safeParse(await req.json());
    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json({ error: "Valid category ID required." }, { status: 400 });
    }
    const db = getDb();
    db.prepare(
      `UPDATE categories SET name = ?, description = ?, image_url = ?, sort_order = ?, is_active = ?, commission_rate = ?
       WHERE id = ?`
    ).run(
      parsed.data.name,
      parsed.data.description,
      parsed.data.imageUrl,
      parsed.data.sortOrder,
      parsed.data.isActive ? 1 : 0,
      parsed.data.commissionRate ?? null,
      parsed.data.id
    );
    logAudit({
      actorUserId: admin.id,
      actorRole: admin.role,
      action: "category_updated",
      entityType: "category",
      entityId: parsed.data.id,
      ipAddress: getClientIp(req),
      details: { name: parsed.data.name, commissionRate: parsed.data.commissionRate },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 400 });
  }
}
