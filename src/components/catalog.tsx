"use client";

import { useMemo, useState } from "react";
import {
  ImageIcon,
  MessageCircleMore,
  Minus,
  Plus,
  ShoppingBag,
  Store as StoreIcon,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatPrice } from "@/lib/utils";

type CatalogProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  categoryId: string | null;
};

type CatalogProps = {
  seller: {
    name: string;
    description: string | null;
    whatsappPhone: string;
    logoUrl: string | null;
    primaryColor: string | null;
  };
  categories: { id: string; name: string }[];
  products: CatalogProduct[];
};

function ProductImage({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className="grid aspect-[4/3] place-items-center bg-zinc-100 text-zinc-300"><ImageIcon className="size-10" aria-hidden /></div>;
  // User-provided hosts are intentionally unrestricted for this URL-field MVP.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} onError={() => setFailed(true)} className="aspect-[4/3] w-full object-cover" />;
}

export function Catalog({ seller, categories, products }: CatalogProps) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [cartOpen, setCartOpen] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [customer, setCustomer] = useState({ name: "", area: "", landmark: "" });

  const visibleProducts = activeCategory === "all" ? products : products.filter((product) => product.categoryId === activeCategory);
  const cart = products.filter((product) => quantities[product.id] > 0);
  const itemCount = cart.reduce((total, product) => total + quantities[product.id], 0);
  const total = cart.reduce((sum, product) => sum + product.price * quantities[product.id], 0);

  const update = (id: string, change: number) =>
    setQuantities((current) => ({ ...current, [id]: Math.max(0, (current[id] || 0) + change) }));

  const message = useMemo(() => {
    const lines = cart.map((product) => `• ${product.name} × ${quantities[product.id]} = ${formatPrice(product.price * quantities[product.id])}`);
    return [
      "مرحباً، أريد أطلب:",
      "",
      ...lines,
      "",
      `المجموع: ${formatPrice(total)}`,
      `الاسم: ${customer.name}`,
      `المنطقة: ${customer.area}`,
      `أقرب نقطة دالة: ${customer.landmark}`,
    ].join("\n");
  }, [cart, quantities, total, customer]);

  const openWhatsApp = () => window.open(`https://wa.me/${seller.whatsappPhone}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");

  const cartPanel = (
    <SheetContent side="left">
      <SheetHeader>
        <SheetTitle>سلة الطلب</SheetTitle>
        <SheetDescription>{itemCount ? `${itemCount} قطعة جاهزة للإرسال` : "أضف المنتجات التي تريدها"}</SheetDescription>
      </SheetHeader>
      {!cart.length ? (
        <div className="grid flex-1 place-items-center text-center">
          <div><span className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-muted text-muted-foreground"><ShoppingBag className="size-7" /></span><p className="font-bold">السلة فارغة</p><p className="mt-1 text-sm text-muted-foreground">اختار شي يعجبك ونضيفه هنا</p></div>
        </div>
      ) : (
        <>
          <div className="my-6 flex-1 space-y-3 overflow-y-auto pe-1">
            {cart.map((product) => (
              <div className="flex items-center gap-3 rounded-xl border p-3" key={product.id}>
                <div className="min-w-0 flex-1"><p className="truncate font-bold">{product.name}</p><p className="text-sm text-muted-foreground">{formatPrice(product.price * quantities[product.id])}</p></div>
                <div className="flex items-center gap-2">
                  <Button size="icon" variant="secondary" className="size-8" onClick={() => update(product.id, -1)} aria-label="تقليل"><Minus /></Button>
                  <span className="w-5 text-center font-bold">{quantities[product.id]}</span>
                  <Button size="icon" variant="secondary" className="size-8" onClick={() => update(product.id, 1)} aria-label="زيادة"><Plus /></Button>
                </div>
                <Button size="icon" variant="ghost" className="size-8 text-red-600" onClick={() => setQuantities((value) => ({ ...value, [product.id]: 0 }))} aria-label="حذف"><Trash2 /></Button>
              </div>
            ))}
            <div className="grid gap-3 border-t pt-5">
              <div className="field-group"><Label htmlFor="customer-name">الاسم</Label><Input id="customer-name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} placeholder="اكتب اسمك" /></div>
              <div className="field-group"><Label htmlFor="customer-area">المنطقة</Label><Input id="customer-area" value={customer.area} onChange={(e) => setCustomer({ ...customer, area: e.target.value })} placeholder="مثلاً: المنصور" /></div>
              <div className="field-group"><Label htmlFor="customer-landmark">أقرب نقطة دالة</Label><Input id="customer-landmark" value={customer.landmark} onChange={(e) => setCustomer({ ...customer, landmark: e.target.value })} placeholder="مثلاً: قرب المجمع" /></div>
            </div>
          </div>
          <div className="-mx-5 -mb-5 border-t bg-white p-5">
            <div className="mb-4 flex items-center justify-between"><span className="text-muted-foreground">المجموع</span><strong className="text-xl">{formatPrice(total)}</strong></div>
            <Button className="w-full bg-[#168348] hover:bg-[#116b3a]" size="lg" onClick={openWhatsApp}><MessageCircleMore /> اطلب عبر واتساب</Button>
          </div>
        </>
      )}
    </SheetContent>
  );

  return (
    <div className="min-h-[100dvh]" style={{ "--primary": seller.primaryColor || "#168348" } as React.CSSProperties}>
      <header className="border-b bg-white">
        <div className="shell flex min-h-24 items-center gap-4 py-4">
          {seller.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={seller.logoUrl} alt="" className="size-16 rounded-2xl border object-cover" />
          ) : (
            <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><StoreIcon className="size-7" /></span>
          )}
          <div className="min-w-0 flex-1"><h1 className="truncate text-xl font-bold sm:text-2xl">{seller.name}</h1>{seller.description && <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">{seller.description}</p>}</div>
          <Button variant="outline" className="hidden sm:inline-flex" onClick={() => setCartOpen(true)}><ShoppingBag /> السلة {itemCount > 0 && <Badge>{itemCount}</Badge>}</Button>
        </div>
      </header>

      <main className="shell pb-28 pt-7 sm:pb-16">
        <div className="no-scrollbar mb-7 flex gap-2 overflow-x-auto pb-1">
          <Button variant={activeCategory === "all" ? "default" : "secondary"} className="rounded-full" onClick={() => setActiveCategory("all")}>الكل</Button>
          {categories.map((category) => <Button key={category.id} variant={activeCategory === category.id ? "default" : "secondary"} className="rounded-full" onClick={() => setActiveCategory(category.id)}>{category.name}</Button>)}
        </div>

        {!visibleProducts.length ? (
          <div className="rounded-2xl border border-dashed py-20 text-center"><ShoppingBag className="mx-auto mb-4 size-8 text-zinc-300" /><p className="font-bold">ماكو منتجات بهالقسم حالياً</p><p className="mt-1 text-sm text-muted-foreground">جرّب قسم ثاني</p></div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {visibleProducts.map((product) => {
              const quantity = quantities[product.id] || 0;
              return (
                <article key={product.id} className="group overflow-hidden rounded-2xl border bg-white shadow-[0_14px_35px_-30px_rgba(24,24,27,.4)]">
                  <div className="relative overflow-hidden"><ProductImage src={product.imageUrl} name={product.name} />{!product.isAvailable && <span className="absolute inset-0 grid place-items-center bg-white/75 backdrop-blur-[1px]"><Badge variant="secondary">غير متوفر</Badge></span>}</div>
                  <div className="p-3.5 sm:p-4">
                    <h2 className="font-bold leading-6">{product.name}</h2>
                    {product.description && <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground sm:text-sm">{product.description}</p>}
                    <p className="mt-3 font-bold text-primary">{formatPrice(product.price)}</p>
                    <div className="mt-3">
                      {!quantity ? (
                        <Button className="w-full" variant="secondary" disabled={!product.isAvailable} onClick={() => update(product.id, 1)}><Plus /> إضافة</Button>
                      ) : (
                        <div className="flex h-11 items-center justify-between rounded-xl bg-primary text-primary-foreground">
                          <button className="grid h-full w-11 place-items-center" onClick={() => update(product.id, -1)} aria-label="تقليل"><Minus className="size-4" /></button>
                          <strong>{quantity}</strong>
                          <button className="grid h-full w-11 place-items-center" onClick={() => update(product.id, 1)} aria-label="زيادة"><Plus className="size-4" /></button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <button onClick={() => setCartOpen(true)} className="fixed inset-x-4 bottom-4 z-40 mx-auto flex h-14 max-w-md items-center justify-between rounded-2xl bg-zinc-950 px-5 font-bold text-white shadow-2xl sm:hidden" aria-label="فتح سلة الطلب">
        <span className="flex items-center gap-2"><ShoppingBag className="size-5" /> السلة {itemCount > 0 && <span className="grid size-6 place-items-center rounded-full bg-white text-xs text-zinc-950">{itemCount}</span>}</span>
        <span>{formatPrice(total)}</span>
      </button>
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        {cartPanel}
      </Sheet>
    </div>
  );
}
