"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  ReceiptText,
  Settings2,
  WalletCards,
  XCircle,
} from "lucide-react";
import {
  payAllWeeklyCommissions,
  payWeeklyCommissions,
  reviewPayment,
  setSetupStatus,
  setSubscriptionStatus,
  toggleSeller,
  updateCommissionStatus,
  updateSubscription,
} from "@/app/admin/actions";
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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

export type BillingSeller = {
  id: string;
  name: string;
  phone: string;
  slug: string;
  repId: string | null;
  repName: string | null;
  repPhone: string | null;
  selectedPlan: "launch_3_months" | "six_months" | "renewal_6_months";
  pricePaid: number;
  paymentStatus: "unpaid" | "receipt_uploaded" | "verified" | "rejected";
  setupStatus: "pending" | "in_progress" | "completed" | "quality_approved";
  subscriptionStatus: "trial" | "active" | "expired" | "suspended";
  subscriptionEndsAt: string | null;
  receiptImageUrl: string | null;
  paymentRejectionReason: string | null;
  isActive: boolean;
  publicAccessOverride: boolean;
  commission: {
    id: string;
    amount: number;
    status: "pending" | "approved" | "paid" | "rejected";
  } | null;
};

const labels: Record<string, string> = {
  unpaid: "غير مدفوع",
  receipt_uploaded: "وصل مرفوع",
  verified: "موثّق",
  rejected: "مرفوض",
  pending: "معلّق",
  in_progress: "قيد التجهيز",
  completed: "مكتمل",
  quality_approved: "جودة معتمدة",
  trial: "تجريبي",
  active: "فعّال",
  expired: "منتهي",
  suspended: "موقوف",
  approved: "معتمدة",
  paid: "مدفوعة",
};
const variant = (
  status: string,
): "success" | "warning" | "destructive" | "secondary" =>
  ["verified", "active", "quality_approved", "paid", "approved"].includes(
    status,
  )
    ? "success"
    : ["rejected", "expired", "suspended"].includes(status)
      ? "destructive"
      : "warning";

function Confirm({
  open,
  onOpenChange,
  title,
  text,
  destructive,
  action,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  text: string;
  destructive?: boolean;
  action: () => Promise<{ error?: string }>;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        {error && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await action();
                if (result.error) return setError(result.error);
                onOpenChange(false);
                router.refresh();
              })
            }
          >
            {pending ? "جاري التنفيذ…" : "تأكيد"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RejectDialog({
  seller,
  open,
  onOpenChange,
}: {
  seller: BillingSeller;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>رفض وصل {seller.name}</DialogTitle>
          <DialogDescription>سبب الرفض سيظهر في سجل العميل.</DialogDescription>
        </DialogHeader>
        <div className="field-group">
          <Label>سبب الرفض</Label>
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            variant="destructive"
            disabled={!reason.trim()}
            onClick={async () => {
              const result = await reviewPayment({
                sellerId: seller.id,
                action: "reject",
                rejectionReason: reason,
              });
              if (!result.error) {
                onOpenChange(false);
                location.reload();
              }
            }}
          >
            رفض الوصل
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SubscriptionDialog({
  seller,
  open,
  onOpenChange,
}: {
  seller: BillingSeller;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [endsAt, setEndsAt] = useState(
    seller.subscriptionEndsAt?.slice(0, 16) || "",
  );
  const [override, setOverride] = useState(seller.publicAccessOverride);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>اشتراك {seller.name}</DialogTitle>
          <DialogDescription>
            الاشتراك ثابت: ٣٥٬٠٠٠ د.ع لمدة ٦ أشهر. يمكنك تعديل تاريخ النهاية أو
            تجاوز شروط التفعيل.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-between rounded-xl border bg-emerald-50/60 px-4 py-3">
          <span className="font-semibold">٦ أشهر</span>
          <strong className="text-primary">٣٥٬٠٠٠ د.ع</strong>
        </div>
        <div className="field-group">
          <Label>نهاية الاشتراك</Label>
          <Input
            type="datetime-local"
            value={endsAt}
            onChange={(event) => setEndsAt(event.target.value)}
          />
        </div>
        <label className="flex items-center justify-between rounded-xl border p-4">
          <span>
            <span className="font-semibold">تجاوز شروط الإتاحة</span>
            <span className="block text-xs text-muted-foreground">
              يبقى مفتاح التفعيل اليدوي مطلوباً
            </span>
          </span>
          <Switch checked={override} onCheckedChange={setOverride} />
        </label>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            onClick={async () => {
              const result = await updateSubscription({
                sellerId: seller.id,
                subscriptionEndsAt: endsAt
                  ? new Date(endsAt).toISOString()
                  : "",
                publicAccessOverride: override,
              });
              if (!result.error) {
                onOpenChange(false);
                router.refresh();
              }
            }}
          >
            حفظ الاشتراك
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CommissionRejectDialog({
  seller,
  open,
  onOpenChange,
}: {
  seller: BillingSeller;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>رفض عمولة {seller.name}</DialogTitle>
          <DialogDescription>
            اكتب سبب الرفض ليبقى القرار واضحاً في سجل العمولة.
          </DialogDescription>
        </DialogHeader>
        <div className="field-group">
          <Label>سبب الرفض</Label>
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            variant="destructive"
            disabled={!reason.trim()}
            onClick={async () => {
              const result = await updateCommissionStatus(
                seller.commission!.id,
                "rejected",
                reason.trim(),
              );
              if (!result.error) {
                onOpenChange(false);
                router.refresh();
              }
            }}
          >
            رفض العمولة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BillingAdmin({ sellers }: { sellers: BillingSeller[] }) {
  const router = useRouter();
  const [rep, setRep] = useState("all");
  const [payment, setPayment] = useState("all");
  const [commission, setCommission] = useState("all");
  const [subscription, setSubscription] = useState("all");
  const [verify, setVerify] = useState<BillingSeller>();
  const [reject, setReject] = useState<BillingSeller>();
  const [commissionReject, setCommissionReject] = useState<BillingSeller>();
  const [settings, setSettings] = useState<BillingSeller>();
  const [payRep, setPayRep] = useState<{
    id: string;
    name: string;
    total: number;
  }>();
  const reps = useMemo(
    () =>
      Array.from(
        new Map(
          sellers
            .filter((item) => item.repId)
            .map((item) => [item.repId!, item.repName || "مندوب"]),
        ).entries(),
      ),
    [sellers],
  );
  const filtered = sellers.filter(
    (item) =>
      (rep === "all" || item.repId === rep) &&
      (payment === "all" || item.paymentStatus === payment) &&
      (commission === "all" || item.commission?.status === commission) &&
      (subscription === "all" || item.subscriptionStatus === subscription),
  );
  const weekly = reps
    .map(([id, name]) => {
      const items = sellers.filter(
        (item) => item.repId === id && item.commission?.status === "approved",
      );
      return {
        id,
        name,
        count: items.length,
        total: items.reduce(
          (sum, item) => sum + (item.commission?.amount || 0),
          0,
        ),
      };
    })
    .filter((item) => item.count);
  const exportCsv = () => {
    const rows = [
      ["rep", "phone", "clients", "amount"],
      ...weekly.map((item) => [
        item.name,
        sellers.find((seller) => seller.repId === item.id)?.repPhone || "",
        String(item.count),
        String(item.total),
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        [
          "\uFEFF" +
            rows
              .map((row) =>
                row
                  .map((value) => `"${value.replaceAll('"', '""')}"`)
                  .join(","),
              )
              .join("\n"),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "talablink-weekly-payouts.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section className="mt-8 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>المدفوعات والاشتراكات</CardTitle>
          <div className="grid gap-2 pt-3 sm:grid-cols-4">
            <select
              className="h-10 rounded-xl border bg-white px-3 text-sm"
              value={rep}
              onChange={(e) => setRep(e.target.value)}
            >
              <option value="all">كل المندوبين</option>
              {reps.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <select
              className="h-10 rounded-xl border bg-white px-3 text-sm"
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
            >
              <option value="all">كل حالات الدفع</option>
              {["unpaid", "receipt_uploaded", "verified", "rejected"].map(
                (value) => (
                  <option key={value} value={value}>
                    {labels[value]}
                  </option>
                ),
              )}
            </select>
            <select
              className="h-10 rounded-xl border bg-white px-3 text-sm"
              value={commission}
              onChange={(e) => setCommission(e.target.value)}
            >
              <option value="all">كل العمولات</option>
              {["pending", "approved", "paid", "rejected"].map((value) => (
                <option key={value} value={value}>
                  {labels[value]}
                </option>
              ))}
            </select>
            <select
              className="h-10 rounded-xl border bg-white px-3 text-sm"
              value={subscription}
              onChange={(e) => setSubscription(e.target.value)}
            >
              <option value="all">كل الاشتراكات</option>
              {["trial", "active", "expired", "suspended"].map((value) => (
                <option key={value} value={value}>
                  {labels[value]}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>العميل / المندوب</TableHead>
                <TableHead>الدفع</TableHead>
                <TableHead>التجهيز</TableHead>
                <TableHead>الاشتراك</TableHead>
                <TableHead>الخطة</TableHead>
                <TableHead>العمولة</TableHead>
                <TableHead>الإتاحة</TableHead>
                <TableHead>الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((seller) => (
                <TableRow key={seller.id}>
                  <TableCell>
                    <p className="font-bold">{seller.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {seller.repName || "بدون مندوب"}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant={variant(seller.paymentStatus)}>
                      {labels[seller.paymentStatus]}
                    </Badge>
                    {seller.receiptImageUrl && (
                      <a
                        className="mt-1 flex items-center gap-1 text-xs text-primary"
                        href={seller.receiptImageUrl}
                        target="_blank"
                      >
                        <ReceiptText className="size-3" /> فتح الوصل
                      </a>
                    )}
                  </TableCell>
                  <TableCell>
                    <select
                      className="rounded-lg border bg-white p-2 text-xs"
                      value={seller.setupStatus}
                      onChange={async (e) => {
                        await setSetupStatus(
                          seller.id,
                          e.target.value as BillingSeller["setupStatus"],
                        );
                        router.refresh();
                      }}
                    >
                      {[
                        "pending",
                        "in_progress",
                        "completed",
                        "quality_approved",
                      ].map((value) => (
                        <option key={value} value={value}>
                          {labels[value]}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell>
                    <select
                      className="rounded-lg border bg-white p-2 text-xs"
                      value={seller.subscriptionStatus}
                      onChange={async (e) => {
                        await setSubscriptionStatus(
                          seller.id,
                          e.target.value as BillingSeller["subscriptionStatus"],
                        );
                        router.refresh();
                      }}
                    >
                      {["trial", "active", "expired", "suspended"].map(
                        (value) => (
                          <option key={value} value={value}>
                            {labels[value]}
                          </option>
                        ),
                      )}
                    </select>
                    {seller.subscriptionEndsAt && (
                      <p className="mt-1 text-xs">
                        {new Date(seller.subscriptionEndsAt).toLocaleDateString(
                          "ar-IQ",
                        )}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <p className="text-xs">٦ أشهر</p>
                    <strong>{formatPrice(seller.pricePaid)}</strong>
                  </TableCell>
                  <TableCell>
                    {seller.commission ? (
                      <div>
                        <Badge variant={variant(seller.commission.status)}>
                          {labels[seller.commission.status]}
                        </Badge>
                        <p className="mt-1 text-xs">
                          {formatPrice(seller.commission.amount)}
                        </p>
                        {seller.commission.status === "pending" && (
                          <div className="mt-1 flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={async () => {
                                await updateCommissionStatus(
                                  seller.commission!.id,
                                  "approved",
                                );
                                router.refresh();
                              }}
                            >
                              اعتماد
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive"
                              onClick={() => setCommissionReject(seller)}
                            >
                              رفض
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={seller.isActive}
                      onCheckedChange={async (value) => {
                        await toggleSeller(seller.id, value);
                        router.refresh();
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex min-w-48 flex-wrap gap-1">
                      {seller.paymentStatus === "receipt_uploaded" && (
                        <>
                          <Button size="sm" onClick={() => setVerify(seller)}>
                            <CheckCircle2 /> توثيق
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => setReject(seller)}
                          >
                            <XCircle /> رفض
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSettings(seller)}
                      >
                        <Settings2 /> الخطة
                      </Button>
                      <Button size="sm" variant="ghost" asChild>
                        <Link href={`/s/${seller.slug}`} target="_blank">
                          <ExternalLink /> المتجر
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>الدفعات الأسبوعية</CardTitle>
            <p className="text-sm text-muted-foreground">
              عمولات معتمدة ولم تُدفع بعد، مجمعة حسب المندوب.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportCsv}>
              <Download /> CSV
            </Button>
            <Button
              disabled={!weekly.length}
              onClick={async () => {
                await payAllWeeklyCommissions();
                router.refresh();
              }}
            >
              <WalletCards /> دفع الكل
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {weekly.length ? (
              weekly.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.count} عملاء
                    </p>
                  </div>
                  <strong>{formatPrice(item.total)}</strong>
                  <Button onClick={() => setPayRep(item)}>
                    إنشاء دفعة ودفع
                  </Button>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-muted-foreground">
                لا توجد عمولات جاهزة للدفع هذا الأسبوع.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
      {verify && (
        <Confirm
          open
          title={`توثيق دفع ${verify.name}`}
          text="سيتم تفعيل الاشتراك وإنشاء عمولة ١٠٬٠٠٠ د.ع للمندوب."
          onOpenChange={(open) => !open && setVerify(undefined)}
          action={() =>
            reviewPayment({ sellerId: verify.id, action: "verify" })
          }
        />
      )}
      {reject && (
        <RejectDialog
          seller={reject}
          open
          onOpenChange={(open) => !open && setReject(undefined)}
        />
      )}
      {commissionReject && (
        <CommissionRejectDialog
          seller={commissionReject}
          open
          onOpenChange={(open) => !open && setCommissionReject(undefined)}
        />
      )}
      {settings && (
        <SubscriptionDialog
          seller={settings}
          open
          onOpenChange={(open) => !open && setSettings(undefined)}
        />
      )}
      {payRep && (
        <Confirm
          open
          title={`دفع عمولات ${payRep.name}`}
          text={`سيتم دفع ${formatPrice(payRep.total)} وتسجيل دفعة أسبوعية.`}
          onOpenChange={(open) => !open && setPayRep(undefined)}
          action={() => payWeeklyCommissions(payRep.id)}
        />
      )}
    </section>
  );
}
