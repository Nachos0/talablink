import { headers } from "next/headers";

type Hit = { count: number; resetAt: number };
// ponytail: process-local limiting is sufficient while Compose runs one app replica.
const hits = new Map<string, Hit>();

export function isRateLimited(key: string, limit: number, windowMs: number, now = Date.now()) {
  const hit = hits.get(key);
  if (!hit || hit.resetAt <= now) {
    if (!hit && hits.size >= 10_000) hits.delete(hits.keys().next().value!);
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  hit.count++;
  return hit.count > limit;
}

export async function rateLimited(scope: string, limit: number, windowMs: number) {
  const forwarded = (await headers()).get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  return isRateLimited(`${scope}:${ip}`, limit, windowMs);
}
