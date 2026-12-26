import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/server/auth";
import {
  checkRateLimit,
  generateId,
  getClientIp,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/server/security";

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(""),
  comment: z.string().trim().min(10, "Please share at least 10 characters.").max(1000),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to submit a product review." },
      { status: 401 }
    );
  }
  const rl = checkRateLimit(`review:${user.id}:${getClientIp(req)}`, 5, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many reviews submitted recently." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid review." },
      { status: 400 }
    );
  }

  const db = getDb();
  const verifiedPurchase = Boolean(
    db
      .prepare(
        `SELECT 1 FROM orders o
         JOIN order_items oi ON oi.order_id = o.id
         WHERE o.user_id = ? AND oi.product_id = ? AND o.order_status IN ('delivered', 'shipped', 'confirmed')
         LIMIT 1`
      )
      .get(user.id, parsed.data.productId)
  );

  // Genuine reviews enter pending moderation (is_approved = 0) before appearing publicly
  db.prepare(
    `INSERT INTO reviews (id, product_id, user_id, author_name, rating, title, comment, is_verified_purchase, is_approved)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
  ).run(
    generateId("rev"),
    parsed.data.productId,
    user.id,
    sanitizeText(user.name, 80),
    parsed.data.rating,
    sanitizeText(parsed.data.title, 120),
    sanitizeText(parsed.data.comment, 1000),
    verifiedPurchase ? 1 : 0
  );

  return NextResponse.json(
    {
      message: "Thank you for your genuine feedback! It will appear after admin review.",
      verifiedPurchase,
    },
    { status: 201 }
  );
}
