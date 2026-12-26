import "server-only";
import fs from "fs";
import path from "path";
import { detectSafeImageExtension, generateId, publicError } from "./security";

const UPLOAD_DIR = path.resolve(process.cwd(), "storage", "uploads");
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function ensureUploadDir(): string {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  return UPLOAD_DIR;
}

export async function saveSafeUploadedImage(file: File): Promise<{
  filename: string;
  url: string;
}> {
  if (file.size === 0) throw publicError("Uploaded file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) {
    throw publicError("Image must be 5 MB or smaller.");
  }

  const arrayBuf = await file.arrayBuffer();
  const buf = Buffer.from(arrayBuf);
  const ext = detectSafeImageExtension(buf);
  if (!ext) {
    throw publicError("Only valid JPG, PNG, or WebP images are allowed.");
  }

  ensureUploadDir();
  const filename = `${generateId("up")}.${ext}`;
  const fullPath = path.join(UPLOAD_DIR, filename);
  fs.writeFileSync(fullPath, buf);

  return {
    filename,
    url: `/api/uploads/${filename}`,
  };
}

export function resolveSafeUploadPath(filename: string): string | null {
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) return null;
  const full = path.resolve(UPLOAD_DIR, filename);
  if (!full.startsWith(UPLOAD_DIR + path.sep)) return null;
  if (!fs.existsSync(full)) return null;
  return full;
}
