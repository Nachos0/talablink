"use server";

import { compare } from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  clearAdminSession,
  clearRepSession,
  clearSellerSession,
  createAdminSession,
  createRepSession,
  createSellerSession,
  developmentSellerLogin,
  secureEqual,
} from "@/lib/auth";
import { adminLoginSchema, firstError, normalizePhone, repLoginSchema, sellerLoginSchema } from "@/lib/validation";
import { REP_TERMS_VERSION } from "@/lib/rep-terms";
import { rateLimited } from "@/lib/rate-limit";

export type AuthState = { error?: string };

const tooManyAttempts = () => rateLimited("login", 10, 15 * 60 * 1000);
const rateLimitError = { error: "محاولات كثيرة. حاول مرة أخرى بعد 15 دقيقة." };

export async function sellerLogin(_: AuthState, formData: FormData): Promise<AuthState> {
  if (await tooManyAttempts()) return rateLimitError;
  const parsed = sellerLoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const dev = developmentSellerLogin();
  const devMatch = Boolean(
    dev &&
    secureEqual(parsed.data.phone, normalizePhone(dev.phone)) &&
    secureEqual(parsed.data.password, dev.password),
  );
  const seller = await db.seller.findUnique({
    where: devMatch ? { slug: dev!.slug } : { phone: parsed.data.phone },
  });
  if (!seller || (!devMatch && !(await compare(parsed.data.password, seller.passwordHash)))) {
    return { error: "رقم الموبايل أو كلمة المرور غير صحيحة" };
  }

  await createSellerSession(seller.id);
  redirect("/seller");
}

export async function adminLogin(_: AuthState, formData: FormData): Promise<AuthState> {
  if (await tooManyAttempts()) return rateLimitError;
  const parsed = adminLoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const username = process.env.ADMIN_USERNAME || "";
  const password = process.env.ADMIN_PASSWORD || "";
  if (
    !username ||
    !password ||
    !secureEqual(parsed.data.username, username) ||
    !secureEqual(parsed.data.password, password)
  ) {
    await db.auditLog.create({
      data: {
        actorType: "admin",
        action: "admin_login_failed",
        targetType: "admin",
      },
    });
    return { error: "اسم المستخدم أو كلمة المرور غير صحيحة" };
  }

  await db.auditLog.create({
    data: {
      actorType: "admin",
      action: "admin_login_succeeded",
      targetType: "admin",
    },
  });
  await createAdminSession();
  redirect("/admin");
}

export async function repLogin(_: AuthState, formData: FormData): Promise<AuthState> {
  if (await tooManyAttempts()) return rateLimitError;
  const parsed = repLoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const rep = await db.rep.findUnique({ where: { phone: parsed.data.phone } });
  if (!rep?.isActive || !(await compare(parsed.data.password, rep.passwordHash))) {
    return { error: "رقم الموبايل أو كلمة المرور غير صحيحة" };
  }
  await createRepSession(rep.id);
  redirect(rep.termsVersion === REP_TERMS_VERSION ? "/rep" : "/rep/terms");
}

export async function sellerLogout() {
  await clearSellerSession();
  redirect("/seller/login");
}

export async function adminLogout() {
  await clearAdminSession();
  redirect("/admin/login");
}

export async function repLogout() {
  await clearRepSession();
  redirect("/rep/login");
}
