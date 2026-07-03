"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import {
  categorySchema,
  firstError,
  productSchema,
  storeSchema,
} from "@/lib/validation";

export type ActionResult = { ok?: true; error?: string };

const refresh = (slug: string) => {
  revalidatePath("/seller");
  revalidatePath(`/s/${slug}`);
};

export async function saveProduct(input: unknown): Promise<ActionResult> {
  const seller = await requireSeller();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { id, categoryId, imageUrls, ...data } = parsed.data;
  const productData = { ...data, imageUrl: imageUrls[0] || null, imageUrls };

  if (categoryId && !(await db.category.findFirst({ where: { id: categoryId, sellerId: seller.id } }))) {
    return { error: "القسم غير صحيح" };
  }

  if (id) {
    const updated = await db.product.updateMany({ where: { id, sellerId: seller.id }, data: { ...productData, categoryId } });
    if (!updated.count) return { error: "المنتج غير موجود" };
  } else {
    await db.product.create({ data: { ...productData, categoryId, sellerId: seller.id } });
  }
  refresh(seller.slug);
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const seller = await requireSeller();
  await db.product.deleteMany({ where: { id, sellerId: seller.id } });
  refresh(seller.slug);
  return { ok: true };
}

export async function toggleProduct(id: string, isAvailable: boolean): Promise<ActionResult> {
  const seller = await requireSeller();
  const updated = await db.product.updateMany({ where: { id, sellerId: seller.id }, data: { isAvailable } });
  if (!updated.count) return { error: "المنتج غير موجود" };
  refresh(seller.slug);
  return { ok: true };
}

export async function saveCategory(input: unknown): Promise<ActionResult> {
  const seller = await requireSeller();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { id, ...data } = parsed.data;
  try {
    if (id) {
      const updated = await db.category.updateMany({ where: { id, sellerId: seller.id }, data });
      if (!updated.count) return { error: "القسم غير موجود" };
    } else {
      await db.category.create({ data: { ...data, sellerId: seller.id } });
    }
  } catch {
    return { error: "يوجد قسم بهذا الاسم مسبقاً" };
  }
  refresh(seller.slug);
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const seller = await requireSeller();
  await db.category.deleteMany({ where: { id, sellerId: seller.id } });
  refresh(seller.slug);
  return { ok: true };
}

export async function updateStore(input: unknown): Promise<ActionResult> {
  const seller = await requireSeller();
  const parsed = storeSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  await db.seller.update({ where: { id: seller.id }, data: parsed.data });
  refresh(seller.slug);
  return { ok: true };
}
