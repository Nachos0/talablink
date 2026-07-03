/* eslint-disable @next/next/no-img-element */
"use client";

import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock3,
  Grid2X2,
  Heart,
  ImageIcon,
  LoaderCircle,
  MessageCircleMore,
  Minus,
  PackageOpen,
  Plus,
  Rows2,
  Search,
  ShoppingBag,
  Star,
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
import { atStockLimit, nextQuantity } from "@/lib/inventory";
import { createCatalogOrder } from "@/app/s/[slug]/actions";
import { isMobileDevice, whatsappUrl } from "@/lib/whatsapp";

type CatalogProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  offerPrice: number | null;
  imageUrl: string | null;
  imageUrls: string[];
  sizes: string[];
  isAvailable: boolean;
  trackStock: boolean;
  stock: number;
  isBestSeller: boolean;
  categoryId: string | null;
};

type CatalogProps = {
  seller: {
    slug: string;
    name: string;
    description: string | null;
    whatsappPhone: string;
    logoUrl: string | null;
    bannerUrl: string | null;
    bannerType: string;
    bannerText: string | null;
    bannerEmoji: string | null;
    bannerColor: string;
    catalogTheme: string;
    cardStyle: string;
    primaryColor: string | null;
  };
  categories: { id: string; name: string }[];
  products: CatalogProduct[];
  orderThankYou?: boolean;
};

const currentPrice = (product: CatalogProduct) =>
  product.offerPrice && product.offerPrice > 0 ? product.offerPrice : product.price;
function ProductImage({ src, name, className = "aspect-[4/3]" }: { src: string | null; name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className={`grid place-items-center bg-muted text-muted-foreground/50 ${className}`}><ImageIcon className="size-9" aria-hidden /></div>;
  return <img src={src} alt={name} onError={() => setFailed(true)} className={`w-full object-cover ${className}`} />;
}

function ProductGallery({ product, active, onChange }: { product: CatalogProduct; active: number; onChange: (index: number) => void }) {
  const images = product.imageUrls.length ? product.imageUrls : product.imageUrl ? [product.imageUrl] : [];
  const touchStart = useRef(0);
  const move = (change: number) => onChange((active + change + images.length) % images.length);

  return (
    <div
      className="product-dialog-media relative min-h-72 overflow-hidden bg-muted md:min-h-[32rem]"
      onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        const distance = event.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(distance) > 40) move(distance > 0 ? -1 : 1);
      }}
    >
      <ProductImage key={images[active]} src={images[active] || null} name={`${product.name} ${active + 1}`} className="absolute inset-0 h-full !object-contain object-center" />
      {images.length > 1 && (
        <>
          <button className="absolute start-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-transform duration-150 active:scale-95" onClick={() => move(-1)} aria-label="الصورة السابقة"><ArrowRight /></button>
          <button className="absolute end-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-transform duration-150 active:scale-95" onClick={() => move(1)} aria-label="الصورة التالية"><ArrowLeft /></button>
          <span className="absolute end-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">{active + 1} / {images.length}</span>
          <div className="absolute inset-x-3 bottom-3 z-10 flex justify-center gap-2 overflow-x-auto">
            {images.map((image, index) => (
              <button key={image} onClick={() => onChange(index)} className={`size-12 shrink-0 overflow-hidden rounded-lg border-2 bg-muted transition-[border-color,transform] duration-150 active:scale-95 ${active === index ? "border-white" : "border-transparent opacity-75"}`} aria-label={`عرض الصورة ${index + 1}`} aria-pressed={active === index}>
                <img src={image} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </>
      )}
      {!product.isAvailable && (
        <span className="absolute inset-0 z-20 grid place-items-center bg-card/75 backdrop-blur-sm">
          <Badge variant="secondary">غير متوفر حالياً</Badge>
        </span>
      )}
    </div>
  );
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
  theme,
}: {
  product: CatalogProduct;
  style: string;
  quantity: number;
  update: (id: string, change: number, showCart?: boolean) => void;
  openDetails: (product: CatalogProduct) => void;
  featured?: boolean;
  featuredIndex?: number;
  theme: string;
}) {
  const [liked, setLiked] = useState(false);
  const horizontal = style === "horizontal" || style === "compact";
  const minimal = style === "minimal" || style === "editorial";
  const featuredWidth = "w-[78vw] max-w-80 sm:w-80";
  const add = (showCart = false) => product.sizes.length ? openDetails(product) : update(product.id, 1, showCart);
  const quantityControl = (
    <div className={`theme-quantity theme-quantity-${theme}`} onClick={(event) => event.stopPropagation()}>
      <button onClick={() => update(product.id, -1)} aria-label="تقليل"><Minus /></button>
      <strong>{quantity}</strong>
      <button disabled={atStockLimit(product, quantity)} onClick={() => update(product.id, 1)} aria-label="زيادة"><Plus /></button>
    </div>
  );

  if (theme === "fashion") {
    const discount = product.offerPrice ? Math.round((1 - product.offerPrice / product.price) * 100) : 0;
    return (
      <article
        className={`fashion-product ${featured ? `best-seller-card ${featuredWidth} shrink-0 snap-start` : ""}`}
        style={featured ? { animationDelay: `${Math.min(featuredIndex, 5) * 55}ms` } : undefined}
      >
        <button className="fashion-product-media" onClick={() => openDetails(product)} aria-label={`عرض تفاصيل ${product.name}`}>
          <ProductImage src={product.imageUrl} name={product.name} className="aspect-[3/4]" />
          {discount > 0 && <span className="fashion-sale">-{discount}%</span>}
          {!product.isAvailable && <span className="fashion-sold-out">نفد</span>}
        </button>
        <button
          className={`fashion-heart ${liked ? "fashion-heart-active" : ""}`}
          onClick={() => setLiked((value) => !value)}
          aria-label={liked ? `إزالة ${product.name} من المفضلة` : `إضافة ${product.name} إلى المفضلة`}
          aria-pressed={liked}
        >
          <Heart />
        </button>
        <button className="fashion-product-name" onClick={() => openDetails(product)}>{product.name}</button>
        <div className="fashion-product-buy">
          <Price product={product} />
          {quantity ? quantityControl : (
            <button disabled={!product.isAvailable} onClick={() => add()} aria-label={`إضافة ${product.name}`}>
              <ShoppingBag />
            </button>
          )}
        </div>
      </article>
    );
  }

  if (theme === "menu") {
    return (
      <article
        className={`menu-product ${featured ? `best-seller-card ${featuredWidth} shrink-0 snap-start` : ""}`}
        style={featured ? { animationDelay: `${Math.min(featuredIndex, 5) * 55}ms` } : undefined}
      >
        <button className="menu-product-media" onClick={() => openDetails(product)} aria-label={`عرض تفاصيل ${product.name}`}>
          <ProductImage src={product.imageUrl} name={product.name} className="h-full min-h-36" />
          {product.isBestSeller && <span>الأكثر طلباً</span>}
          {!product.isAvailable && <i>غير متوفر</i>}
        </button>
        <div className="menu-product-copy">
          <button onClick={() => openDetails(product)}>
            <h3>{product.name}</h3>
            {product.description && <p>{product.description}</p>}
          </button>
          <div className="menu-product-buy">
            <Price product={product} />
            {quantity ? quantityControl : (
              <button disabled={!product.isAvailable} onClick={() => add()} aria-label={`إضافة ${product.name}`}>
                <Plus />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  const controls = !quantity ? (
    <Button className={minimal ? "size-9 rounded-full p-0" : "w-full"} variant="secondary" disabled={!product.isAvailable} onClick={() => add(true)} aria-label={`إضافة ${product.name}`}><Plus />{!minimal && " إضافة"}</Button>
  ) : (
    <div className={`flex items-center justify-between rounded-xl bg-primary text-primary-foreground ${minimal ? "h-9 w-20" : "h-11"}`}>
      <button className={`grid h-full place-items-center active:scale-95 ${minimal ? "w-8" : "w-11"}`} onClick={() => update(product.id, -1)} aria-label="تقليل"><Minus className="size-4" /></button>
      <strong>{quantity}</strong>
      <button disabled={atStockLimit(product, quantity)} className={`grid h-full place-items-center active:scale-95 disabled:opacity-40 ${minimal ? "w-8" : "w-11"}`} onClick={() => update(product.id, 1)} aria-label="زيادة"><Plus className="size-4" /></button>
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
      className={`catalog-card catalog-card-${theme} ${horizontal ? "catalog-card-horizontal grid grid-cols-[9rem_1fr] sm:grid-cols-[13rem_1fr]" : "catalog-card-vertical"} group cursor-pointer ${minimal ? "catalog-card-minimal" : ""} ${featured ? `best-seller-card ${featuredWidth} shrink-0 snap-start` : ""}`}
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

export function Catalog({ seller, categories, products, orderThankYou = false }: CatalogProps) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [columns, setColumns] = useState<1 | 2>(2);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [choices, setChoices] = useState<Record<string, { size: string; imageIndex: number }>>({});
  const [customer, setCustomer] = useState({ name: "", phone: "", area: "", landmark: "" });
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [query, setQuery] = useState("");
  const bestSellerRail = useRef<HTMLDivElement>(null);

  const openProduct = (product: CatalogProduct) => {
    setSelectedSize(choices[product.id]?.size || "");
    setSelectedImage(choices[product.id]?.imageIndex || 0);
    setSelectedProduct(product);
  };
  const chooseSize = (size: string) => {
    setSelectedSize(size);
    if (selectedProduct && quantities[selectedProduct.id]) {
      setChoices((current) => ({ ...current, [selectedProduct.id]: { size, imageIndex: selectedImage } }));
    }
  };
  const chooseImage = (imageIndex: number) => {
    setSelectedImage(imageIndex);
    if (selectedProduct && quantities[selectedProduct.id]) {
      setChoices((current) => ({ ...current, [selectedProduct.id]: { size: selectedSize, imageIndex } }));
    }
  };

  const chooseColumns = (value: 1 | 2) => {
    setColumns(value);
  };
  const visibleProducts = products.filter((product) =>
    (activeCategory === "all" || product.categoryId === activeCategory) &&
    (!query || `${product.name} ${product.description || ""}`.toLowerCase().includes(query.toLowerCase())),
  );
  const bestSellers = products.filter((product) => product.isBestSeller && product.isAvailable);
  const suggestedProduct = bestSellers[0] || products.find((product) => product.isAvailable);
  const theme = ["fashion", "menu"].includes(seller.catalogTheme) ? seller.catalogTheme : "default";
  const horizontalCards = seller.cardStyle === "horizontal" || seller.cardStyle === "compact";
  const cart = products.filter((product) => quantities[product.id] > 0);
  const itemCount = cart.reduce((total, product) => total + quantities[product.id], 0);
  const total = cart.reduce((sum, product) => sum + currentPrice(product) * quantities[product.id], 0);
  const update = (id: string, change: number, showCart = false) => {
    const product = products.find((item) => item.id === id);
    if (!product || (change > 0 && !product.isAvailable)) return;
    setQuantities((current) => ({
      ...current,
      [id]: nextQuantity(product, current[id] || 0, change),
    }));
    if (change > 0 && showCart) {
      setSelectedProduct(null);
      setCartOpen(true);
    }
  };

  const openWhatsApp = async () => {
    setOrderError("");
    setSubmittingOrder(true);
    const mobile = isMobileDevice(navigator.userAgent);
    const popup = mobile ? null : window.open("about:blank", "_blank");
    const items = cart.map((product) => ({
      id: product.id,
      quantity: quantities[product.id],
      size: choices[product.id]?.size || "",
      imageIndex: choices[product.id]?.imageIndex || 0,
    }));
    try {
      const result = await createCatalogOrder({ sellerSlug: seller.slug, customer, items });
      if ("error" in result) {
        popup?.close();
        return setOrderError(result.error || "تعذر إنشاء رابط الطلب");
      }
      const orderUrl = `${window.location.origin}${result.path}`;
      const message = [
        "مرحباً، أريد أطلب:",
        "",
        ...cart.flatMap((product) => {
          const choice = choices[product.id];
          return [
            `• ${product.name} × ${quantities[product.id]} = ${formatPrice(currentPrice(product) * quantities[product.id])}`,
            ...(choice?.size ? [`  المقاس: ${choice.size}`] : []),
          ];
        }),
        "",
        `المجموع: ${formatPrice(total)}`,
        `الاسم: ${customer.name}`,
        `رقم الموبايل: ${customer.phone}`,
        `العنوان: ${customer.area}`,
        ...(customer.landmark ? [`أقرب نقطة دالة: ${customer.landmark}`] : []),
        "",
        `تفاصيل الطلب: ${orderUrl}`,
      ].join("\n");
      const url = whatsappUrl(seller.whatsappPhone, message, mobile);
      if (popup) popup.location.href = url;
      else window.open(url, "_self");
    } catch {
      popup?.close();
      setOrderError("تعذر إنشاء رابط الطلب. حاول مرة ثانية.");
    } finally {
      setSubmittingOrder(false);
    }
  };
  const slide = (direction: number) => bestSellerRail.current?.scrollBy({ left: direction * 320, behavior: "smooth" });

  return (
    <div
      className={`catalog-page catalog-theme-${theme} min-h-[100dvh] bg-background`}
      style={{
        "--primary": seller.primaryColor || "#2557d6",
        "--primary-foreground": contrastText(seller.primaryColor || "#2557d6"),
      } as React.CSSProperties}
    >
      {theme === "fashion" ? (
        <header className="fashion-header">
          <div className="fashion-promo">وصل حديثاً <span /> اطلب مباشرة عبر واتساب</div>
          <div className="fashion-nav shell">
            <button className="fashion-search" aria-label="البحث"><Search /></button>
            <div className="fashion-brand">
              {seller.logoUrl && <img src={seller.logoUrl} alt="" />}
              <strong>{seller.name}</strong>
            </div>
            <button className="fashion-cart" onClick={() => itemCount && setCartOpen(true)} aria-label="السلة"><ShoppingBag />{itemCount > 0 && <b>{itemCount}</b>}</button>
          </div>
          <div className="fashion-search-bar shell">
            <Search />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحثي عن منتج" aria-label="البحث في المنتجات" />
          </div>
        </header>
      ) : theme === "menu" ? (
        <header className="menu-hero" style={{ backgroundColor: seller.bannerColor }}>
          <img src={seller.bannerType === "image" && seller.bannerUrl ? seller.bannerUrl : "/themes/restaurant-hero.png"} alt="" className="menu-hero-image" />
          <div className="menu-hero-shade" />
          <div className="menu-hero-top shell">
            {seller.logoUrl ? <img src={seller.logoUrl} alt="" /> : <span><StoreIcon /></span>}
            <button onClick={() => itemCount && setCartOpen(true)} aria-label="سلة الطلب"><ShoppingBag />{itemCount > 0 && <b>{itemCount}</b>}</button>
          </div>
          <div className="menu-hero-copy shell">
            <p>{seller.bannerType === "text" ? seller.bannerText || "أهلاً وسهلاً" : "منيو اليوم"}</p>
            <h1>{seller.name}</h1>
            {seller.description && <span>{seller.description}</span>}
            <div className="menu-service-row">
              <small><Clock3 /> مفتوح للطلبات</small>
              <small><Bike /> اطلب عبر واتساب</small>
              <small><Star /> أطباق مختارة</small>
            </div>
          </div>
        </header>
      ) : (
        <header className="catalog-header">
          <div className="catalog-brand-shell shell">
            {seller.logoUrl ? <img src={seller.logoUrl} alt="" className="catalog-logo" /> : <span className="catalog-logo-fallback"><StoreIcon /></span>}
            <div className="min-w-0 flex-1"><h1>{seller.name}</h1>{seller.description && <p>{seller.description}</p>}</div>
            {itemCount > 0 && <Button variant="outline" className="hidden sm:inline-flex" onClick={() => setCartOpen(true)}><ShoppingBag /> السلة <Badge>{itemCount}</Badge></Button>}
          </div>
        </header>
      )}

      <main className="catalog-main pb-28 sm:pb-16">
        {theme !== "menu" && seller.bannerType === "image" && seller.bannerUrl && (
          <div className="shell pt-5">
            <div className="catalog-banner"><img src={seller.bannerUrl} alt={`بانر ${seller.name}`} /></div>
          </div>
        )}
        {theme !== "menu" && seller.bannerType === "text" && (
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

        {orderThankYou && (
          <section className="shell pt-5" aria-labelledby="order-thanks-title">
            <div className="order-thanks">
              <div className="order-thanks-copy">
                <span className="order-thanks-icon"><CheckCircle2 /></span>
                <div>
                  <p>شكراً لطلبكم</p>
                  <h2 id="order-thanks-title">سعداء إنكم اخترتونا</h2>
                  <span>نتمنى طلبكم عجبكم. هذا اختيار ثاني يمكن يناسبكم.</span>
                </div>
              </div>
              {suggestedProduct && (
                <button className="order-thanks-product" onClick={() => openProduct(suggestedProduct)}>
                  <ProductImage src={suggestedProduct.imageUrl} name={suggestedProduct.name} className="size-20 rounded-xl" />
                  <span><small>اختيار مقترح</small><strong>{suggestedProduct.name}</strong><b>{formatPrice(currentPrice(suggestedProduct))}</b></span>
                  <ArrowLeft />
                </button>
              )}
            </div>
          </section>
        )}

        {bestSellers.length > 0 && (
          <section className="catalog-best-sellers py-9 sm:py-12" aria-labelledby="best-sellers-title">
            <div className="shell mb-5 flex items-end justify-between gap-4">
              <div><h2 id="best-sellers-title" className="text-2xl font-black tracking-tight sm:text-3xl">الأكثر مبيعاً</h2><p className="mt-1 text-sm text-muted-foreground">اختيارات الزبائن المفضلة</p></div>
              {bestSellers.length > 1 && <div className="flex gap-2" dir="ltr"><Button size="icon" variant="outline" onClick={() => slide(-1)} aria-label="السابق"><ArrowLeft /></Button><Button size="icon" variant="outline" onClick={() => slide(1)} aria-label="التالي"><ArrowRight /></Button></div>}
            </div>
            <div ref={bestSellerRail} className={`no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-[max(1rem,calc((100vw-80rem)/2+2rem))] pb-4 ${bestSellers.length === 1 ? "justify-center" : ""}`}>
              {bestSellers.map((product, index) => <ProductCard key={product.id} product={product} style={theme === "menu" ? "horizontal" : theme === "fashion" ? "minimal" : "classic"} theme={theme} quantity={quantities[product.id] || 0} update={update} openDetails={openProduct} featured featuredIndex={index} />)}
            </div>
          </section>
        )}

        <section className={`catalog-menu-section shell ${bestSellers.length ? "pt-1" : "pt-7"}`}>
          <div className="catalog-category-row mb-6 flex items-center gap-3">
            <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-1">
              <Button variant={activeCategory === "all" ? "default" : "secondary"} aria-pressed={activeCategory === "all"} className="rounded-full" onClick={() => setActiveCategory("all")}>الكل</Button>
              {categories.map((category) => <Button key={category.id} variant={activeCategory === category.id ? "default" : "secondary"} aria-pressed={activeCategory === category.id} className="rounded-full" onClick={() => setActiveCategory(category.id)}>{category.name}</Button>)}
            </div>
            {theme === "default" && !horizontalCards && <div className="flex shrink-0 rounded-xl border bg-card p-1" aria-label="عدد الأعمدة">
              <button onClick={() => chooseColumns(1)} className={`grid size-9 place-items-center rounded-lg transition-colors ${columns === 1 ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`} aria-label="عمود واحد" aria-pressed={columns === 1}><Rows2 className="size-4" /></button>
              <button onClick={() => chooseColumns(2)} className={`grid size-9 place-items-center rounded-lg transition-colors ${columns === 2 ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`} aria-label="عمودان" aria-pressed={columns === 2}><Grid2X2 className="size-4" /></button>
            </div>}
          </div>

          {!visibleProducts.length ? (
            <div className="rounded-2xl border border-dashed bg-card py-20 text-center"><ShoppingBag className="mx-auto mb-4 size-8 text-muted-foreground/40" /><p className="font-bold">ماكو منتجات بهالقسم حالياً</p><p className="mt-1 text-sm text-muted-foreground">جرّب قسم ثاني</p></div>
          ) : (
            <div className={`catalog-products-grid catalog-products-${theme} catalog-product-count-${Math.min(visibleProducts.length, 4)} catalog-columns-${columns} grid ${
              theme === "menu"
                ? "mx-auto max-w-4xl grid-cols-1"
                : theme === "fashion"
                  ? "grid-cols-2"
                  : horizontalCards
                    ? "catalog-horizontal-grid mx-auto max-w-3xl grid-cols-1"
                    : columns === 1
                      ? "mx-auto max-w-2xl grid-cols-1"
                      : "grid-cols-2"
            }`}>
              {visibleProducts.map((product) => <ProductCard key={product.id} product={product} style={seller.cardStyle} theme={theme} quantity={quantities[product.id] || 0} update={update} openDetails={openProduct} />)}
            </div>
          )}
        </section>
      </main>

      {itemCount > 0 && <button onClick={() => setCartOpen(true)} className={`catalog-floating-cart catalog-floating-cart-${theme} fixed inset-x-4 bottom-4 z-40 mx-auto flex h-14 max-w-md items-center justify-between bg-primary px-5 font-bold text-primary-foreground transition-transform duration-150 active:scale-[.98] sm:hidden`} aria-label="فتح سلة الطلب">
        <span className="flex items-center gap-2"><ShoppingBag className="size-5" /> السلة {itemCount > 0 && <span className="grid size-6 place-items-center rounded-full bg-primary-foreground text-xs text-primary">{itemCount}</span>}</span>
        <span>{formatPrice(total)}</span>
      </button>}

      <Sheet open={cartOpen && itemCount > 0} onOpenChange={setCartOpen}>
        <SheetContent side="left" className={`catalog-cart-sheet catalog-cart-sheet-${theme}`}>
          <SheetHeader><SheetTitle>سلة الطلب</SheetTitle><SheetDescription>{itemCount ? `${itemCount} قطعة جاهزة للإرسال` : "أضف المنتجات التي تريدها"}</SheetDescription></SheetHeader>
          {!cart.length ? (
            <div className="grid flex-1 place-items-center text-center"><div><span className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-muted text-muted-foreground"><ShoppingBag className="size-7" /></span><p className="font-bold">السلة فارغة</p><p className="mt-1 text-sm text-muted-foreground">اختار شي يعجبك ونضيفه هنا</p></div></div>
          ) : (
            <>
              <div className="my-6 flex-1 space-y-3 overflow-y-auto pe-1">
                {cart.map((product) => {
                  const choice = choices[product.id];
                  const image = product.imageUrls[choice?.imageIndex || 0] || product.imageUrl;
                  return (
                  <div className="flex items-center gap-3 rounded-xl border p-3" key={product.id}>
                    {image && <img src={image} alt="" className="size-12 shrink-0 rounded-lg border object-cover" />}
                    <div className="min-w-0 flex-1"><p className="truncate font-bold">{product.name}</p>{choice?.size && <p className="text-xs font-semibold text-primary">المقاس: {choice.size}</p>}<p className="text-sm text-muted-foreground">{formatPrice(currentPrice(product) * quantities[product.id])}</p></div>
                    <div className="flex items-center gap-2"><Button size="icon" variant="secondary" className="size-8" onClick={() => update(product.id, -1)} aria-label="تقليل"><Minus /></Button><span className="w-5 text-center font-bold">{quantities[product.id]}</span><Button size="icon" variant="secondary" className="size-8" disabled={atStockLimit(product, quantities[product.id])} onClick={() => update(product.id, 1)} aria-label="زيادة"><Plus /></Button></div>
                    <Button size="icon" variant="ghost" className="size-8 text-red-600" onClick={() => setQuantities((value) => ({ ...value, [product.id]: 0 }))} aria-label="حذف"><Trash2 /></Button>
                  </div>
                )})}
                <div className="grid gap-3 border-t pt-5">
                  <div className="field-group"><Label htmlFor="customer-name">الاسم *</Label><Input id="customer-name" required maxLength={80} value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} placeholder="اكتب اسمك" /></div>
                  <div className="field-group"><Label htmlFor="customer-phone">رقم الموبايل *</Label><Input id="customer-phone" required inputMode="tel" dir="ltr" maxLength={20} value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} placeholder="07XX XXX XXXX" /></div>
                  <div className="field-group"><Label htmlFor="customer-area">العنوان *</Label><Input id="customer-area" required maxLength={120} value={customer.area} onChange={(e) => setCustomer({ ...customer, area: e.target.value })} placeholder="مثلاً: المنصور، شارع 14" /></div>
                  <div className="field-group"><Label htmlFor="customer-landmark">أقرب نقطة دالة</Label><Input id="customer-landmark" maxLength={160} value={customer.landmark} onChange={(e) => setCustomer({ ...customer, landmark: e.target.value })} placeholder="مثلاً: قرب المجمع" /></div>
                </div>
              </div>
              <div className="-mx-5 -mb-5 border-t bg-card p-5"><div className="mb-4 flex items-center justify-between"><span className="text-muted-foreground">المجموع</span><strong className="text-xl">{formatPrice(total)}</strong></div>{orderError && <p className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-400/10 dark:text-red-300">{orderError}</p>}<Button className="w-full" size="lg" disabled={submittingOrder || customer.name.trim().length < 2 || customer.phone.replace(/\D/g, "").length < 10 || customer.area.trim().length < 2} onClick={openWhatsApp}>{submittingOrder ? <LoaderCircle className="animate-spin" /> : <MessageCircleMore />} {submittingOrder ? "جاري إنشاء الطلب…" : "اطلب عبر واتساب"}</Button></div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog
        open={Boolean(selectedProduct)}
        onOpenChange={(open) => !open && setSelectedProduct(null)}
      >
        {selectedProduct && (
          <DialogContent className={`product-dialog product-dialog-${theme} max-w-3xl overflow-y-auto p-0`}>
            <div className="product-dialog-layout grid md:grid-cols-[1.05fr_.95fr]">
              <ProductGallery product={selectedProduct} active={selectedImage} onChange={chooseImage} />
              <div className="product-dialog-copy flex min-h-80 flex-col p-6 sm:p-8">
                <DialogHeader>
                  <span className="product-dialog-label mb-2 flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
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
                  {selectedProduct.trackStock && selectedProduct.isAvailable && <p className={`mt-2 text-xs font-semibold ${selectedProduct.stock <= 5 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}>{selectedProduct.stock <= 5 ? `باقي ${selectedProduct.stock} فقط` : `${selectedProduct.stock} قطعة متوفرة`}</p>}
                  {selectedProduct.sizes.length > 0 && (
                    <div className="mt-5">
                      <p className="mb-2 text-sm font-bold">اختار المقاس</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedProduct.sizes.map((size) => <button key={size} onClick={() => chooseSize(size)} className={`min-w-12 rounded-xl border px-3 py-2 text-sm font-bold transition-[border-color,background-color,color,transform] duration-150 active:scale-95 ${selectedSize === size ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50"}`} aria-pressed={selectedSize === size}>{size}</button>)}
                      </div>
                    </div>
                  )}
                  <div className="mt-5">
                    {!quantities[selectedProduct.id] ? (
                      <Button
                        className="h-12 w-full"
                        disabled={!selectedProduct.isAvailable || (selectedProduct.sizes.length > 0 && !selectedSize)}
                        onClick={() => {
                          setChoices((current) => ({ ...current, [selectedProduct.id]: { size: selectedSize, imageIndex: selectedImage } }));
                          update(selectedProduct.id, 1, true);
                        }}
                      >
                        <Plus />
                        إضافة إلى السلة
                      </Button>
                    ) : (
                      <div className="flex h-12 items-center justify-between rounded-xl bg-primary text-primary-foreground">
                        <button className="grid h-full w-14 place-items-center active:scale-95" onClick={() => update(selectedProduct.id, -1)} aria-label="تقليل"><Minus /></button>
                        <strong>{quantities[selectedProduct.id]}</strong>
                        <button disabled={atStockLimit(selectedProduct, quantities[selectedProduct.id])} className="grid h-full w-14 place-items-center active:scale-95 disabled:opacity-40" onClick={() => update(selectedProduct.id, 1)} aria-label="زيادة"><Plus /></button>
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
