"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRep } from "@/lib/auth";
import { REP_TERMS_VERSION } from "@/lib/rep-terms";
import { redirect } from "next/navigation";
import {
  firstError,
  productSchema,
  receiptSchema,
  sellerSchema,
} from "@/lib/validation";

type Result = { ok?: true; error?: string };

export async function acceptRepTerms(formData: FormData) {
  const rep = await requireRep(false);
  if (
    formData.get("accepted") !== "on" ||
    formData.get("version") !== REP_TERMS_VERSION
  ) redirect("/rep/terms");
  await db.$transaction([
    db.rep.update({
      where: { id: rep.id },
      data: { termsAcceptedAt: new Date(), termsVersion: REP_TERMS_VERSION },
    }),
    db.auditLog.create({
      data: {
        actorType: "rep",
        actorId: rep.id,
        action: "rep_terms_accepted",
        targetType: "rep",
        targetId: rep.id,
        metadata: { version: REP_TERMS_VERSION },
      },
    }),
  ]);
  redirect("/rep");
}

const refresh = (slug?: string) => {
  revalidatePath("/rep");
  revalidatePath("/admin");
  if (slug) revalidatePath(`/s/${slug}`);
};

export async function saveRepSeller(input: unknown): Promise<Result> {
  const rep = await requireRep();
  const parsed = sellerSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const {
    id,
    password,
    name,
    slug,
    description,
    whatsappPhone,
    logoUrl,
    primaryColor,
    phone,
    city,
    niche,
    instagramUrl,
    clientNotes,
  } = parsed.data;
  if (!id && !password) return { error: "كلمة المرور مطلوبة للبائع الجديد" };
  const data = {
    name,
    slug,
    description,
    whatsappPhone,
    logoUrl,
    primaryColor,
    phone,
    city,
    niche,
    instagramUrl,
    clientNotes,
    selectedPlan: "six_months" as const,
    pricePaid: 35000,
  };
  try {
    if (id) {
      const current = await db.seller.findFirst({
        where: { id, repId: rep.id },
      });
      if (!current) return { error: "البائع غير موجود" };
      if (current.paymentStatus === "verified")
        return { error: "بعد توثيق الدفع، التعديل يكون من الإدارة فقط" };
      await db.seller.update({
        where: { id },
        data: {
          ...data,
          ...(password ? { passwordHash: await hash(password, 10) } : {}),
        },
      });
    } else {
      const seller = await db.seller.create({
        data: {
          ...data,
          repId: rep.id,
          passwordHash: await hash(password!, 10),
          status: "trial",
          subscriptionStatus: "trial",
          setupStatus: "pending",
          paymentStatus: "unpaid",
          isActive: false,
          commissionAmount: 10000,
        },
      });
      await db.auditLog.create({
        data: {
          actorType: "rep",
          actorId: rep.id,
          action: "seller_created",
          targetType: "seller",
          targetId: seller.id,
        },
      });
    }
  } catch {
    return { error: "الرابط أو رقم الدخول مستخدم مسبقاً" };
  }
  refresh(slug);
  return { ok: true };
}

export async function uploadSellerReceipt(input: unknown): Promise<Result> {
  const rep = await requireRep();
  const parsed = receiptSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const seller = await db.seller.findFirst({
    where: { id: parsed.data.sellerId, repId: rep.id },
  });
  if (!seller) return { error: "البائع غير موجود" };
  if (seller.paymentStatus === "verified")
    return { error: "تم توثيق الدفع مسبقاً" };
  await db.$transaction([
    db.seller.update({
      where: { id: seller.id },
      data: {
        receiptImageUrl: parsed.data.receiptImageUrl,
        receiptUploadedAt: new Date(),
        paymentStatus: "receipt_uploaded",
        paymentRejectedAt: null,
        paymentRejectionReason: null,
      },
    }),
    db.auditLog.create({
      data: {
        actorType: "rep",
        actorId: rep.id,
        action: "receipt_uploaded",
        targetType: "seller",
        targetId: seller.id,
      },
    }),
  ]);
  refresh(seller.slug);
  return { ok: true };
}

export async function saveRepProduct(
  sellerId: string,
  input: unknown,
): Promise<Result> {
  const rep = await requireRep();
  const seller = await db.seller.findFirst({
    where: { id: sellerId, repId: rep.id },
  });
  if (!seller) return { error: "البائع غير موجود" };
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { id, categoryId, ...data } = parsed.data;
  if (
    categoryId &&
    !(await db.category.findFirst({ where: { id: categoryId, sellerId } }))
  )
    return { error: "القسم غير صحيح" };
  if (id) {
    const updated = await db.product.updateMany({
      where: { id, sellerId },
      data: { ...data, categoryId },
    });
    if (!updated.count) return { error: "المنتج غير موجود" };
  } else {
    await db.product.create({ data: { ...data, categoryId, sellerId } });
  }
  refresh(seller.slug);
  return { ok: true };
}

export async function deleteRepProduct(
  sellerId: string,
  productId: string,
): Promise<Result> {
  const rep = await requireRep();
  const seller = await db.seller.findFirst({
    where: { id: sellerId, repId: rep.id },
  });
  if (!seller) return { error: "البائع غير موجود" };
  await db.product.deleteMany({ where: { id: productId, sellerId } });
  refresh(seller.slug);
  return { ok: true };
}

export async function toggleRepSeller(): Promise<Result> {
  await requireRep();
  return { error: "تفعيل المتجر من صلاحية الإدارة فقط" };
}
