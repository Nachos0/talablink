import { randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getCurrentRep, getCurrentSeller, isCurrentAdmin } from "@/lib/auth";
import { getR2 } from "@/lib/r2";
import { rateLimited } from "@/lib/rate-limit";

const types: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export async function POST(request: Request) {
  const rep = await getCurrentRep();
  if (!(await getCurrentSeller()) && !rep?.isActive && !(await isCurrentAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (await rateLimited("upload", 30, 60 * 1000)) {
    return Response.json({ error: "Too many uploads" }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const { type, size } = body || {};
  if (!types[type] || !Number.isInteger(size) || size < 1 || size > 5 * 1024 * 1024) {
    return Response.json({ error: "Use JPG, PNG, WebP, or AVIF up to 5 MB" }, { status: 400 });
  }
  const bucket = process.env.R2_BUCKET_NAME;
  if (!bucket) return Response.json({ error: "R2 is not configured" }, { status: 503 });
  const key = `catalog/${new Date().getUTCFullYear()}/${randomUUID()}.${types[type]}`;
  const uploadUrl = await getSignedUrl(getR2(), new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: type,
    ContentLength: size,
    CacheControl: "public, max-age=31536000, immutable",
  }), { expiresIn: 60 });
  return Response.json({
    uploadUrl,
    publicUrl: `/api/media/${key}`,
  });
}
