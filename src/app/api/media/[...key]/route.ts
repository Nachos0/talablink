import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getR2 } from "@/lib/r2";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const { key: parts } = await params;
  const key = parts.join("/");
  if (
    !/^catalog\/\d{4}\/[0-9a-f-]{36}\.(?:jpg|png|webp|avif)$/.test(key) ||
    !process.env.R2_BUCKET_NAME
  ) return new Response("Not found", { status: 404 });

  try {
    const object = await getR2().send(new GetObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
    }));
    return new Response(object.Body?.transformToWebStream(), {
      headers: {
        "Content-Type": object.ContentType || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": object.CacheControl || "public, max-age=31536000, immutable",
        ...(object.ETag && { ETag: object.ETag }),
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
