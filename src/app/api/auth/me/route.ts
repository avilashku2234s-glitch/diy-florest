import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  clearSessionCookie,
  destroyCurrentSession,
  getCurrentUser,
} from "@/lib/server/auth";
import { getDb } from "@/lib/db";
import { sanitizeText, verifySameOrigin } from "@/lib/server/security";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(20).optional().default(""),
});

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check your profile details." }, { status: 400 });
  }

  const db = getDb();
  const cleanName = sanitizeText(parsed.data.name, 100);
  const cleanPhone = sanitizeText(parsed.data.phone, 20);
  db.prepare(
    "UPDATE users SET name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(cleanName, cleanPhone, user.id);

  return NextResponse.json({
    user: { ...user, name: cleanName, phone: cleanPhone },
  });
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  await destroyCurrentSession();
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
