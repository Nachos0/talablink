import { randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getCurrentRep, getCurrentSeller, isCurrentAdmin } from "@/lib/auth";
import { getR2 } from "@/lib/r2";
import { rateLimited } from "@/lib/rate-limit";

const types: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export function validUpload(file: FormDataEntryValue | null): file is File {
  return file instanceof File && !!types[file.type] && file.size > 0 && file.size <= 5 * 1024 * 1024;
}

export async function POST(request: Request) {
  const rep = await getCurrentRep();
  if (!(await getCurrentSeller()) && !rep?.isActive && !(await isCurrentAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (await rateLimited("upload", 30, 60 * 1000)) {
    return Response.json({ error: "Too many uploads" }, { status: 429 });
  }
  const file = (await request.formData().catch(() => null))?.get("file") ?? null;
  if (!validUpload(file)) {
    return Response.json({ error: "Use JPG, PNG, WebP, or AVIF up to 5 MB" }, { status: 400 });
  }
  const bucket = process.env.R2_BUCKET_NAME;
  if (!bucket) return Response.json({ error: "R2 is not configured" }, { status: 503 });
  const key = `catalog/${new Date().getUTCFullYear()}/${randomUUID()}.${types[file.type]}`;
  try {
    await getR2().send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: new Uint8Array(await file.arrayBuffer()),
      ContentType: file.type,
      ContentLength: file.size,
      CacheControl: "public, max-age=31536000, immutable",
    }));
    return Response.json({ publicUrl: `/api/media/${key}` });
  } catch (error) {
    console.error("[uploads] R2 upload failed", error);
    return Response.json({ error: "Upload failed" }, { status: 502 });
  }
}
