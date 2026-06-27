import { SellerDashboard } from "@/components/seller-dashboard";
import { requireSeller } from "@/lib/auth";
import { appUrl } from "@/lib/utils";
import { db } from "@/lib/db";
import { effectiveSubscriptionStatus } from "@/lib/billing";

export const metadata = { title: "لوحة البائع" };

export default async function SellerPage() {
  const seller = await requireSeller();
  const [products, categories] = await Promise.all([
    db.product.findMany({
      where: { sellerId: seller.id },
      include: { category: { select: { name: true } } },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
    db.category.findMany({
      where: { sellerId: seller.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
  ]);

  return (
    <SellerDashboard
      seller={{
        name: seller.name,
        slug: seller.slug,
        description: seller.description,
        whatsappPhone: seller.whatsappPhone,
        logoUrl: seller.logoUrl,
        primaryColor: seller.primaryColor,
        isActive: seller.isActive,
        status: effectiveSubscriptionStatus(seller),
      }}
      products={products.map(
        ({
          id,
          name,
          description,
          price,
          imageUrl,
          isAvailable,
          sortOrder,
          categoryId,
          category,
        }) => ({
          id,
          name,
          description,
          price,
          imageUrl,
          isAvailable,
          sortOrder,
          categoryId,
          category,
        }),
      )}
      categories={categories.map(({ id, name, sortOrder }) => ({
        id,
        name,
        sortOrder,
      }))}
      publicUrl={`${appUrl()}/s/${seller.slug}`}
    />
  );
}
