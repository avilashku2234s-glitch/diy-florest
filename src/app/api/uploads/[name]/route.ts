import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import { resolveSafeUploadPath } from "@/lib/server/uploads";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ name: string }> }
) {
  const { name } = await context.params;
  const safePath = resolveSafeUploadPath(name);
  if (!safePath) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ext = name.split(".").pop()?.toLowerCase();
  const mime =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  const bytes = fs.readFileSync(safePath);

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}
