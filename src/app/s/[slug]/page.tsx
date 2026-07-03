import { notFound } from "next/navigation";
import Link from "next/link";
import { Store } from "lucide-react";
import { Catalog } from "@/components/catalog";
import { db } from "@/lib/db";
import { catalogIsAvailable } from "@/lib/billing";
import { canOrder } from "@/lib/inventory";
import { mediaUrl } from "@/lib/utils";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const seller = await db.seller.findUnique({ where: { slug }, select: { name: true, description: true } });
  return seller ? { title: seller.name, description: seller.description } : {};
}

export default async function CatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ welcome?: string }>;
}) {
  const { slug } = await params;
  const { welcome } = await searchParams;
  const seller = await db.seller.findUnique({
    where: { slug },
    include: {
      categories: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
      products: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    },
  });
  if (!seller) notFound();

  if (!catalogIsAvailable(seller)) {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-background p-6 text-center">
        <div><span className="mx-auto mb-5 grid size-20 place-items-center rounded-3xl bg-card text-muted-foreground shadow-sm"><Store className="size-8" /></span><h1 className="text-2xl font-bold">هذا الكتالوك غير متاح حالياً.</h1><p className="mt-2 text-muted-foreground">يرجى التواصل مع صاحب المتجر أو المحاولة لاحقاً</p></div>
      </main>
    );
  }

  return (
    <>
      <Catalog
        seller={{
          slug: seller.slug,
          name: seller.name,
          description: seller.description,
          whatsappPhone: seller.whatsappPhone,
          logoUrl: mediaUrl(seller.logoUrl),
          bannerUrl: mediaUrl(seller.bannerUrl),
          bannerType: seller.bannerType,
          bannerText: seller.bannerText,
          bannerEmoji: seller.bannerEmoji,
          bannerColor: seller.bannerColor,
          catalogTheme: seller.catalogTheme,
          cardStyle: seller.cardStyle,
          primaryColor: seller.primaryColor,
        }}
        categories={seller.categories.map(({ id, name }) => ({ id, name }))}
        products={seller.products.map(({ id, name, description, price, offerPrice, imageUrl, imageUrls, sizes, isAvailable, trackStock, stock, isBestSeller, categoryId }) => {
          const images = [...new Set([imageUrl, ...imageUrls].filter(Boolean))].map((url) => mediaUrl(url)!);
          return { id, name, description, price, offerPrice, imageUrl: images[0] || null, imageUrls: images, sizes, isAvailable: canOrder({ isAvailable, trackStock, stock }), trackStock, stock, isBestSeller, categoryId };
        })}
        orderThankYou={welcome === "1"}
      />
      <footer className="border-t bg-card py-8 text-center text-sm text-muted-foreground">Powered by <Link href="/" className="font-bold text-foreground">TalabLink · رابط طلب</Link></footer>
    </>
  );
}
