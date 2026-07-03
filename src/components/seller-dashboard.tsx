/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ImageIcon,
  Link2,
  LogOut,
  MessageCircleMore,
  MoreHorizontal,
  Package,
  PackageCheck,
  PackageX,
  Pencil,
  Plus,
  QrCode,
  Settings2,
  Sparkles,
  Shapes,
  Store,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { sellerLogout } from "@/app/(auth)/actions";
import { deleteCategory, deleteProduct, saveCategory, saveProduct, toggleProduct, updateStore } from "@/app/seller/actions";
import { categorySchema, productSchema, storeSchema, type CategoryInput, type CategoryOutput, type ProductInput, type ProductOutput, type StoreInput, type StoreOutput } from "@/lib/validation";
import { canOrder } from "@/lib/inventory";
import { contrastText, formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { MultiUploadField, UploadField } from "@/components/upload-field";

type Category = { id: string; name: string; sortOrder: number };
type Product = {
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
  sortOrder: number;
  categoryId: string | null;
  category: { name: string } | null;
};
type SellerData = {
  name: string;
  slug: string;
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
  isActive: boolean;
  status: "trial" | "active" | "expired" | "suspended";
};

function FieldError({ message }: { message?: string }) {
  return message ? <p className="field-error">{message}</p> : null;
}

function EmptyState({ icon: Icon, title, text, action }: { icon: typeof Package; title: string; text: string; action?: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed py-14 text-center"><span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground"><Icon className="size-6" /></span><p className="font-bold">{title}</p><p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>{action && <div className="mt-5">{action}</div>}</div>;
}

function ProductDialog({ product, categories, trigger }: { product?: Product; categories: Category[]; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [offerEnabled, setOfferEnabled] = useState(Boolean(product?.offerPrice && product.offerPrice > 0));
  const [sizesText, setSizesText] = useState(product?.sizes.join(", ") || "");
  const [pending, startTransition] = useTransition();
  const form = useForm<ProductInput, unknown, ProductOutput>({
    resolver: zodResolver(productSchema),
    values: {
      id: product?.id,
      name: product?.name || "",
      description: product?.description || "",
      price: product?.price ?? 0,
      offerPrice: product?.offerPrice && product.offerPrice > 0 ? product.offerPrice : "",
      imageUrl: product?.imageUrl || "",
      imageUrls: product?.imageUrls.length ? product.imageUrls : product?.imageUrl ? [product.imageUrl] : [],
      sizes: product?.sizes || [],
      categoryId: product?.categoryId || "",
      sortOrder: product?.sortOrder ?? 0,
      isAvailable: product?.isAvailable ?? true,
      trackStock: product?.trackStock ?? false,
      stock: product?.stock ?? 0,
      isBestSeller: product?.isBestSeller ?? false,
    },
  });
  const isAvailable = useWatch({ control: form.control, name: "isAvailable" });
  const trackStock = useWatch({ control: form.control, name: "trackStock" });
  const isBestSeller = useWatch({ control: form.control, name: "isBestSeller" });
  const imageUrls = useWatch({ control: form.control, name: "imageUrls" }) || [];

  const submit = form.handleSubmit((values) => startTransition(async () => {
    const result = await saveProduct({
      ...values,
      sizes: sizesText.split(/[,،]/).map((size) => size.trim()).filter(Boolean),
      offerPrice: offerEnabled ? values.offerPrice : null,
    });
    if (result.error) return setError(result.error);
    setOpen(false);
  }));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setOfferEnabled(Boolean(product?.offerPrice && product.offerPrice > 0));
          setSizesText(product?.sizes.join(", ") || "");
        }
      }}
    >
      <span className="contents" onClick={() => setOpen(true)}>{trigger}</span>
      <DialogContent>
        <DialogHeader><DialogTitle>{product ? "تعديل المنتج" : "إضافة منتج"}</DialogTitle><DialogDescription>خلّي المعلومات مختصرة وواضحة لزبائن الموبايل.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="field-group"><Label htmlFor={`product-name-${product?.id || "new"}`}>اسم المنتج</Label><Input id={`product-name-${product?.id || "new"}`} {...form.register("name")} /><FieldError message={form.formState.errors.name?.message} /></div>
          <div className="field-group"><Label>الوصف</Label><Textarea placeholder="وصف مختصر اختياري" {...form.register("description")} /></div>
          <div className="field-group"><Label>السعر (د.ع)</Label><Input type="number" min="0" dir="ltr" {...form.register("price")} /><FieldError message={form.formState.errors.price?.message} /></div>
          <label className="rounded-xl border p-3.5">
            <span className="flex items-center justify-between">
              <span><span className="block text-sm font-semibold">عرض خاص</span><span className="text-xs text-muted-foreground">مطفّي افتراضياً، فعّله فقط عند وجود خصم</span></span>
              <Switch
                checked={offerEnabled}
                onCheckedChange={(enabled) => {
                  setOfferEnabled(enabled);
                  if (!enabled) form.setValue("offerPrice", "");
                }}
              />
            </span>
            {offerEnabled && <span className="mt-3 block"><Label>سعر العرض</Label><Input className="mt-2" type="number" min="1" dir="ltr" placeholder="مثلاً ١٠٠٠٠" {...form.register("offerPrice")} /><FieldError message={form.formState.errors.offerPrice?.message} /></span>}
          </label>
          <div className="field-group"><Label>الترتيب</Label><Input type="number" min="0" dir="ltr" {...form.register("sortOrder")} /></div>
          <div className="field-group"><Label>القسم</Label><select className="h-11 rounded-xl border bg-background px-3 text-sm" {...form.register("categoryId")}><option value="">بدون قسم</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
          <div className="field-group"><Label>المقاسات</Label><Input value={sizesText} onChange={(event) => setSizesText(event.target.value)} placeholder="مثلاً: S, M, L, XL" dir="ltr" /><p className="text-xs text-muted-foreground">اختياري — افصل المقاسات بفاصلة.</p></div>
          <MultiUploadField value={imageUrls} onChange={value => form.setValue("imageUrls", value, { shouldValidate: true })} />
          <label className="flex items-center justify-between rounded-xl border p-3.5"><span><span className="block text-sm font-semibold">متوفر</span><span className="text-xs text-muted-foreground">الزبون يكدر يضيفه للسلة</span></span><Switch checked={Boolean(isAvailable)} onCheckedChange={(value) => form.setValue("isAvailable", value)} /></label>
          <div className={`rounded-xl border p-3.5 transition-colors duration-200 ${trackStock ? "border-primary/40 bg-primary/5" : ""}`}>
            <label className="flex items-center justify-between">
              <span><span className="block text-sm font-semibold">تتبّع المخزون</span><span className="text-xs text-muted-foreground">حدد عدد القطع المتوفرة لهذا المنتج</span></span>
              <Switch checked={Boolean(trackStock)} onCheckedChange={(value) => form.setValue("trackStock", value)} />
            </label>
            {Boolean(trackStock) && <div className="mt-3 border-t pt-3"><Label htmlFor={`product-stock-${product?.id || "new"}`}>الكمية المتوفرة</Label><Input id={`product-stock-${product?.id || "new"}`} className="mt-2" type="number" min="0" dir="ltr" {...form.register("stock")} /><FieldError message={form.formState.errors.stock?.message} /><p className="mt-1.5 text-xs text-muted-foreground">عند وصولها للصفر يظهر المنتج نافد ولا ينضاف للسلة.</p></div>}
          </div>
          <label className="flex items-center justify-between rounded-xl border p-3.5"><span><span className="block text-sm font-semibold">من الأكثر مبيعاً</span><span className="text-xs text-muted-foreground">يظهر بشريط مميز أعلى الكاتالوج</span></span><Switch checked={Boolean(isBestSeller)} onCheckedChange={(value) => form.setValue("isBestSeller", value)} /></label>
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-400/10 dark:text-red-300">{error}</p>}
          <DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>إلغاء</Button><Button type="submit" disabled={pending}>{pending ? "جاري الحفظ…" : "حفظ المنتج"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CategoryDialog({ category, trigger }: { category?: Category; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const form = useForm<CategoryInput, unknown, CategoryOutput>({
    resolver: zodResolver(categorySchema),
    values: { id: category?.id, name: category?.name || "", sortOrder: category?.sortOrder ?? 0 },
  });
  const submit = form.handleSubmit((values) => startTransition(async () => {
    const result = await saveCategory(values);
    if (result.error) return setError(result.error);
    setOpen(false);
  }));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{category ? "تعديل القسم" : "إضافة قسم"}</DialogTitle><DialogDescription>الأقسام تساعد الزبون يلقى طلبه بسرعة.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="field-group"><Label>اسم القسم</Label><Input {...form.register("name")} /><FieldError message={form.formState.errors.name?.message} /></div>
          <div className="field-group"><Label>الترتيب</Label><Input type="number" min="0" dir="ltr" {...form.register("sortOrder")} /></div>
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-400/10 dark:text-red-300">{error}</p>}
          <DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>إلغاء</Button><Button type="submit" disabled={pending}>{pending ? "جاري الحفظ…" : "حفظ القسم"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ kind, name, onDelete, trigger }: { kind: string; name: string; onDelete: () => Promise<unknown>; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>حذف {kind}؟</DialogTitle><DialogDescription>راح ينحذف “{name}” نهائياً وما تگدر ترجع العملية.</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button><Button variant="destructive" disabled={pending} onClick={() => startTransition(async () => { await onDelete(); setOpen(false); })}><Trash2 /> {pending ? "جاري الحذف…" : "حذف"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CardStylePreview({ style, product }: { style: "classic" | "minimal" | "horizontal"; product?: Product }) {
  const image = product?.imageUrl;
  const media = image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center bg-muted text-muted-foreground/50"><ImageIcon /></span>;
  const price = formatPrice(product?.offerPrice && product.offerPrice > 0 ? product.offerPrice : product?.price ?? 15000);
  if (style === "minimal") return <div className="overflow-hidden rounded-xl border bg-card shadow-sm"><div className="aspect-[4/3]">{media}</div><p className="px-3 py-2 text-sm font-black text-primary">{price}</p></div>;
  if (style === "horizontal") return <div className="grid grid-cols-[5.5rem_1fr] overflow-hidden rounded-xl border bg-card shadow-sm"><div className="min-h-32">{media}</div><div className="flex min-w-0 flex-col p-2.5"><p className="truncate text-sm font-bold">{product?.name || "اسم المنتج"}</p><p className="mt-1 line-clamp-2 text-[10px] leading-4 text-muted-foreground">{product?.description || "وصف قصير وواضح للمنتج"}</p><p className="mt-auto text-xs font-black text-primary">{price}</p><span className="mt-1.5 rounded-lg bg-muted py-1 text-center text-[10px] font-bold">إضافة</span></div></div>;
  return <div className="overflow-hidden rounded-xl border bg-card shadow-sm"><div className="aspect-[4/3]">{media}</div><div className="p-3"><p className="truncate text-sm font-bold">{product?.name || "اسم المنتج"}</p><p className="mt-1 truncate text-[10px] text-muted-foreground">{product?.description || "وصف المنتج"}</p><p className="mt-2 text-xs font-black text-primary">{price}</p><span className="mt-2 block rounded-lg bg-muted py-1 text-center text-[10px] font-bold">إضافة</span></div></div>;
}

function StoreForm({ seller, previewProduct }: { seller: SellerData; previewProduct?: Product }) {
  const [result, setResult] = useState("");
  const [pending, startTransition] = useTransition();
  const form = useForm<StoreInput, unknown, StoreOutput>({
    resolver: zodResolver(storeSchema),
    values: {
      name: seller.name,
      description: seller.description || "",
      whatsappPhone: seller.whatsappPhone,
      logoUrl: seller.logoUrl || "",
      bannerUrl: seller.bannerUrl || "",
      bannerType: seller.bannerType === "text" ? "text" : "image",
      bannerText: seller.bannerText || "",
      bannerEmoji: seller.bannerEmoji || "",
      bannerColor: seller.bannerColor || "#18181b",
      catalogTheme: (["fashion", "menu"].includes(seller.catalogTheme) ? seller.catalogTheme : "default") as "default" | "fashion" | "menu",
      cardStyle: (seller.cardStyle === "editorial" ? "minimal" : seller.cardStyle === "compact" ? "horizontal" : seller.cardStyle) as "classic" | "minimal" | "horizontal",
      primaryColor: seller.primaryColor || "#2557d6",
      isActive: seller.isActive,
    },
  });
  const primaryColor = useWatch({ control: form.control, name: "primaryColor" });
  const isActive = useWatch({ control: form.control, name: "isActive" });
  const logoUrl = useWatch({ control: form.control, name: "logoUrl" });
  const bannerUrl = useWatch({ control: form.control, name: "bannerUrl" });
  const bannerType = useWatch({ control: form.control, name: "bannerType" });
  const bannerText = useWatch({ control: form.control, name: "bannerText" });
  const bannerEmoji = useWatch({ control: form.control, name: "bannerEmoji" });
  const bannerColor = useWatch({ control: form.control, name: "bannerColor" });
  const storeName = useWatch({ control: form.control, name: "name" });
  const catalogTheme = useWatch({ control: form.control, name: "catalogTheme" });
  const cardStyle = useWatch({ control: form.control, name: "cardStyle" });
  const bannerPresets = [
    { text: `هلا بيكم بـ ${storeName || seller.name}`, emoji: "👋", color: "#0f766e" },
    { text: "دلّل روحك، والباقي علينا", emoji: "🛍️", color: "#9f1239" },
    { text: "الجديد عدنا غير شكل", emoji: "🔥", color: "#1d4ed8" },
  ];
  return (
    <Card>
      <CardHeader><CardTitle>معلومات المتجر</CardTitle><CardDescription>هاي المعلومات تظهر بأعلى الكاتالوج العام.</CardDescription></CardHeader>
      <CardContent>
        <form className="grid gap-5" onSubmit={form.handleSubmit((values) => startTransition(async () => {
          const response = await updateStore(values);
          setResult(response.error || "تم الحفظ");
        }))}>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="field-group"><Label>اسم المتجر</Label><Input {...form.register("name")} /><FieldError message={form.formState.errors.name?.message} /></div>
            <div className="field-group"><Label>رقم واتساب</Label><Input dir="ltr" {...form.register("whatsappPhone")} /><FieldError message={form.formState.errors.whatsappPhone?.message} /></div>
          </div>
          <div className="field-group"><Label>الوصف</Label><Textarea {...form.register("description")} /></div>
          <div className="grid gap-5 md:grid-cols-[1fr_160px]">
            <UploadField label="شعار المتجر" value={logoUrl} onChange={value => form.setValue("logoUrl", value, { shouldValidate: true })} />
            <div className="field-group"><Label>اللون الرئيسي</Label><div className="flex gap-2"><Input type="color" className="w-14 p-1" value={String(primaryColor)} onChange={(event) => form.setValue("primaryColor", event.target.value)} /><Input dir="ltr" {...form.register("primaryColor")} /></div></div>
          </div>
          <fieldset className="field-group">
            <legend className="text-sm font-medium">ثيم الكاتالوج</legend>
            <p className="mb-2 text-sm text-muted-foreground">اختار الهوية، وبعدها خصص اللون والبانر وشكل المنتجات مثل ما تريد.</p>
            <div className="theme-picker-grid grid md:grid-cols-3">
              {([
                ["default", "الافتراضي", "مرتب وواضح لكل أنواع المتاجر", Store],
                ["fashion", "فاشن مثل SHEIN", "صور طويلة، عروض ومفضلة وتسوق سريع", Sparkles],
                ["menu", "منيو مطعم وكافيه", "أصناف واضحة وأسعار سهلة للطلب", UtensilsCrossed],
              ] as const).map(([value, title, text, Icon]) => (
                <label
                  key={value}
                  className={`theme-choice theme-choice-${value} ${catalogTheme === value ? "theme-choice-active" : ""}`}
                >
                  <input
                    type="radio"
                    value={value}
                    className="sr-only"
                    {...form.register("catalogTheme", {
                      onChange: () => form.setValue("cardStyle", value === "menu" ? "horizontal" : value === "fashion" ? "minimal" : "classic"),
                    })}
                  />
                  <span className="theme-choice-preview">
                    <span className="theme-choice-logo"><Icon /></span>
                    <span className="theme-choice-lines"><i /><i /><i /></span>
                  </span>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="field-group rounded-2xl border p-4 sm:p-5">
            <legend className="px-2 text-sm font-bold">بانر الكاتالوج</legend>
            <div className="grid grid-cols-2 gap-2">
              {([["image", "صورة"], ["text", "نص مميز"]] as const).map(([value, label]) => (
                <label key={value} className={`cursor-pointer rounded-xl border px-4 py-3 text-center text-sm font-bold transition-[border-color,background-color,transform] duration-200 active:scale-[.98] ${bannerType === value ? "border-primary bg-primary/10 text-primary ring-1 ring-primary" : "bg-card hover:bg-muted/60"}`}>
                  <input type="radio" value={value} className="sr-only" {...form.register("bannerType")} />
                  {label}
                </label>
              ))}
            </div>
            {bannerType === "image" ? (
              <div className="mt-4">
                <UploadField label="صورة البانر" value={bannerUrl} onChange={value => form.setValue("bannerUrl", value, { shouldValidate: true })} />
              </div>
            ) : (
              <div className="mt-4 grid gap-4">
                <div>
                  <Label>خيارات جاهزة</Label>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {bannerPresets.map((preset) => (
                      <button
                        type="button"
                        key={preset.text}
                        className="rounded-xl border bg-card p-3 text-start text-sm font-bold transition-[border-color,transform] duration-200 hover:border-primary active:scale-[.98]"
                        onClick={() => {
                          form.setValue("bannerText", preset.text);
                          form.setValue("bannerEmoji", preset.emoji);
                          form.setValue("bannerColor", preset.color);
                        }}
                      >
                        <span className="mb-2 block text-xl">{preset.emoji}</span>
                        {preset.text}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-[1fr_110px_150px]">
                  <div className="field-group"><Label>النص</Label><Input maxLength={100} {...form.register("bannerText")} /></div>
                  <div className="field-group"><Label>الإيموجي</Label><Input className="text-center text-xl" maxLength={8} {...form.register("bannerEmoji")} /></div>
                  <div className="field-group"><Label>لون الخلفية</Label><div className="flex gap-2"><Input type="color" className="w-14 p-1" value={String(bannerColor)} onChange={(event) => form.setValue("bannerColor", event.target.value)} /><Input dir="ltr" {...form.register("bannerColor")} /></div></div>
                </div>
                <div
                  className="relative isolate overflow-hidden rounded-2xl px-6 py-10"
                  style={{ backgroundColor: String(bannerColor), color: contrastText(String(bannerColor)) }}
                >
                  <span className="absolute -end-6 -top-8 text-8xl opacity-15" aria-hidden>{bannerEmoji || "✨"}</span>
                  <p className="relative max-w-xl text-2xl font-black leading-tight">{bannerText || `هلا بيكم بـ ${storeName || seller.name}`}</p>
                  <span className="relative mt-3 block text-4xl" aria-hidden>{bannerEmoji || "✨"}</span>
                </div>
              </div>
            )}
          </fieldset>
          <fieldset className="field-group">
            <legend className="text-sm font-medium">شكل بطاقة المنتج</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {([
                ["classic", "كلاسيكي", "الشكل الافتراضي الكامل"],
                ["minimal", "صورة وسعر", "أبسط شكل للتصفح السريع"],
                ["horizontal", "أفقي", "الصورة يمين وكل التفاصيل بجانبها"],
              ] as const).map(([value, title, text]) => (
                <label key={value} className={`cursor-pointer rounded-2xl border p-3 transition-[border-color,background-color,transform] duration-200 active:scale-[.98] ${cardStyle === value ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted/60"}`}>
                  <input type="radio" value={value} className="sr-only" {...form.register("cardStyle")} />
                  <CardStylePreview style={value} product={previewProduct} />
                  <span className="mt-3 block font-bold">{title}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{text}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center justify-between rounded-xl border p-4"><span><span className="block font-semibold">المتجر العام مفعّل</span><span className="text-sm text-muted-foreground">عطّله حتى تظهر رسالة المتجر غير متاح</span></span><Switch checked={Boolean(isActive)} onCheckedChange={(value) => form.setValue("isActive", value)} /></label>
          {result && <p className={`rounded-xl p-3 text-sm ${result === "تم الحفظ" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300"}`}>{result}</p>}
          <Button className="w-fit" disabled={pending}>{pending ? "جاري الحفظ…" : "حفظ التغييرات"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function StoreLink({ url, seller }: { url: string; seller: SellerData }) {
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [a4Open, setA4Open] = useState(false);
  const orderUrl = `${url}?welcome=1`;
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(orderUrl, { width: 960, margin: 2, errorCorrectionLevel: "H", color: { dark: "#111318", light: "#ffffff" } }).then((value) => active && setQr(value));
    return () => { active = false; };
  }, [orderUrl]);
  const copy = async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  return (
    <>
      <Card className="overflow-hidden">
        <div className="grid lg:grid-cols-[1fr_220px]">
          <div className="p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Link2 /></span><div><p className="font-bold">رابط الكاتالوج العام</p><p className="text-sm text-muted-foreground">شاركه بأي مكان يوصل منه الزبائن إلك.</p></div></div>
            <div dir="ltr" className="truncate rounded-xl bg-muted px-4 py-3 text-sm font-medium">{url}</div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? "تم النسخ" : "نسخ الرابط"}</Button>
              <Button variant="outline" asChild><Link href={url} target="_blank"><ExternalLink /> معاينة</Link></Button>
              <Button variant="outline" asChild><a href={`https://wa.me/?text=${encodeURIComponent(`شوفوا منتجاتنا واطلبوا مباشرة:\n${url}`)}`} target="_blank" rel="noreferrer"><MessageCircleMore /> مشاركة بواتساب</a></Button>
            </div>
          </div>
          <div className="flex items-center justify-center border-t bg-background p-5 lg:border-s lg:border-t-0">
            {qr ? <div className="text-center"><img src={qr} alt="رمز QR للكاتالوج" className="mx-auto size-32 rounded-lg" /><div className="mt-2 flex flex-wrap justify-center gap-1"><Button variant="ghost" size="sm" asChild><a href={qr} download={`${seller.slug}-order-qr.png`}><Download /> تنزيل QR</a></Button><Button variant="ghost" size="sm" onClick={() => setA4Open(true)}><QrCode /> ورقة A4</Button></div></div> : <QrCode className="size-12 animate-pulse text-zinc-300" />}
          </div>
        </div>
      </Card>
      <Dialog open={a4Open} onOpenChange={setA4Open}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>بطاقة شكر للطلبات بحجم A4</DialogTitle>
            <DialogDescription>اطبعها مباشرة أو اختار “حفظ كملف PDF” من نافذة الطباعة.</DialogDescription>
          </DialogHeader>
          <div className="mx-auto w-full max-w-md overflow-hidden rounded-xl bg-zinc-100 p-3">
            <div className="order-qr-print-sheet" style={{ "--print-accent": seller.primaryColor || "#2557d6" } as React.CSSProperties}>
              <div className="order-qr-brand">
                {seller.logoUrl ? <img src={seller.logoUrl} alt="" /> : <span><Store /></span>}
                <strong>{seller.name}</strong>
              </div>
              <div className="order-qr-message">
                <small>شكراً لاختياركم لنا</small>
                <h2>طلبكم أسعدنا</h2>
                <p>امسحوا الرمز لزيارة الكاتالوج واكتشاف اختيار مقترح لكم.</p>
              </div>
              {qr && <img className="order-qr-code" src={qr} alt="رمز QR لزيارة الكاتالوج" />}
              <p className="order-qr-hint">وجّه كاميرا الموبايل نحو الرمز</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setA4Open(false)}>إغلاق</Button>
            <Button onClick={() => window.print()}><Download /> تحميل أو طباعة A4</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function SellerDashboard({ seller, products, categories, publicUrl }: { seller: SellerData; products: Product[]; categories: Category[]; publicUrl: string }) {
  const active = products.filter(canOrder).length;
  const stats = [
    ["كل المنتجات", products.length, Package],
    ["المتوفرة", active, PackageCheck],
    ["غير المتوفرة", products.length - active, PackageX],
  ] as const;

  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
        <div className="shell flex h-18 items-center justify-between">
          <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary text-white"><Store className="size-5" /></span><div><p className="font-bold leading-5">{seller.name}</p><p className="text-xs text-muted-foreground">لوحة البائع</p></div></div>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="hidden sm:inline-flex" asChild><Link href={`/s/${seller.slug}`} target="_blank"><ExternalLink /> الكاتالوج العام</Link></Button>
            <form action={sellerLogout}><Button variant="ghost" size="icon" aria-label="Log out"><LogOut /></Button></form>
          </div>
        </div>
      </header>

      <main className="shell py-7 sm:py-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><div className="mb-2 flex items-center gap-2"><Badge variant={seller.status === "active" ? "success" : seller.status === "trial" ? "warning" : "destructive"}>{seller.status}</Badge>{!seller.isActive && <Badge variant="secondary">المتجر متوقف</Badge>}</div><h1 className="text-3xl font-bold tracking-tight">هلا بيك.</h1><p className="mt-1 text-muted-foreground">خلّي كاتالوجك دقيق وجاهز للمشاركة.</p></div>
          <ProductDialog categories={categories} trigger={<Button><Plus /> إضافة منتج</Button>} />
        </div>

        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          {stats.map(([label, value, Icon]) => <Card key={label}><CardContent className="flex items-center justify-between p-5"><div><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-3xl font-bold">{value}</p></div><span className="grid size-11 place-items-center rounded-xl bg-muted text-muted-foreground"><Icon className="size-5" /></span></CardContent></Card>)}
        </div>
        <div className="mb-7"><StoreLink url={publicUrl} seller={seller} /></div>

        <Tabs defaultValue="products">
          <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
            <TabsTrigger value="products"><Package /> المنتجات</TabsTrigger>
            <TabsTrigger value="categories"><Shapes /> الأقسام</TabsTrigger>
            <TabsTrigger value="store"><Settings2 /> إعدادات المتجر</TabsTrigger>
          </TabsList>

          <TabsContent value="products">
            <Card>
              <CardHeader className="flex-row items-center justify-between"><div><CardTitle>المنتجات</CardTitle><CardDescription>الأسعار والتوفر تتحدث مباشرة بالكاتالوج العام.</CardDescription></div><ProductDialog categories={categories} trigger={<Button size="sm"><Plus /> إضافة</Button>} /></CardHeader>
              <CardContent>
                {!products.length ? <EmptyState icon={Package} title="ماكو منتجات بعد" text="أضف أول منتج حتى تبدي تبني الكاتالوج." action={<ProductDialog categories={categories} trigger={<Button><Plus /> إضافة أول منتج</Button>} />} /> : (
                  <>
                    <div className="grid gap-3 md:hidden">
                      {products.map((product) => (
                        <div key={product.id} className="rounded-xl border p-4">
                          <div className="flex items-start gap-3">
                            {product.imageUrl ? <img src={product.imageUrl} alt="" className="size-14 rounded-xl border object-cover" /> : <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-muted text-zinc-400"><ImageIcon /></span>}
                            <div className="min-w-0 flex-1"><p className="truncate font-bold">{product.name}</p><p className="mt-1 text-sm text-muted-foreground">{product.category?.name || "بدون قسم"} · {formatPrice(product.price)}</p>{product.trackStock && <Badge variant={product.stock ? "secondary" : "destructive"} className="mt-2">{product.stock ? `${product.stock} قطعة` : "نفد المخزون"}</Badge>}</div>
                            <Switch checked={product.isAvailable} aria-label={`Toggle ${product.name}`} onCheckedChange={async (checked) => { await toggleProduct(product.id, checked); }} />
                          </div>
                          <div className="mt-4 grid grid-cols-2 gap-2">
                            <ProductDialog product={product} categories={categories} trigger={<Button variant="outline" size="sm"><Pencil /> تعديل</Button>} />
                            <DeleteDialog kind="منتج" name={product.name} onDelete={() => deleteProduct(product.id)} trigger={<Button variant="ghost" size="sm" className="text-red-600"><Trash2 /> حذف</Button>} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="hidden md:block">
                      <Table>
                        <TableHeader><TableRow><TableHead>المنتج</TableHead><TableHead>القسم</TableHead><TableHead>السعر</TableHead><TableHead>المخزون</TableHead><TableHead>متوفر</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
                        <TableBody>
                          {products.map((product) => (
                            <TableRow key={product.id}>
                              <TableCell><div className="flex min-w-52 items-center gap-3">{product.imageUrl ? /* User-provided image hosts are unrestricted in this MVP. */ <img src={product.imageUrl} alt="" className="size-11 rounded-lg border object-cover" /> : <span className="grid size-11 place-items-center rounded-lg bg-muted text-zinc-400"><ImageIcon /></span>}<div><p className="font-bold">{product.name}</p>{product.description && <p className="max-w-64 truncate text-xs text-muted-foreground">{product.description}</p>}</div></div></TableCell>
                              <TableCell>{product.category?.name || "-"}</TableCell>
                              <TableCell className="whitespace-nowrap font-semibold">{formatPrice(product.price)}</TableCell>
                              <TableCell>{product.trackStock ? <Badge variant={product.stock ? "secondary" : "destructive"}>{product.stock ? `${product.stock} قطعة` : "نفد"}</Badge> : <span className="text-sm text-muted-foreground">غير محدود</span>}</TableCell>
                              <TableCell><Switch checked={product.isAvailable} aria-label={`Toggle ${product.name}`} onCheckedChange={async (checked) => { await toggleProduct(product.id, checked); }} /></TableCell>
                              <TableCell>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal /></Button></DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <ProductDialog product={product} categories={categories} trigger={<DropdownMenuItem onSelect={(event) => event.preventDefault()}><Pencil /> تعديل</DropdownMenuItem>} />
                                    <DropdownMenuSeparator />
                                    <DeleteDialog kind="منتج" name={product.name} onDelete={() => deleteProduct(product.id)} trigger={<DropdownMenuItem className="text-red-600" onSelect={(event) => event.preventDefault()}><Trash2 /> حذف</DropdownMenuItem>} />
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="categories">
            <Card>
              <CardHeader className="flex-row items-center justify-between"><div><CardTitle>الأقسام</CardTitle><CardDescription>استخدم رقم ترتيب أقل حتى يظهر القسم أولاً.</CardDescription></div><CategoryDialog trigger={<Button size="sm"><Plus /> إضافة</Button>} /></CardHeader>
              <CardContent>
                {!categories.length ? <EmptyState icon={Shapes} title="ماكو أقسام بعد" text="الأقسام اختيارية، بس تفيد من يصير عندك عدة منتجات." action={<CategoryDialog trigger={<Button><Plus /> إضافة قسم</Button>} />} /> : (
                  <div className="divide-y rounded-xl border">
                    {categories.map((category) => <div key={category.id} className="flex items-center gap-3 p-4"><span className="grid size-9 place-items-center rounded-lg bg-muted text-sm font-bold">{category.sortOrder}</span><p className="flex-1 font-semibold">{category.name}</p><CategoryDialog category={category} trigger={<Button variant="ghost" size="icon"><Pencil /></Button>} /><DeleteDialog kind="category" name={category.name} onDelete={() => deleteCategory(category.id)} trigger={<Button variant="ghost" size="icon" className="text-red-600"><Trash2 /></Button>} /></div>)}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="store"><StoreForm seller={seller} previewProduct={products[0]} /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
