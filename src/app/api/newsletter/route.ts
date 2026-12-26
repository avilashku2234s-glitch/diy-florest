import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  checkRateLimit,
  generateId,
  getClientIp,
  verifySameOrigin,
} from "@/lib/server/security";

const schema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const rl = checkRateLimit(`news:${getClientIp(req)}`, 10, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many attempts. Please try later." }, { status: 429 });
  }
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid email." }, { status: 400 });
  }

  const db = getDb();
  db.prepare("INSERT OR IGNORE INTO newsletter_subscribers (id, email) VALUES (?, ?)").run(
    generateId("sub"),
    parsed.data.email.toLowerCase()
  );

  return NextResponse.json({
    message: "You are on the list! We'll share seasonal blooms and studio launches.",
  });
}
