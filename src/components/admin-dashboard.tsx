"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CircleDollarSign,
  ExternalLink,
  Handshake,
  KeyRound,
  LogOut,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  Search,
  ShieldCheck,
  StoreIcon,
  Trash2,
  TriangleAlert,
  UsersRound,
} from "lucide-react";
import { adminLogout } from "@/app/(auth)/actions";
import {
  deleteRep,
  deleteSeller,
  markCommissionPaid,
  resetSellerPassword,
  saveRep,
  saveSeller,
  toggleRep,
  toggleSeller,
} from "@/app/admin/actions";
import {
  repSchema,
  sellerSchema,
  type RepInput,
  type RepOutput,
  type SellerInput,
  type SellerOutput,
} from "@/lib/validation";
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { BillingAdmin, type BillingSeller } from "@/components/billing-admin";

type Seller = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  whatsappPhone: string;
  logoUrl: string | null;
  primaryColor: string | null;
  phone: string;
  status: "trial" | "active" | "expired" | "suspended";
  isActive: boolean;
  monthlyFee: number | null;
  notes: string | null;
  productCount: number;
  createdAt: string;
  repId: string | null;
  commissionAmount: number;
  commissionPaidAt: string | null;
};

type Rep = {
  id: string;
  name: string;
  code: string;
  phone: string;
  isActive: boolean;
  notes: string | null;
  sellers: {
    id: string;
    name: string;
    commission: {
      amount: number;
      status: "pending" | "approved" | "paid" | "rejected";
    } | null;
  }[];
};

function SellerDialog({
  seller,
  reps = [],
  trigger,
}: {
  seller?: Seller;
  reps?: Rep[];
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
      status: seller?.status === "active" ? "active" : "trial",
      isActive: seller?.isActive ?? true,
      monthlyFee: seller?.monthlyFee ?? "",
      notes: seller?.notes || "",
      repId: seller?.repId || "",
      commissionAmount: seller?.commissionAmount ?? 10000,
    },
  });
  const primaryColor = useWatch({
    control: form.control,
    name: "primaryColor",
  });
  const isActive = useWatch({ control: form.control, name: "isActive" });
  const logoUrl = useWatch({ control: form.control, name: "logoUrl" });

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      setError("");
      const result = await saveSeller(values);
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
            البائع الذي تضيفه الإدارة يتجاوز الدفع والوصل، ويبدأ اشتراكه مباشرة.
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label>اسم المتجر</Label>
              <Input {...form.register("name")} />
              {form.formState.errors.name && (
                <p className="field-error">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>
            <div className="field-group">
              <Label>الرابط العام</Label>
              <Input
                dir="ltr"
                placeholder="store-name"
                {...form.register("slug")}
              />
              {form.formState.errors.slug && (
                <p className="field-error">
                  {form.formState.errors.slug.message}
                </p>
              )}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label>المندوب</Label>
              <select
                className="h-11 rounded-xl border bg-background px-3 text-sm"
                {...form.register("repId")}
              >
                <option value="">بدون مندوب</option>
                {reps.map((rep) => (
                  <option key={rep.id} value={rep.id}>
                    {rep.name} · {rep.code}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <Label>عمولة المندوب (د.ع)</Label>
              <Input
                type="number"
                min="0"
                dir="ltr"
                {...form.register("commissionAmount")}
              />
            </div>
          </div>
          <div className="field-group">
            <Label>الوصف</Label>
            <Textarea {...form.register("description")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label>رقم الدخول</Label>
              <Input dir="ltr" {...form.register("phone")} />
              {form.formState.errors.phone && (
                <p className="field-error">
                  {form.formState.errors.phone.message}
                </p>
              )}
            </div>
            <div className="field-group">
              <Label>رقم واتساب</Label>
              <Input dir="ltr" {...form.register("whatsappPhone")} />
              {form.formState.errors.whatsappPhone && (
                <p className="field-error">
                  {form.formState.errors.whatsappPhone.message}
                </p>
              )}
            </div>
          </div>
          {!seller && (
            <div className="field-group">
              <Label>كلمة المرور الأولية</Label>
              <Input
                type="password"
                autoComplete="new-password"
                {...form.register("password")}
              />
              {form.formState.errors.password && (
                <p className="field-error">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <UploadField
              label="شعار المتجر"
              value={logoUrl}
              onChange={(value) =>
                form.setValue("logoUrl", value, { shouldValidate: true })
              }
            />
            <div className="field-group">
              <Label>اللون الرئيسي</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  className="w-14 p-1"
                  value={String(primaryColor)}
                  onChange={(event) =>
                    form.setValue("primaryColor", event.target.value)
                  }
                />
                <Input dir="ltr" {...form.register("primaryColor")} />
              </div>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label>الاشتراك</Label>
              <select
                className="h-11 rounded-xl border bg-background px-3 text-sm"
                {...form.register("status")}
              >
                <option value="trial">ديمو 3 أيام</option>
                <option value="active">فعّال 6 أشهر</option>
              </select>
            </div>
            <div className="field-group">
              <Label>الأجر الشهري (د.ع)</Label>
              <Input
                type="number"
                min="0"
                dir="ltr"
                {...form.register("monthlyFee")}
              />
            </div>
          </div>
          <div className="field-group">
            <Label>ملاحظات داخلية</Label>
            <Textarea {...form.register("notes")} />
          </div>
          <label className="flex items-center justify-between rounded-xl border p-3.5">
            <span>
              <span className="block text-sm font-semibold">المتجر مفعّل</span>
              <span className="text-xs text-muted-foreground">
                يتحكم بظهور المتجر للزبائن
              </span>
            </span>
            <Switch
              checked={Boolean(isActive)}
              onCheckedChange={(value) => form.setValue("isActive", value)}
            />
          </label>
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
            <Button type="submit" disabled={pending}>
              {pending ? "جاري الحفظ…" : "حفظ العميل"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PasswordDialog({
  seller,
  trigger,
}: {
  seller: Seller;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تغيير كلمة مرور البائع</DialogTitle>
          <DialogDescription>
            عيّن كلمة مرور جديدة لحساب {seller.name}.
          </DialogDescription>
        </DialogHeader>
        <div className="field-group">
          <Label>كلمة المرور الجديدة</Label>
          <Input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </div>
        {message && (
          <p
            className={`rounded-xl p-3 text-sm ${message === "تم تحديث كلمة المرور" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300"}`}
          >
            {message}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            إلغاء
          </Button>
          <Button
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await resetSellerPassword(seller.id, password);
                setMessage(result.error || "تم تحديث كلمة المرور");
                if (result.ok) setPassword("");
              })
            }
          >
            <KeyRound /> {pending ? "جاري التحديث…" : "تغيير كلمة المرور"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RepDialog({ rep, trigger }: { rep?: Rep; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const form = useForm<RepInput, unknown, RepOutput>({
    resolver: zodResolver(repSchema),
    values: {
      id: rep?.id,
      name: rep?.name || "",
      code: rep?.code || "",
      phone: rep?.phone || "",
      password: "",
      isActive: rep?.isActive ?? true,
      notes: rep?.notes || "",
    },
  });
  const active = useWatch({ control: form.control, name: "isActive" });
  return (
    <>
      <span className="contents" onClick={() => setOpen(true)}>
        {trigger}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{rep ? "تعديل المندوب" : "إضافة مندوب"}</DialogTitle>
            <DialogDescription>
              يتابع المندوب بائعيه وعمولة ١٠٬٠٠٠ د.ع لكل بائع.
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={form.handleSubmit((values) =>
              startTransition(async () => {
                const result = await saveRep(values);
                if (result.error) return setError(result.error);
                setOpen(false);
                router.refresh();
              }),
            )}
          >
            <div className="field-group">
              <Label>اسم المندوب</Label>
              <Input {...form.register("name")} />
            </div>
            <div className="field-group">
              <Label>رقم الموبايل</Label>
              <Input dir="ltr" {...form.register("phone")} />
            </div>
            <div className="field-group">
              <Label>كود الإحالة</Label>
              <div className="flex gap-2">
                <Input
                  dir="ltr"
                  placeholder="يُنشأ تلقائياً"
                  {...form.register("code")}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => form.setValue("code", "")}
                >
                  توليد جديد
                </Button>
              </div>
            </div>
            <div className="field-group">
              <Label>{rep ? "كلمة مرور جديدة (اختياري)" : "كلمة المرور"}</Label>
              <Input
                type="password"
                autoComplete="new-password"
                {...form.register("password")}
              />
            </div>
            <div className="field-group">
              <Label>ملاحظات</Label>
              <Textarea {...form.register("notes")} />
            </div>
            <label className="flex items-center justify-between rounded-xl border p-4">
              <span className="font-semibold">الحساب مفعّل</span>
              <Switch
                checked={Boolean(active)}
                onCheckedChange={(value) => form.setValue("isActive", value)}
              />
            </label>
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
                {pending ? "جاري الحفظ…" : "حفظ المندوب"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PermanentDeleteDialog({
  id,
  name,
  entity,
  trigger,
}: {
  id: string;
  name: string;
  entity: "seller" | "rep";
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const label = entity === "seller" ? "البائع" : "المندوب";

  const onOpenChange = (value: boolean) => {
    setOpen(value);
    if (!value) {
      setConfirmation("");
      setError("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <span className="mb-1 grid size-11 place-items-center rounded-xl bg-destructive/10 text-destructive">
            <TriangleAlert className="size-5" />
          </span>
          <DialogTitle>حذف {label} نهائياً؟</DialogTitle>
          <DialogDescription>
            لا يمكن التراجع عن هذا الإجراء. اكتب الاسم{" "}
            <strong className="text-foreground">{name}</strong> للتأكيد.
            <span className="mt-2 block">
              {entity === "seller"
                ? "سيُحذف المتجر ومنتجاته وأقسامه وعمولته."
                : "سيُحذف سجل المندوب وعملاؤه المحتملون وعمولاته، وسيبقى البائعون بدون مندوب."}
            </span>
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            startTransition(async () => {
              const action = entity === "seller" ? deleteSeller : deleteRep;
              const result = await action({ id, confirmation });
              if (result.error) return setError(result.error);
              onOpenChange(false);
              router.refresh();
            });
          }}
          className="space-y-4"
        >
          <div className="field-group">
            <Label htmlFor={`delete-${entity}-${id}`}>اكتب الاسم للتأكيد</Label>
            <Input
              id={`delete-${entity}-${id}`}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              autoFocus
            />
          </div>
          {error && <p className="field-error">{error}</p>}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={pending || confirmation !== name}
            >
              <Trash2 />
              {pending ? "جاري الحذف…" : "حذف نهائي"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const statusBadge = (status: Seller["status"]) =>
  status === "active"
    ? "success"
    : status === "trial"
      ? "warning"
      : "destructive";

export function AdminDashboard({
  sellers,
  reps,
  billingSellers,
  baseUrl,
}: {
  sellers: Seller[];
  reps: Rep[];
  billingSellers: BillingSeller[];
  baseUrl: string;
}) {
  const [search, setSearch] = useState("");
  const router = useRouter();
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return !query
      ? sellers
      : sellers.filter((seller) =>
          [seller.name, seller.phone, seller.slug].some((value) =>
            value.toLowerCase().includes(query),
          ),
        );
  }, [search, sellers]);
  const active = sellers.filter((seller) => seller.status === "active").length;
  const collected = billingSellers
    .filter((seller) => seller.paymentStatus === "verified")
    .reduce((sum, seller) => sum + seller.pricePaid, 0);

  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
        <div className="shell flex h-18 items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <p className="font-bold leading-5">إدارة رابط طلب</p>
              <p className="text-xs text-muted-foreground">إدارة العملاء</p>
            </div>
          </div>
          <form action={adminLogout}>
            <Button variant="ghost" size="icon" aria-label="Log out">
              <LogOut />
            </Button>
          </form>
        </div>
      </header>

      <main className="shell py-8 sm:py-10">
        <div className="mb-8 rounded-3xl bg-[#111318] p-6 text-[#f3f5f7] shadow-xl shadow-zinc-950/10 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-3xl font-bold tracking-tight sm:text-5xl">
                هلا بالإدارة{" "}
                <span className="wave inline-block" aria-hidden>
                  👋
                </span>
              </p>
              <p className="mt-2 text-zinc-300">
                العملاء والمدفوعات والمندوبون، كلها واضحة بمكان واحد.
              </p>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <Button
                className="border-white/10 bg-white/5 text-white/50"
                variant="outline"
                disabled
                title="متوقف مؤقتاً"
              >
                <UsersRound /> العملاء المحتملون · متوقف مؤقتاً
              </Button>
              <RepDialog
                trigger={
                  <Button
                    className="border-white/15 bg-white/10 text-white hover:bg-white/15"
                    variant="outline"
                  >
                    <Handshake /> إضافة مندوب
                  </Button>
                }
              />
              <SellerDialog
                reps={reps}
                trigger={
                  <Button className="bg-white text-zinc-950 hover:bg-zinc-100">
                    <Plus /> إضافة عميل
                  </Button>
                }
              />
            </div>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">كل العملاء</p>
                <p className="mt-1 text-3xl font-bold">{sellers.length}</p>
              </div>
              <UsersRound className="text-muted-foreground" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">
                  الاشتراكات الفعّالة
                </p>
                <p className="mt-1 text-3xl font-bold">{active}</p>
              </div>
              <StoreIcon className="text-muted-foreground" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">المبلغ المستلم</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatPrice(collected)}
                </p>
              </div>
              <CircleDollarSign className="text-muted-foreground" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">
                  عمولات غير مدفوعة
                </p>
                <p className="mt-1 text-2xl font-bold">
                  {formatPrice(
                    billingSellers
                      .filter(
                        (seller) => seller.commission?.status === "approved",
                      )
                      .reduce(
                        (sum, seller) => sum + (seller.commission?.amount || 0),
                        0,
                      ),
                  )}
                </p>
              </div>
              <Handshake className="text-muted-foreground" />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>كل البائعين</CardTitle>
              <CardDescription>يظهر {filtered.length} عميل</CardDescription>
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
              <Input
                className="ps-10"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ابحث بالاسم أو الرقم أو الرابط…"
              />
            </div>
          </CardHeader>
          <CardContent>
            {!filtered.length ? (
              <div className="rounded-2xl border border-dashed py-16 text-center">
                <UsersRound className="mx-auto mb-4 size-8 text-zinc-300" />
                <p className="font-bold">
                  {sellers.length ? "ما لقينا عميل مطابق" : "ماكو عملاء بعد"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {sellers.length ? "جرّب بحث ثاني." : "أضف أول بائع حتى تبدي."}
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-3 md:hidden">
                  {filtered.map((seller) => (
                    <div key={seller.id} className="rounded-xl border p-4">
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold">{seller.name}</p>
                            <Badge variant={statusBadge(seller.status)}>
                              {seller.status}
                            </Badge>
                          </div>
                          <p
                            dir="ltr"
                            className="mt-1 w-fit text-sm text-muted-foreground"
                          >
                            {seller.phone}
                          </p>
                        </div>
                        <Switch
                          checked={seller.isActive}
                          aria-label={`Toggle ${seller.name}`}
                          onCheckedChange={async (checked) => {
                            await toggleSeller(seller.id, checked);
                            router.refresh();
                          }}
                        />
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <SellerDialog
                          seller={seller}
                          reps={reps}
                          trigger={
                            <Button variant="outline" size="sm">
                              <Pencil /> تعديل العميل
                            </Button>
                          }
                        />
                        <PasswordDialog
                          seller={seller}
                          trigger={
                            <Button variant="ghost" size="sm">
                              <KeyRound /> كلمة المرور
                            </Button>
                          }
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1 w-full"
                        asChild
                      >
                        <Link
                          href={`${baseUrl}/s/${seller.slug}`}
                          target="_blank"
                        >
                          <ExternalLink /> الكاتالوج العام
                        </Link>
                      </Button>
                      <div className="mt-1 grid grid-cols-2 gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            await toggleSeller(seller.id, !seller.isActive);
                            router.refresh();
                          }}
                        >
                          <Power />
                          {seller.isActive ? "تعطيل الحساب" : "إعادة التفعيل"}
                        </Button>
                        <PermanentDeleteDialog
                          id={seller.id}
                          name={seller.name}
                          entity="seller"
                          trigger={
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 /> حذف نهائي
                            </Button>
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>العميل</TableHead>
                        <TableHead>رقم الدخول</TableHead>
                        <TableHead>الاشتراك</TableHead>
                        <TableHead>المنتجات</TableHead>
                        <TableHead>الأجر الشهري</TableHead>
                        <TableHead>المتجر</TableHead>
                        <TableHead className="w-12" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((seller) => (
                        <TableRow key={seller.id}>
                          <TableCell>
                            <div className="min-w-52">
                              <div className="flex items-center gap-2">
                                <p className="font-bold">{seller.name}</p>
                                {!seller.isActive && (
                                  <Badge variant="secondary">Paused</Badge>
                                )}
                              </div>
                              <p
                                dir="ltr"
                                className="w-fit text-xs text-muted-foreground"
                              >
                                /s/{seller.slug}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell dir="ltr" className="text-end font-medium">
                            {seller.phone}
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusBadge(seller.status)}>
                              {seller.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{seller.productCount}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            {seller.monthlyFee == null
                              ? "—"
                              : formatPrice(seller.monthlyFee)}
                          </TableCell>
                          <TableCell>
                            <Switch
                              checked={seller.isActive}
                              aria-label={`Toggle ${seller.name}`}
                              onCheckedChange={async (checked) => {
                                await toggleSeller(seller.id, checked);
                                router.refresh();
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <SellerDialog
                                  seller={seller}
                                  reps={reps}
                                  trigger={
                                    <DropdownMenuItem
                                      onSelect={(event) =>
                                        event.preventDefault()
                                      }
                                    >
                                      <Pencil /> تعديل العميل
                                    </DropdownMenuItem>
                                  }
                                />
                                <PasswordDialog
                                  seller={seller}
                                  trigger={
                                    <DropdownMenuItem
                                      onSelect={(event) =>
                                        event.preventDefault()
                                      }
                                    >
                                      <KeyRound /> تغيير كلمة المرور
                                    </DropdownMenuItem>
                                  }
                                />
                                <DropdownMenuItem asChild>
                                  <Link
                                    href={`${baseUrl}/s/${seller.slug}`}
                                    target="_blank"
                                  >
                                    <ExternalLink /> الكاتالوج العام
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onSelect={async () => {
                                    await toggleSeller(
                                      seller.id,
                                      !seller.isActive,
                                    );
                                    router.refresh();
                                  }}
                                >
                                  <Power />
                                  {seller.isActive
                                    ? "تعطيل الحساب"
                                    : "إعادة تفعيل الحساب"}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <PermanentDeleteDialog
                                  id={seller.id}
                                  name={seller.name}
                                  entity="seller"
                                  trigger={
                                    <DropdownMenuItem
                                      className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                                      onSelect={(event) =>
                                        event.preventDefault()
                                      }
                                    >
                                      <Trash2 /> حذف نهائي
                                    </DropdownMenuItem>
                                  }
                                />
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

        <section className="mt-8">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold">المندوبون</h2>
              <p className="text-sm text-muted-foreground">
                الكود، البائعون، والعمولات المستلمة والمعلّقة.
              </p>
            </div>
            <RepDialog
              trigger={
                <Button>
                  <Plus /> إضافة مندوب
                </Button>
              }
            />
          </div>
          {!reps.length ? (
            <div className="rounded-2xl border border-dashed py-14 text-center">
              <Handshake className="mx-auto mb-3 text-zinc-300" />
              <p className="font-bold">ماكو مندوبين بعد</p>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {reps.map((rep) => {
                const earned = rep.sellers.reduce(
                  (sum, seller) =>
                    sum +
                    (seller.commission &&
                    ["approved", "paid"].includes(seller.commission.status)
                      ? seller.commission.amount
                      : 0),
                  0,
                );
                const paid = rep.sellers
                  .filter((seller) => seller.commission?.status === "paid")
                  .reduce(
                    (sum, seller) => sum + (seller.commission?.amount || 0),
                    0,
                  );
                return (
                  <Card key={rep.id}>
                    <CardContent className="p-5">
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold">{rep.name}</h3>
                            <Badge
                              variant={rep.isActive ? "success" : "secondary"}
                            >
                              {rep.isActive ? "مفعّل" : "متوقف"}
                            </Badge>
                          </div>
                          <p
                            dir="ltr"
                            className="mt-1 w-fit text-sm text-muted-foreground"
                          >
                            {rep.code} · {rep.phone}
                          </p>
                        </div>
                        <Switch
                          checked={rep.isActive}
                          onCheckedChange={async (value) => {
                            await toggleRep(rep.id, value);
                            router.refresh();
                          }}
                        />
                      </div>
                      <div className="my-4 grid grid-cols-3 gap-2 rounded-xl bg-muted p-3 text-center text-sm">
                        <div>
                          <p className="text-muted-foreground">البائعون</p>
                          <strong>{rep.sellers.length}</strong>
                        </div>
                        <div>
                          <p className="text-muted-foreground">الإجمالي</p>
                          <strong>{formatPrice(earned)}</strong>
                        </div>
                        <div>
                          <p className="text-muted-foreground">المستلم</p>
                          <strong>{formatPrice(paid)}</strong>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {rep.sellers.map((seller) => (
                          <div
                            key={seller.id}
                            className="flex items-center gap-2 rounded-lg border bg-card p-2.5"
                          >
                            <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                              {seller.name}
                            </span>
                            <span className="text-xs">
                              {seller.commission
                                ? formatPrice(seller.commission.amount)
                                : "—"}
                            </span>
                            {seller.commission?.status === "approved" ? (
                              <Button
                                size="sm"
                                onClick={async () => {
                                  await markCommissionPaid(seller.id, true);
                                  router.refresh();
                                }}
                              >
                                تم الدفع
                              </Button>
                            ) : (
                              <Badge
                                variant={
                                  seller.commission?.status === "paid"
                                    ? "success"
                                    : seller.commission?.status === "rejected"
                                      ? "destructive"
                                      : "secondary"
                                }
                              >
                                {seller.commission?.status === "paid"
                                  ? "مدفوعة"
                                  : seller.commission?.status === "rejected"
                                    ? "مرفوضة"
                                    : seller.commission?.status === "pending"
                                      ? "معلّقة"
                                      : "لا توجد عمولة"}
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        <RepDialog
                          rep={rep}
                          trigger={
                            <Button variant="outline" size="sm">
                              <Pencil /> تعديل المندوب
                            </Button>
                          }
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            await toggleRep(rep.id, !rep.isActive);
                            router.refresh();
                          }}
                        >
                          <Power />
                          {rep.isActive ? "تعطيل الحساب" : "إعادة التفعيل"}
                        </Button>
                        <PermanentDeleteDialog
                          id={rep.id}
                          name={rep.name}
                          entity="rep"
                          trigger={
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive sm:col-span-2"
                            >
                              <Trash2 /> حذف نهائي
                            </Button>
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
        <BillingAdmin sellers={billingSellers} />
      </main>
    </div>
  );
}
