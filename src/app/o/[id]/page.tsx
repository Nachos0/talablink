/* eslint-disable @next/next/no-img-element */
import { CalendarDays, Hash, MapPin, PackageCheck, Phone, Store, UserRound } from "lucide-react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { orderItemsSchema } from "@/lib/orders";
import { contrastText, formatPrice, mediaUrl } from "@/lib/utils";
import { OrderStatus } from "@/components/order-status";

export const metadata = {
  title: "تفاصيل الطلب",
  robots: { index: false, follow: false },
};

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await db.catalogOrder.findUnique({
    where: { id },
    include: {
      seller: { select: { name: true, slug: true, logoUrl: true, primaryColor: true } },
    },
  });
  if (!order) notFound();
  const parsed = orderItemsSchema.safeParse(order.items);
  if (!parsed.success) notFound();
  const color = order.seller.primaryColor || "#2557d6";

  return (
    <main
      dir="rtl"
      className="min-h-[100dvh] bg-muted/40 px-4 py-6 sm:py-12"
      style={{ "--primary": color, "--primary-foreground": contrastText(color) } as React.CSSProperties}
    >
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex items-center justify-between gap-4">
          <Link href={`/s/${order.seller.slug}`} className="flex min-w-0 items-center gap-3">
            {order.seller.logoUrl ? <img src={mediaUrl(order.seller.logoUrl) || ""} alt="" className="size-12 rounded-2xl border bg-card object-cover" /> : <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground"><Store className="size-5" /></span>}
            <span className="min-w-0"><strong className="block truncate">{order.seller.name}</strong><small className="text-muted-foreground">الرجوع للكاتالوج</small></span>
          </Link>
          <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">طلب جاهز للمراجعة</span>
        </header>

        <section className="overflow-hidden rounded-3xl border bg-card shadow-[0_28px_80px_-55px_rgba(15,23,42,.55)]">
          <div className="border-b p-6 sm:p-8">
            <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><PackageCheck className="size-6" /></span>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">تفاصيل الطلب</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">كل اختيارات الزبون محفوظة هنا كما أُرسلت.</p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5"><Hash className="size-3.5" /> {order.id.slice(-8).toUpperCase()}</span>
              <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5"><CalendarDays className="size-3.5" /> {order.createdAt.toLocaleString("ar-IQ", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Baghdad" })}</span>
            </div>
          </div>

          <div className="grid gap-3 border-b bg-muted/30 p-5 sm:grid-cols-3 sm:p-6">
            <div className="flex gap-3 rounded-2xl border bg-card p-4"><UserRound className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="text-xs text-muted-foreground">اسم الزبون</p><strong className="mt-1 block">{order.customerName}</strong></div></div>
            <a href={`tel:+${order.customerPhone}`} className="flex gap-3 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/50"><Phone className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="text-xs text-muted-foreground">رقم الموبايل</p><strong className="mt-1 block" dir="ltr">+{order.customerPhone}</strong></div></a>
            <div className="flex gap-3 rounded-2xl border bg-card p-4"><MapPin className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="text-xs text-muted-foreground">العنوان</p><strong className="mt-1 block">{order.customerArea}</strong>{order.customerLandmark && <span className="mt-1 block text-sm text-muted-foreground">{order.customerLandmark}</span>}</div></div>
          </div>

          <OrderStatus orderId={order.id} />

          <div className="p-5 sm:p-6">
            <h2 className="mb-4 font-black">المنتجات المختارة</h2>
            <div className="space-y-3">
              {parsed.data.map((item, index) => (
                <article key={`${item.productId}-${index}`} className="flex gap-4 rounded-2xl border p-3 sm:p-4">
                  {item.imageUrl ? <img src={mediaUrl(item.imageUrl) || ""} alt={item.name} className="size-20 shrink-0 rounded-xl bg-muted object-cover object-center sm:size-24" /> : <span className="grid size-20 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground sm:size-24"><Store /></span>}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="font-bold">{item.name}</h3>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-lg bg-muted px-2.5 py-1">الكمية: {item.quantity}</span>
                      {item.size && <span className="rounded-lg bg-primary/10 px-2.5 py-1 font-bold text-primary">المقاس: {item.size}</span>}
                    </div>
                    <div className="mt-auto flex items-end justify-between gap-3 pt-3 text-sm">
                      <span className="text-muted-foreground">{formatPrice(item.unitPrice)} للقطعة</span>
                      <strong>{formatPrice(item.lineTotal)}</strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between border-t pt-5">
              <span className="font-bold text-muted-foreground">المجموع</span>
              <strong className="text-2xl font-black text-primary">{formatPrice(order.total)}</strong>
            </div>
          </div>
        </section>
        <p className="mt-5 text-center text-xs text-muted-foreground">هذا الرابط خاص بتفاصيل هذا الطلب.</p>
      </div>
    </main>
  );
}
