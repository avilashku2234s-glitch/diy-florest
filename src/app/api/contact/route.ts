import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  checkRateLimit,
  generateId,
  getClientIp,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/server/security";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(20).optional().default(""),
  subject: z.string().trim().min(2).max(140),
  message: z.string().trim().min(10).max(2000),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const rl = checkRateLimit(`contact:${getClientIp(req)}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please complete all required fields." },
      { status: 400 }
    );
  }
  const db = getDb();
  db.prepare(
    `INSERT INTO contact_messages (id, name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    generateId("msg"),
    sanitizeText(parsed.data.name, 100),
    parsed.data.email.toLowerCase(),
    sanitizeText(parsed.data.phone, 20),
    sanitizeText(parsed.data.subject, 140),
    sanitizeText(parsed.data.message, 2000)
  );
  return NextResponse.json(
    { message: "Thank you for writing to DIY Florest. Our team will respond shortly." },
    { status: 201 }
  );
}
