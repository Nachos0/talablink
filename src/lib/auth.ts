import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { REP_TERMS_VERSION } from "@/lib/rep-terms";

const SELLER_COOKIE = "talablink_seller";
const ADMIN_COOKIE = "talablink_admin";
const REP_COOKIE = "talablink_rep";
const maxAge = 60 * 60 * 24 * 30;
const adminMaxAge = 60 * 60 * 8;

export const developmentSellerLogin = (env = process.env) => {
  if (env.NODE_ENV === "production") return null;
  try {
    const host = new URL(env.NEXT_PUBLIC_APP_URL || "").hostname;
    if (!["localhost", "127.0.0.1"].includes(host)) return null;
  } catch {
    return null;
  }
  const { DEV_SELLER_SLUG: slug, DEV_SELLER_PHONE: phone, DEV_SELLER_PASSWORD: password } = env;
  return slug && phone && password ? { slug, phone, password } : null;
};

const secret = () => {
  const value = process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production" && (!value || value.length < 32)) {
    throw new Error("SESSION_SECRET must be at least 32 characters in production");
  }
  return value || "development-only-secret";
};
const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");
const token = (value: string) => `${Buffer.from(value).toString("base64url")}.${sign(value)}`;

export const secureEqual = (left: string, right: string) =>
  timingSafeEqual(
    createHash("sha256").update(left).digest(),
    createHash("sha256").update(right).digest(),
  );

function verify(value?: string) {
  if (!value) return null;
  const [encoded, signature] = value.split(".");
  if (!encoded || !signature) return null;
  const payload = Buffer.from(encoded, "base64url").toString();
  const expected = sign(payload);
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  const expires = Number(payload.split(":").at(-1));
  return expires > Date.now() ? payload : null;
}

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
};

export async function createSellerSession(sellerId: string) {
  const expires = Date.now() + maxAge * 1000;
  (await cookies()).set(SELLER_COOKIE, token(`seller:${sellerId}:${expires}`), cookieOptions);
}

export async function createAdminSession() {
  const expires = Date.now() + adminMaxAge * 1000;
  (await cookies()).set(ADMIN_COOKIE, token(`admin:${expires}`), {
    ...cookieOptions,
    maxAge: adminMaxAge,
  });
}

export async function createRepSession(repId: string) {
  const expires = Date.now() + maxAge * 1000;
  (await cookies()).set(REP_COOKIE, token(`rep:${repId}:${expires}`), cookieOptions);
}

export async function clearSellerSession() {
  (await cookies()).delete(SELLER_COOKIE);
}

export async function clearAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function clearRepSession() {
  (await cookies()).delete(REP_COOKIE);
}

export async function getCurrentSeller() {
  const payload = verify((await cookies()).get(SELLER_COOKIE)?.value);
  const [, sellerId] = payload?.split(":") || [];
  return sellerId ? db.seller.findUnique({ where: { id: sellerId } }) : null;
}

export async function requireSeller() {
  const seller = await getCurrentSeller();
  if (!seller) redirect("/seller/login");
  return seller;
}

export async function requireAdmin() {
  if (!(await isCurrentAdmin())) redirect("/admin/login");
}

export async function isCurrentAdmin() {
  return verify((await cookies()).get(ADMIN_COOKIE)?.value)?.startsWith("admin:") || false;
}

export async function getCurrentRep() {
  const payload = verify((await cookies()).get(REP_COOKIE)?.value);
  const [, repId] = payload?.split(":") || [];
  return repId ? db.rep.findUnique({ where: { id: repId } }) : null;
}

export async function requireRep(termsRequired = true) {
  const rep = await getCurrentRep();
  if (!rep?.isActive) redirect("/rep/login");
  if (termsRequired && rep.termsVersion !== REP_TERMS_VERSION) redirect("/rep/terms");
  return rep;
}
