import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/server/auth";
import { generateId, verifySameOrigin } from "@/lib/server/security";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ items: [], productIds: [] });

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.id, p.slug, p.name, p.price, p.compare_at_price, p.is_made_to_order,
              p.lead_time_days, p.stock_qty, c.name AS category_name,
              (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image
       FROM wishlists w
       JOIN products p ON p.id = w.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE w.user_id = ? AND p.is_active = 1
       ORDER BY w.created_at DESC`
    )
    .all(user.id) as Array<{ id: string }>;

  return NextResponse.json({
    items: rows,
    productIds: rows.map((r) => r.id),
  });
}

const toggleSchema = z.object({
  productId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to save items to your wishlist.", requiresAuth: true },
      { status: 401 }
    );
  }
  const body = await req.json();
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid product." }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?")
    .get(user.id, parsed.data.productId) as { id: string } | undefined;

  let wishlisted = false;
  if (existing) {
    db.prepare("DELETE FROM wishlists WHERE id = ?").run(existing.id);
    wishlisted = false;
  } else {
    db.prepare("INSERT INTO wishlists (id, user_id, product_id) VALUES (?, ?, ?)").run(
      generateId("wsh"),
      user.id,
      parsed.data.productId
    );
    wishlisted = true;
  }

  const ids = db
    .prepare("SELECT product_id FROM wishlists WHERE user_id = ?")
    .all(user.id) as Array<{ product_id: string }>;

  return NextResponse.json({
    wishlisted,
    productIds: ids.map((i) => i.product_id),
  });
}
