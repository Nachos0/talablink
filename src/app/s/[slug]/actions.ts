"use server";

import { db } from "@/lib/db";
import { canOrder } from "@/lib/inventory";
import { orderRequestSchema } from "@/lib/orders";
import { rateLimited } from "@/lib/rate-limit";

export async function createCatalogOrder(input: unknown) {
  if (await rateLimited("catalog-order", 20, 60_000)) return { error: "حاول مرة ثانية بعد دقيقة" };
  const parsed = orderRequestSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "بيانات الطلب غير صحيحة" };

  const seller = await db.seller.findUnique({
    where: { slug: parsed.data.sellerSlug },
    include: { products: true },
  });
  if (!seller) return { error: "المتجر غير موجود" };

  const products = new Map(seller.products.map((product) => [product.id, product]));
  const items = [];
  for (const requested of parsed.data.items) {
    const product = products.get(requested.id);
    if (!product || !canOrder(product) || (product.trackStock && requested.quantity > product.stock)) {
      return { error: "أحد المنتجات لم يعد متوفراً بالكمية المطلوبة" };
    }
    if (product.sizes.length && !product.sizes.includes(requested.size)) {
      return { error: `اختار مقاس صحيح لمنتج ${product.name}` };
    }
    const images = [...new Set([product.imageUrl, ...product.imageUrls].filter((value): value is string => Boolean(value)))];
    if (requested.imageIndex >= Math.max(1, images.length)) return { error: "صورة المنتج غير صحيحة" };
    const unitPrice = product.offerPrice && product.offerPrice > 0 ? product.offerPrice : product.price;
    items.push({
      productId: product.id,
      name: product.name,
      quantity: requested.quantity,
      size: product.sizes.length ? requested.size : "",
      imageUrl: images[requested.imageIndex] || null,
      unitPrice,
      lineTotal: unitPrice * requested.quantity,
    });
  }

  const order = await db.catalogOrder.create({
    data: {
      sellerId: seller.id,
      customerName: parsed.data.customer.name,
      customerPhone: parsed.data.customer.phone,
      customerArea: parsed.data.customer.area,
      customerLandmark: parsed.data.customer.landmark || null,
      items,
      total: items.reduce((sum, item) => sum + item.lineTotal, 0),
    },
    select: { id: true },
  });
  return { ok: true as const, path: `/o/${order.id}` };
}
