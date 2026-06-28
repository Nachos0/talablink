/* eslint-disable @next/next/no-img-element */
"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Grid2X2,
  ImageIcon,
  MessageCircleMore,
  Minus,
  PackageOpen,
  Plus,
  Rows2,
  ShoppingBag,
  Store as StoreIcon,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { contrastText, formatPrice } from "@/lib/utils";

type CatalogProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  offerPrice: number | null;
  imageUrl: string | null;
  isAvailable: boolean;
  isBestSeller: boolean;
  categoryId: string | null;
};

type CatalogProps = {
  seller: {
    name: string;
    description: string | null;
    whatsappPhone: string;
    logoUrl: string | null;
    bannerUrl: string | null;
    bannerType: string;
    bannerText: string | null;
    bannerEmoji: string | null;
    bannerColor: string;
    cardStyle: string;
    primaryColor: string | null;
  };
  categories: { id: string; name: string }[];
  products: CatalogProduct[];
};

const currentPrice = (product: CatalogProduct) =>
  product.offerPrice && product.offerPrice > 0 ? product.offerPrice : product.price;

function ProductImage({ src, name, className = "aspect-[4/3]" }: { src: string | null; name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className={`grid place-items-center bg-muted text-muted-foreground/50 ${className}`}><ImageIcon className="size-9" aria-hidden /></div>;
  return <img src={src} alt={name} onError={() => setFailed(true)} className={`w-full object-cover ${className}`} />;
}

function Price({ product }: { product: CatalogProduct }) {
  return !product.offerPrice || product.offerPrice <= 0 ? (
    <p className="font-extrabold text-primary">{formatPrice(product.price)}</p>
  ) : (
    <div className="flex flex-wrap items-baseline gap-2">
      <strong className="text-lg text-primary">{formatPrice(product.offerPrice)}</strong>
      <span className="text-xs text-muted-foreground line-through">{formatPrice(product.price)}</span>
      <Badge className="bg-primary/10 text-primary hover:bg-primary/10">عرض</Badge>
    </div>
  );
}

function ProductCard({
  product,
  style,
  quantity,
  update,
  openDetails,
  featured = false,
  featuredIndex = 0,
}: {
  product: CatalogProduct;
  style: string;
  quantity: number;
  update: (id: string, change: number, showCart?: boolean) => void;
  openDetails: (product: CatalogProduct) => void;
  featured?: boolean;
  featuredIndex?: number;
}) {
  const horizontal = style === "horizontal" || style === "compact";
  const minimal = style === "minimal" || style === "editorial";
  const featuredWidth = "w-[78vw] max-w-80 sm:w-80";
  const controls = !quantity ? (
    <Button className={minimal ? "size-9 rounded-full p-0" : "w-full"} variant="secondary" disabled={!product.isAvailable} onClick={() => update(product.id, 1, true)} aria-label={`إضافة ${product.name}`}><Plus />{!minimal && " إضافة"}</Button>
  ) : (
    <div className={`flex items-center justify-between rounded-xl bg-primary text-primary-foreground ${minimal ? "h-9 w-20" : "h-11"}`}>
      <button className={`grid h-full place-items-center active:scale-95 ${minimal ? "w-8" : "w-11"}`} onClick={() => update(product.id, -1)} aria-label="تقليل"><Minus className="size-4" /></button>
      <strong>{quantity}</strong>
      <button className={`grid h-full place-items-center active:scale-95 ${minimal ? "w-8" : "w-11"}`} onClick={() => update(product.id, 1)} aria-label="زيادة"><Plus className="size-4" /></button>
    </div>
  );
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => openDetails(product)}
      onKeyDown={(event) => {
        if (
          event.target === event.currentTarget &&
          (event.key === "Enter" || event.key === " ")
        ) {
          event.preventDefault();
          openDetails(product);
        }
      }}
      aria-label={`عرض تفاصيل ${product.name}`}
      className={`catalog-card group cursor-pointer ${horizontal ? "grid grid-cols-[9rem_1fr] sm:grid-cols-[13rem_1fr]" : ""} ${minimal ? "catalog-card-minimal" : ""} ${featured ? `best-seller-card ${featuredWidth} shrink-0 snap-start` : ""}`}
      style={featured ? { animationDelay: `${Math.min(featuredIndex, 5) * 55}ms` } : undefined}
    >
      <div className="relative overflow-hidden">
        <ProductImage
          src={product.imageUrl}
          name={product.name}
          className={horizontal ? "h-full min-h-44" : "aspect-[4/3]"}
        />
        {!product.isAvailable && <span className="absolute inset-0 grid place-items-center bg-card/80"><Badge variant="secondary">غير متوفر</Badge></span>}
      </div>
      <div className={`flex min-w-0 flex-col ${horizontal ? "p-3.5 sm:p-5" : minimal ? "p-3" : "p-4"}`}>
        {!minimal && <h3 className="font-extrabold leading-6">{product.name}</h3>}
        {!minimal && product.description && <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground sm:text-sm">{product.description}</p>}
        {minimal ? <div className="mt-auto flex items-center justify-between gap-2 pt-3"><Price product={product} /><div onClick={(event) => event.stopPropagation()}>{controls}</div></div> : <><div className="mt-auto pt-3"><Price product={product} /></div><div className="mt-3" onClick={(event) => event.stopPropagation()}>{controls}</div></>}
      </div>
    </article>
  );
}

export function Catalog({ seller, categories, products }: CatalogProps) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [columns, setColumns] = useState<1 | 2>(2);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [customer, setCustomer] = useState({ name: "", area: "", landmark: "" });
  const bestSellerRail = useRef<HTMLDivElement>(null);

  const chooseColumns = (value: 1 | 2) => {
    setColumns(value);
  };
  const visibleProducts = activeCategory === "all" ? products : products.filter((product) => product.categoryId === activeCategory);
  const bestSellers = products.filter((product) => product.isBestSeller && product.isAvailable);
  const horizontalCards = seller.cardStyle === "horizontal" || seller.cardStyle === "compact";
  const cart = products.filter((product) => quantities[product.id] > 0);
  const itemCount = cart.reduce((total, product) => total + quantities[product.id], 0);
  const total = cart.reduce((sum, product) => sum + currentPrice(product) * quantities[product.id], 0);
  const update = (id: string, change: number, showCart = false) => {
    setQuantities((current) => ({ ...current, [id]: Math.max(0, (current[id] || 0) + change) }));
    if (change > 0 && showCart) {
      setSelectedProduct(null);
      setCartOpen(true);
    }
  };

  const message = useMemo(() => [
    "مرحباً، أريد أطلب:",
    "",
    ...cart.map((product) => `• ${product.name} × ${quantities[product.id]} = ${formatPrice(currentPrice(product) * quantities[product.id])}`),
    "",
    `المجموع: ${formatPrice(total)}`,
    `الاسم: ${customer.name}`,
    `المنطقة: ${customer.area}`,
    `أقرب نقطة دالة: ${customer.landmark}`,
  ].join("\n"), [cart, quantities, total, customer]);

  const openWhatsApp = () => window.open(`https://wa.me/${seller.whatsappPhone}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  const slide = (direction: number) => bestSellerRail.current?.scrollBy({ left: direction * 320, behavior: "smooth" });

  return (
    <div className="min-h-[100dvh] bg-background" style={{ "--primary": seller.primaryColor || "#2557d6" } as React.CSSProperties}>
      <header className="border-b bg-card">
        <div className="shell flex min-h-24 items-center gap-4 py-4">
          {seller.logoUrl ? <img src={seller.logoUrl} alt="" className="size-16 rounded-2xl border object-cover" /> : <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><StoreIcon className="size-7" /></span>}
          <div className="min-w-0 flex-1"><h1 className="truncate text-xl font-extrabold sm:text-2xl">{seller.name}</h1>{seller.description && <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">{seller.description}</p>}</div>
          {itemCount > 0 && <Button variant="outline" className="hidden sm:inline-flex" onClick={() => setCartOpen(true)}><ShoppingBag /> السلة <Badge>{itemCount}</Badge></Button>}
        </div>
      </header>

      <main className="pb-28 sm:pb-16">
        {seller.bannerType === "image" && seller.bannerUrl && (
          <div className="shell pt-5">
            <div className="catalog-banner"><img src={seller.bannerUrl} alt={`بانر ${seller.name}`} /></div>
          </div>
        )}
        {seller.bannerType === "text" && (
          <div className="shell pt-5">
            <div
              className="catalog-text-banner"
              style={{ backgroundColor: seller.bannerColor, color: contrastText(seller.bannerColor) }}
            >
              <span className="catalog-text-banner-ghost" aria-hidden>{seller.bannerEmoji || "✨"}</span>
              <div className="relative z-10">
                <p>{seller.bannerText || `هلا بيكم بـ ${seller.name}`}</p>
                <span className="mt-4 block text-5xl" aria-hidden>{seller.bannerEmoji || "✨"}</span>
              </div>
            </div>
          </div>
        )}

        {bestSellers.length > 0 && (
          <section className="py-9 sm:py-12" aria-labelledby="best-sellers-title">
            <div className="shell mb-5 flex items-end justify-between gap-4">
              <div><h2 id="best-sellers-title" className="text-2xl font-black tracking-tight sm:text-3xl">الأكثر مبيعاً</h2><p className="mt-1 text-sm text-muted-foreground">اختيارات الزبائن المفضلة</p></div>
              {bestSellers.length > 1 && <div className="flex gap-2" dir="ltr"><Button size="icon" variant="outline" onClick={() => slide(-1)} aria-label="السابق"><ArrowLeft /></Button><Button size="icon" variant="outline" onClick={() => slide(1)} aria-label="التالي"><ArrowRight /></Button></div>}
            </div>
            <div ref={bestSellerRail} className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-[max(1rem,calc((100vw-80rem)/2+2rem))] pb-4">
              {bestSellers.map((product, index) => <ProductCard key={product.id} product={product} style="classic" quantity={quantities[product.id] || 0} update={update} openDetails={setSelectedProduct} featured featuredIndex={index} />)}
            </div>
          </section>
        )}

        <section className={`shell ${bestSellers.length ? "pt-1" : "pt-7"}`}>
          <div className="mb-6 flex items-center gap-3">
            <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-1">
              <Button variant={activeCategory === "all" ? "default" : "secondary"} className="rounded-full" onClick={() => setActiveCategory("all")}>الكل</Button>
              {categories.map((category) => <Button key={category.id} variant={activeCategory === category.id ? "default" : "secondary"} className="rounded-full" onClick={() => setActiveCategory(category.id)}>{category.name}</Button>)}
            </div>
            {!horizontalCards && <div className="flex shrink-0 rounded-xl border bg-card p-1" aria-label="عدد الأعمدة">
              <button onClick={() => chooseColumns(1)} className={`grid size-9 place-items-center rounded-lg transition-colors ${columns === 1 ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`} aria-label="عمود واحد" aria-pressed={columns === 1}><Rows2 className="size-4" /></button>
              <button onClick={() => chooseColumns(2)} className={`grid size-9 place-items-center rounded-lg transition-colors ${columns === 2 ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`} aria-label="عمودان" aria-pressed={columns === 2}><Grid2X2 className="size-4" /></button>
            </div>}
          </div>

          {!visibleProducts.length ? (
            <div className="rounded-2xl border border-dashed bg-card py-20 text-center"><ShoppingBag className="mx-auto mb-4 size-8 text-muted-foreground/40" /><p className="font-bold">ماكو منتجات بهالقسم حالياً</p><p className="mt-1 text-sm text-muted-foreground">جرّب قسم ثاني</p></div>
          ) : (
            <div className={`grid gap-3 sm:gap-5 ${horizontalCards ? "mx-auto max-w-3xl grid-cols-1" : columns === 1 ? "mx-auto max-w-2xl grid-cols-1" : "grid-cols-2"}`}>
              {visibleProducts.map((product) => <ProductCard key={product.id} product={product} style={seller.cardStyle} quantity={quantities[product.id] || 0} update={update} openDetails={setSelectedProduct} />)}
            </div>
          )}
        </section>
      </main>

      {itemCount > 0 && <button onClick={() => setCartOpen(true)} className="fixed inset-x-4 bottom-4 z-40 mx-auto flex h-14 max-w-md items-center justify-between rounded-2xl bg-primary px-5 font-bold text-primary-foreground shadow-2xl transition-transform duration-150 active:scale-[.98] sm:hidden" aria-label="فتح سلة الطلب">
        <span className="flex items-center gap-2"><ShoppingBag className="size-5" /> السلة {itemCount > 0 && <span className="grid size-6 place-items-center rounded-full bg-primary-foreground text-xs text-primary">{itemCount}</span>}</span>
        <span>{formatPrice(total)}</span>
      </button>}

      <Sheet open={cartOpen && itemCount > 0} onOpenChange={setCartOpen}>
        <SheetContent side="left">
          <SheetHeader><SheetTitle>سلة الطلب</SheetTitle><SheetDescription>{itemCount ? `${itemCount} قطعة جاهزة للإرسال` : "أضف المنتجات التي تريدها"}</SheetDescription></SheetHeader>
          {!cart.length ? (
            <div className="grid flex-1 place-items-center text-center"><div><span className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-muted text-muted-foreground"><ShoppingBag className="size-7" /></span><p className="font-bold">السلة فارغة</p><p className="mt-1 text-sm text-muted-foreground">اختار شي يعجبك ونضيفه هنا</p></div></div>
          ) : (
            <>
              <div className="my-6 flex-1 space-y-3 overflow-y-auto pe-1">
                {cart.map((product) => (
                  <div className="flex items-center gap-3 rounded-xl border p-3" key={product.id}>
                    <div className="min-w-0 flex-1"><p className="truncate font-bold">{product.name}</p><p className="text-sm text-muted-foreground">{formatPrice(currentPrice(product) * quantities[product.id])}</p></div>
                    <div className="flex items-center gap-2"><Button size="icon" variant="secondary" className="size-8" onClick={() => update(product.id, -1)} aria-label="تقليل"><Minus /></Button><span className="w-5 text-center font-bold">{quantities[product.id]}</span><Button size="icon" variant="secondary" className="size-8" onClick={() => update(product.id, 1)} aria-label="زيادة"><Plus /></Button></div>
                    <Button size="icon" variant="ghost" className="size-8 text-red-600" onClick={() => setQuantities((value) => ({ ...value, [product.id]: 0 }))} aria-label="حذف"><Trash2 /></Button>
                  </div>
                ))}
                <div className="grid gap-3 border-t pt-5">
                  <div className="field-group"><Label htmlFor="customer-name">الاسم</Label><Input id="customer-name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} placeholder="اكتب اسمك" /></div>
                  <div className="field-group"><Label htmlFor="customer-area">المنطقة</Label><Input id="customer-area" value={customer.area} onChange={(e) => setCustomer({ ...customer, area: e.target.value })} placeholder="مثلاً: المنصور" /></div>
                  <div className="field-group"><Label htmlFor="customer-landmark">أقرب نقطة دالة</Label><Input id="customer-landmark" value={customer.landmark} onChange={(e) => setCustomer({ ...customer, landmark: e.target.value })} placeholder="مثلاً: قرب المجمع" /></div>
                </div>
              </div>
              <div className="-mx-5 -mb-5 border-t bg-card p-5"><div className="mb-4 flex items-center justify-between"><span className="text-muted-foreground">المجموع</span><strong className="text-xl">{formatPrice(total)}</strong></div><Button className="w-full" size="lg" onClick={openWhatsApp}><MessageCircleMore /> اطلب عبر واتساب</Button></div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog
        open={Boolean(selectedProduct)}
        onOpenChange={(open) => !open && setSelectedProduct(null)}
      >
        {selectedProduct && (
          <DialogContent className="max-w-3xl overflow-hidden p-0">
            <div className="grid md:grid-cols-[1.05fr_.95fr]">
              <div className="relative min-h-72 overflow-hidden bg-muted md:min-h-[32rem]">
                <ProductImage
                  src={selectedProduct.imageUrl}
                  name={selectedProduct.name}
                  className="absolute inset-0 h-full"
                />
                {!selectedProduct.isAvailable && (
                  <span className="absolute inset-0 grid place-items-center bg-card/75 backdrop-blur-sm">
                    <Badge variant="secondary">غير متوفر حالياً</Badge>
                  </span>
                )}
              </div>
              <div className="flex min-h-80 flex-col p-6 sm:p-8">
                <DialogHeader>
                  <span className="mb-2 flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    <PackageOpen className="size-3.5" />
                    تفاصيل المنتج
                  </span>
                  <DialogTitle className="pe-6 text-2xl font-black leading-tight sm:text-3xl">
                    {selectedProduct.name}
                  </DialogTitle>
                  <DialogDescription className="pt-2 text-sm leading-7 sm:text-base">
                    {selectedProduct.description || "منتج مختار بعناية وجاهز لإضافته إلى طلبك."}
                  </DialogDescription>
                </DialogHeader>
                <div className="mt-auto border-t pt-6">
                  <Price product={selectedProduct} />
                  <div className="mt-5">
                    {!quantities[selectedProduct.id] ? (
                      <Button
                        className="h-12 w-full"
                        disabled={!selectedProduct.isAvailable}
                        onClick={() => update(selectedProduct.id, 1, true)}
                      >
                        <Plus />
                        إضافة إلى السلة
                      </Button>
                    ) : (
                      <div className="flex h-12 items-center justify-between rounded-xl bg-primary text-primary-foreground">
                        <button className="grid h-full w-14 place-items-center active:scale-95" onClick={() => update(selectedProduct.id, -1)} aria-label="تقليل"><Minus /></button>
                        <strong>{quantities[selectedProduct.id]}</strong>
                        <button className="grid h-full w-14 place-items-center active:scale-95" onClick={() => update(selectedProduct.id, 1)} aria-label="زيادة"><Plus /></button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
