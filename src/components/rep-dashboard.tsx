"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  BookOpen,
  Copy,
  ExternalLink,
  FileImage,
  GraduationCap,
  Handshake,
  LogOut,
  MessageSquareText,
  Package,
  Pencil,
  Plus,
  ReceiptText,
  Store,
  Target,
  Trash2,
  UserPlus,
} from "lucide-react";
import { repLogout } from "@/app/(auth)/actions";
import {
  deleteRepProduct,
  saveRepProduct,
  saveRepSeller,
  uploadSellerReceipt,
} from "@/app/rep/actions";
import {
  productSchema,
  sellerSchema,
  type ProductInput,
  type ProductOutput,
  type SellerInput,
  type SellerOutput,
} from "@/lib/validation";
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { UploadField } from "@/components/upload-field";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  offerPrice: number | null;
  imageUrl: string | null;
  isAvailable: boolean;
  isBestSeller: boolean;
  sortOrder: number;
  categoryId: string | null;
};
type Seller = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  whatsappPhone: string;
  logoUrl: string | null;
  primaryColor: string | null;
  phone: string;
  isActive: boolean;
  subscriptionStatus: "trial" | "active" | "expired" | "suspended";
  paymentStatus: "unpaid" | "receipt_uploaded" | "verified" | "rejected";
  selectedPlan: "launch_3_months" | "six_months" | "renewal_6_months";
  pricePaid: number;
  receiptImageUrl: string | null;
  city: string | null;
  niche: string | null;
  instagramUrl: string | null;
  clientNotes: string | null;
  createdAt: string;
  commission: {
    amount: number;
    status: "pending" | "approved" | "paid" | "rejected";
  } | null;
  products: Product[];
};

const statusText: Record<string, string> = {
  unpaid: "غير مدفوع",
  receipt_uploaded: "بانتظار التحقق",
  verified: "موثّق",
  rejected: "مرفوض",
  pending: "معلّقة",
  trial: "ديمو 3 أيام",
  active: "فعّال 6 أشهر",
  expired: "منتهي",
  suspended: "موقوف",
  approved: "مستحقة",
  paid: "مدفوعة",
};
const badge = (status: string): "success" | "destructive" | "warning" =>
  status === "verified" ||
  status === "active" ||
  status === "paid"
    ? "success"
    : status === "rejected" || status === "expired" || status === "suspended"
      ? "destructive"
      : "warning";

function SellerDialog({
  seller,
  trigger,
}: {
  seller?: Seller;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const form = useForm<SellerInput, unknown, SellerOutput>({
    resolver: zodResolver(sellerSchema),
    values: {
      id: seller?.id,
      name: seller?.name || "",
      slug: seller?.slug || "",
      description: seller?.description || "",
      whatsappPhone: seller?.whatsappPhone || "",
      logoUrl: seller?.logoUrl || "",
      primaryColor: seller?.primaryColor || "#2557d6",
      phone: seller?.phone || "",
      password: "",
      status: "trial",
      isActive: false,
      monthlyFee: "",
      notes: "",
      repId: "",
      commissionAmount: 10000,
      selectedPlan: "six_months",
      pricePaid: seller?.pricePaid ?? 35000,
      city: seller?.city || "",
      niche: seller?.niche || "",
      instagramUrl: seller?.instagramUrl || "",
      clientNotes: seller?.clientNotes || "",
    },
  });
  const color = useWatch({ control: form.control, name: "primaryColor" });
  const logoUrl = useWatch({ control: form.control, name: "logoUrl" });
  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await saveRepSeller(values);
      if (result.error) return setError(result.error);
      setOpen(false);
      router.refresh();
    }),
  );
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{seller ? "تعديل العميل" : "إضافة عميل"}</DialogTitle>
          <DialogDescription>
            الدفع يرسل مباشرة إلى حساب الشركة، والمندوب لا يستلم أي مبلغ.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label>اسم المتجر</Label>
              <Input {...form.register("name")} />
            </div>
            <div className="field-group">
              <Label>الرابط العام</Label>
              <Input dir="ltr" {...form.register("slug")} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label>رقم دخول البائع</Label>
              <Input dir="ltr" {...form.register("phone")} />
            </div>
            <div className="field-group">
              <Label>رقم واتساب</Label>
              <Input dir="ltr" {...form.register("whatsappPhone")} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label>المدينة</Label>
              <Input {...form.register("city")} />
            </div>
            <div className="field-group">
              <Label>المجال</Label>
              <Input {...form.register("niche")} />
            </div>
          </div>
          <div className="field-group">
            <Label>رابط إنستغرام / الصفحة</Label>
            <Input dir="ltr" {...form.register("instagramUrl")} />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
            <span className="text-sm font-semibold">اشتراك ٦ أشهر</span>
            <strong className="text-primary">٣٥٬٠٠٠ د.ع</strong>
          </div>
          <div className="field-group">
            <Label>
              {seller ? "كلمة مرور جديدة (اختياري)" : "كلمة المرور"}
            </Label>
            <Input type="password" {...form.register("password")} />
          </div>
          <div className="field-group">
            <Label>ملاحظات العميل</Label>
            <Textarea {...form.register("clientNotes")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <UploadField
              label="شعار المتجر"
              value={logoUrl}
              onChange={(value) => form.setValue("logoUrl", value)}
            />
            <div className="field-group">
              <Label>لون المتجر</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  className="w-14 p-1"
                  value={String(color)}
                  onChange={(event) =>
                    form.setValue("primaryColor", event.target.value)
                  }
                />
                <Input dir="ltr" {...form.register("primaryColor")} />
              </div>
            </div>
          </div>
          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-400/10 dark:text-red-300">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              إلغاء
            </Button>
            <Button disabled={pending}>
              {pending ? "جاري الحفظ…" : "حفظ العميل"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReceiptDialog({ seller }: { seller: Seller }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(seller.receiptImageUrl || "");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <ReceiptText /> رفع الوصل
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>وصل دفع {seller.name}</DialogTitle>
            <DialogDescription>
              ارفع صورة الوصل بعد تحويل العميل مباشرة إلى حساب الشركة.
            </DialogDescription>
          </DialogHeader>
          <UploadField label="صورة الوصل" value={url} onChange={setUrl} />
          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-400/10 dark:text-red-300">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              إلغاء
            </Button>
            <Button
              disabled={pending || !url}
              onClick={() =>
                startTransition(async () => {
                  const result = await uploadSellerReceipt({
                    sellerId: seller.id,
                    receiptImageUrl: url,
                  });
                  if (result.error) return setError(result.error);
                  setOpen(false);
                  router.refresh();
                })
              }
            >
              {pending ? "جاري الرفع…" : "إرسال للإدارة"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ProductsDialog({ seller }: { seller: Seller }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | undefined>();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const form = useForm<ProductInput, unknown, ProductOutput>({
    resolver: zodResolver(productSchema),
    values: {
      id: editing?.id,
      name: editing?.name || "",
      description: editing?.description || "",
      price: editing?.price ?? 0,
      offerPrice: editing?.offerPrice && editing.offerPrice > 0 ? editing.offerPrice : "",
      imageUrl: editing?.imageUrl || "",
      categoryId: editing?.categoryId || "",
      sortOrder: editing?.sortOrder ?? 0,
      isAvailable: editing?.isAvailable ?? true,
      isBestSeller: editing?.isBestSeller ?? false,
    },
  });
  const image = useWatch({ control: form.control, name: "imageUrl" });
  const available = useWatch({ control: form.control, name: "isAvailable" });
  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await saveRepProduct(seller.id, values);
      if (result.error) return setError(result.error);
      setEditing(undefined);
      router.refresh();
    }),
  );
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Package /> المنتجات
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>منتجات {seller.name}</DialogTitle>
            <DialogDescription>
              إضافة وتعديل المنتجات التابعة لهذا العميل.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-48 space-y-2 overflow-y-auto">
            {seller.products.map((product) => (
              <div
                key={product.id}
                className="flex items-center gap-2 rounded-xl border p-2"
              >
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {product.name}
                </span>
                <span className="text-sm">{formatPrice(product.price)}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setEditing(product)}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-600"
                  onClick={() =>
                    startTransition(async () => {
                      await deleteRepProduct(seller.id, product.id);
                      router.refresh();
                    })
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
          <form onSubmit={submit} className="grid gap-3 border-t pt-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="field-group">
                <Label>اسم المنتج</Label>
                <Input {...form.register("name")} />
              </div>
              <div className="field-group">
                <Label>السعر</Label>
                <Input type="number" {...form.register("price")} />
              </div>
            </div>
            <UploadField
              label="صورة المنتج"
              value={image}
              onChange={(value) => form.setValue("imageUrl", value)}
              allowUrl
            />
            <label className="flex items-center justify-between">
              <span className="font-semibold">متوفر</span>
              <Switch
                checked={Boolean(available)}
                onCheckedChange={(value) => form.setValue("isAvailable", value)}
              />
            </label>
            {error && <p className="field-error">{error}</p>}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditing(undefined);
                  form.reset();
                }}
              >
                تفريغ
              </Button>
              <Button disabled={pending}>
                {editing ? "حفظ التعديل" : "إضافة المنتج"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function RepDashboard({
  rep,
  sellers,
  paymentInstructions,
}: {
  rep: { name: string; code: string };
  sellers: Seller[];
  paymentInstructions: string;
}) {
  const [copied, setCopied] = useState("");
  const copy = async (value: string, key: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(""), 1500);
  };
  const commissions = sellers
    .map((seller) => seller.commission)
    .filter(Boolean);
  const approved = commissions
    .filter((item) => item?.status === "approved" || item?.status === "paid")
    .reduce((sum, item) => sum + (item?.amount || 0), 0);
  const unpaidCommission = commissions
    .filter((item) => item?.status === "approved")
    .reduce((sum, item) => sum + (item?.amount || 0), 0);
  const paidCommission = commissions
    .filter((item) => item?.status === "paid")
    .reduce((sum, item) => sum + (item?.amount || 0), 0);
  const stats = [
    ["كل العملاء", sellers.length],
    [
      "عملاء دافعين",
      sellers.filter((item) => item.paymentStatus === "verified").length,
    ],
    [
      "غير مدفوع",
      sellers.filter(
        (item) =>
          item.paymentStatus === "unpaid" || item.paymentStatus === "rejected",
      ).length,
    ],
    [
      "بانتظار الإدارة",
      sellers.filter((item) => item.paymentStatus === "receipt_uploaded")
        .length,
    ],
    ["عمولة معتمدة", formatPrice(approved)],
    ["عمولة غير مدفوعة", formatPrice(unpaidCommission)],
    ["عمولة مدفوعة", formatPrice(paidCommission)],
    ["دفعة هذا الأسبوع", formatPrice(unpaidCommission)],
  ];
  const quickLinks = [
    ["/rep/potential-clients", UserPlus, "أضف عميل محتمل", "متوقف مؤقتاً", true],
    ["/rep/potential-clients", Target, "عملائي المحتملون", "متوقف مؤقتاً", true],
    ["/rep/messages", MessageSquareText, "الرسائل", "انسخ وعدّل", false],
    ["/rep/rules", BookOpen, "القواعد", "اعرف حقوقك", false],
    ["/rep/training", GraduationCap, "طريقة البيع", "خطوات عملية", false],
  ] as const;
  const sellerActions = (seller: Seller) => (
    <div className="flex flex-wrap gap-2">
      {seller.paymentStatus !== "verified" && (
        <SellerDialog
          seller={seller}
          trigger={
            <Button variant="outline" size="sm">
              <Pencil /> تعديل
            </Button>
          }
        />
      )}
      {seller.paymentStatus !== "verified" && <ReceiptDialog seller={seller} />}
      <ProductsDialog seller={seller} />
      <Button
        variant="outline"
        size="sm"
        onClick={() => copy(`${location.origin}/s/${seller.slug}`, seller.id)}
      >
        <Copy /> الرابط
      </Button>
      <Button variant="outline" size="sm" asChild>
        <Link href={`/s/${seller.slug}`} target="_blank">
          <ExternalLink /> فتح
        </Link>
      </Button>
      {seller.receiptImageUrl && (
        <Button variant="outline" size="sm" asChild>
          <a href={seller.receiptImageUrl} target="_blank">
            <FileImage /> الوصل
          </a>
        </Button>
      )}
    </div>
  );
  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="border-b bg-card">
        <div className="shell flex h-18 items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-white">
              <Handshake />
            </span>
            <div>
              <p className="font-bold">{rep.name}</p>
              <p className="text-xs text-muted-foreground">لوحة المندوب</p>
            </div>
          </div>
          <form action={repLogout}>
            <Button variant="ghost" size="icon">
              <LogOut />
            </Button>
          </form>
        </div>
      </header>
      <main className="shell py-8">
        <div className="mb-7 rounded-3xl bg-[#111318] p-6 text-[#f3f5f7] shadow-xl shadow-zinc-950/10 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="mb-2 text-3xl font-bold sm:text-5xl">
                هلا {rep.name}{" "}
                <span className="wave inline-block" aria-hidden>
                  👋
                </span>
              </p>
              <p className="text-sm text-zinc-300 sm:text-base">
                جاهز نرتب فرص اليوم ونحولها لعمولات؟
              </p>
              <button
                onClick={() => copy(rep.code, "code")}
                className="mt-4 inline-flex items-center gap-2 text-sm text-zinc-400"
              >
                <code dir="ltr" className="rounded-lg bg-white/10 px-2 py-1">
                  {rep.code}
                </code>
                {copied === "code" ? (
                  <CheckCircle2 className="size-4 text-primary" />
                ) : (
                  <Copy className="size-4" />
                )}
              </button>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <Button
                className="border-white/15 bg-white/10 text-white hover:bg-white/15"
                variant="outline"
                onClick={() => copy(paymentInstructions, "instructions")}
              >
                <Copy />{" "}
                {copied === "instructions" ? "تم النسخ" : "نسخ تعليمات الدفع"}
              </Button>
              <SellerDialog
                trigger={
                  <Button className="bg-white text-zinc-950 hover:bg-zinc-100">
                    <Plus /> إضافة عميل
                  </Button>
                }
              />
            </div>
          </div>
        </div>
        <div className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {quickLinks.map(([href, Icon, title, text, disabled]) => {
            const content = (
              <Card className={`h-full ${disabled ? "cursor-not-allowed opacity-50" : "transition-[transform,box-shadow] active:scale-[.98] hover:-translate-y-0.5 hover:shadow-md"}`}>
                <CardContent className="p-4">
                  <span className="mb-3 grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon />
                  </span>
                  <p className="font-bold">{title}</p>
                  <p className="text-xs text-muted-foreground">{text}</p>
                </CardContent>
              </Card>
            );
            return disabled
              ? <div key={title} aria-disabled="true" title="متوقف مؤقتاً">{content}</div>
              : <Link key={title} href={href}>{content}</Link>;
          })}
        </div>
        <div className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map(([label, value]) => (
            <Card key={label}>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 text-xl font-bold">{value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card className="mb-7 overflow-hidden border-primary/20 bg-primary/5">
          <CardContent className="grid gap-5 p-5 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="font-bold text-foreground">مهام اليوم</p>
              <div className="mt-3 flex flex-wrap gap-2 text-sm text-foreground/80">
                {[
                  "أضف 20 عميل",
                  "راسل 20 عميل",
                  "تابع 10 قدامى",
                  "أرسل 3 ديمو",
                ].map((task) => (
                  <span
                    key={task}
                    className="rounded-lg bg-card px-3 py-2 shadow-sm"
                  >
                    {task}
                  </span>
                ))}
              </div>
            </div>
            <p className="max-w-md text-sm font-semibold leading-6 text-foreground/80">
              3 زبائن مدفوعين = 30,000 دينار عمولة. النتائج تعتمد على شغلك
              ومتابعتك.
            </p>
          </CardContent>
        </Card>
        {!sellers.length ? (
          <div className="rounded-2xl border border-dashed py-16 text-center">
            <Store className="mx-auto mb-4 text-zinc-300" />
            <p className="font-bold">ماكو عملاء بعد</p>
          </div>
        ) : (
          <>
            <div className="grid gap-3 md:hidden">
              {sellers.map((seller) => (
                <Card key={seller.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-bold">{seller.name}</h2>
                        <p
                          dir="ltr"
                          className="text-start text-sm text-muted-foreground"
                        >
                          {seller.phone}
                        </p>
                      </div>
                      <Badge variant={badge(seller.paymentStatus)}>
                        {statusText[seller.paymentStatus]}
                      </Badge>
                    </div>
                    <div className="my-4 grid grid-cols-2 gap-2 rounded-xl bg-muted p-3 text-sm">
                      <span>
                        الاشتراك: {statusText[seller.subscriptionStatus]}
                      </span>
                      <span>السعر: {formatPrice(seller.pricePaid)}</span>
                      <span>
                        العمولة:{" "}
                        {statusText[seller.commission?.status || "pending"] ||
                          "معلّقة"}
                      </span>
                    </div>
                    {sellerActions(seller)}
                  </CardContent>
                </Card>
              ))}
            </div>
            <Card className="hidden md:block">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>العميل</TableHead>
                      <TableHead>المعلومات</TableHead>
                      <TableHead>الدفع</TableHead>
                      <TableHead>الاشتراك</TableHead>
                      <TableHead>الخطة والمبلغ</TableHead>
                      <TableHead>العمولة</TableHead>
                      <TableHead>الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sellers.map((seller) => (
                      <TableRow key={seller.id}>
                        <TableCell>
                          <p className="min-w-36 font-bold">{seller.name}</p>
                          <p
                            dir="ltr"
                            className="text-xs text-muted-foreground"
                          >
                            {seller.phone}
                          </p>
                        </TableCell>
                        <TableCell>
                          <p>
                            {seller.city || "—"} · {seller.niche || "—"}
                          </p>
                          {seller.instagramUrl && (
                            <a
                              href={seller.instagramUrl}
                              target="_blank"
                              className="text-xs text-primary"
                            >
                              الصفحة
                            </a>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {new Date(seller.createdAt).toLocaleDateString(
                              "ar-IQ",
                            )}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge variant={badge(seller.paymentStatus)}>
                            {statusText[seller.paymentStatus]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={badge(seller.subscriptionStatus)}>
                            {statusText[seller.subscriptionStatus]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <p className="whitespace-nowrap">
                            {seller.subscriptionStatus === "trial" ? "3 أيام" : "6 أشهر"}
                          </p>
                          <strong>{formatPrice(seller.pricePaid)}</strong>
                        </TableCell>
                        <TableCell>
                          <p>
                            {formatPrice(seller.commission?.amount || 10000)}
                          </p>
                          <Badge
                            variant={badge(
                              seller.commission?.status || "pending",
                            )}
                          >
                            {statusText[
                              seller.commission?.status || "pending"
                            ] || "معلّقة"}
                          </Badge>
                        </TableCell>
                        <TableCell>{sellerActions(seller)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
