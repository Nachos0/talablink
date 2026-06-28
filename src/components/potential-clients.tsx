"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Check,
  Copy,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Store,
} from "lucide-react";
import {
  convertPotentialClient,
  savePotentialClient,
  updatePotentialClientStatus,
} from "@/app/rep/potential-clients/actions";
import { firstMessage, followUpMessage } from "@/lib/rep-content";
import { potentialClientSchema } from "@/lib/validation";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

type Status =
  | "claimed"
  | "messaged"
  | "replied"
  | "interested"
  | "demo_sent"
  | "payment_sent"
  | "converted"
  | "rejected"
  | "no_response"
  | "expired";
export type Lead = {
  id: string;
  businessName: string;
  instagramUsername: string | null;
  instagramUrl: string | null;
  whatsappPhone: string | null;
  phone: string | null;
  city: string | null;
  niche: string | null;
  notes: string | null;
  status: Status;
  priority: "low" | "medium" | "high";
  lastContactedAt: string | null;
  nextFollowUpAt: string | null;
  createdAt: string;
};

const labels: Record<Status, string> = {
  claimed: "محجوز",
  messaged: "تمت مراسلته",
  replied: "رد",
  interested: "مهتم",
  demo_sent: "تم إرسال ديمو",
  payment_sent: "أرسلت معلومات الدفع",
  converted: "تحول لعميل",
  rejected: "رفض",
  no_response: "لا يوجد رد",
  expired: "منتهي",
};
const statuses = Object.entries(labels) as [Status, string][];
const activeStatuses = statuses.filter(
  ([value]) => !["converted", "expired"].includes(value),
);
const variant = (status: Status) =>
  status === "converted"
    ? "success"
    : ["rejected", "expired", "no_response"].includes(status)
      ? "destructive"
      : ["interested", "demo_sent", "payment_sent"].includes(status)
        ? "warning"
        : "secondary";

function LeadDialog({
  lead,
  trigger,
}: {
  lead?: Lead;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const form = useForm<
    z.input<typeof potentialClientSchema>,
    unknown,
    z.output<typeof potentialClientSchema>
  >({
    resolver: zodResolver(potentialClientSchema),
    values: {
      id: lead?.id,
      businessName: lead?.businessName || "",
      instagramUsername: lead?.instagramUsername || "",
      instagramUrl: lead?.instagramUrl || "",
      whatsappPhone: lead?.whatsappPhone || "",
      phone: lead?.phone || "",
      city: lead?.city || "",
      niche: lead?.niche || "",
      notes: lead?.notes || "",
      status: lead?.status || "claimed",
      priority: lead?.priority || "medium",
      nextFollowUpAt: lead?.nextFollowUpAt || "",
    },
  });
  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await savePotentialClient(values);
      if (result.error) return setError(result.error);
      setOpen(false);
      router.refresh();
    }),
  );
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {lead ? "تعديل العميل المحتمل" : "إضافة عميل محتمل"}
          </DialogTitle>
          <DialogDescription>
            سجله قبل المراسلة حتى لا يتواصل وياه مندوب ثاني.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="field-group">
            <Label>اسم النشاط</Label>
            <Input {...form.register("businessName")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label>حساب انستغرام</Label>
              <Input
                dir="ltr"
                placeholder="@store"
                {...form.register("instagramUsername")}
              />
            </div>
            <div className="field-group">
              <Label>رابط انستغرام</Label>
              <Input dir="ltr" {...form.register("instagramUrl")} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label>واتساب</Label>
              <Input
                dir="ltr"
                inputMode="tel"
                {...form.register("whatsappPhone")}
              />
            </div>
            <div className="field-group">
              <Label>رقم آخر</Label>
              <Input dir="ltr" inputMode="tel" {...form.register("phone")} />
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label>الأولوية</Label>
              <select
                className="h-11 rounded-xl border bg-background px-3"
                {...form.register("priority")}
              >
                <option value="low">منخفضة</option>
                <option value="medium">متوسطة</option>
                <option value="high">عالية</option>
              </select>
            </div>
            <div className="field-group">
              <Label>المتابعة القادمة</Label>
              <Input
                type="datetime-local"
                {...form.register("nextFollowUpAt")}
              />
            </div>
          </div>
          <div className="field-group">
            <Label>ملاحظات</Label>
            <Textarea {...form.register("notes")} />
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
              {pending ? "جاري الحفظ…" : "حفظ"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ConvertDialog({ lead }: { lead: Lead }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [slug, setSlug] = useState("");
  const [phone, setPhone] = useState(lead.whatsappPhone || lead.phone || "");
  const [password, setPassword] = useState("");
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Store /> تحويل لبائع
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تحويل {lead.businessName} إلى بائع</DialogTitle>
          <DialogDescription>
            العمولة تبقى معلقة إلى أن تؤكد الإدارة وصل الدفع.
          </DialogDescription>
        </DialogHeader>
        <div className="field-group">
          <Label>الرابط العام بالإنكليزي</Label>
          <Input
            dir="ltr"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          />
        </div>
        <div className="field-group">
          <Label>رقم دخول البائع</Label>
          <Input
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div className="field-group">
          <Label>كلمة المرور</Label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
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
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await convertPotentialClient({
                  leadId: lead.id,
                  slug,
                  phone,
                  password,
                });
                if (result.error) return setError(result.error);
                setOpen(false);
                router.refresh();
              })
            }
          >
            تأكيد التحويل
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LeadActions({ lead }: { lead: Lead }) {
  const [copied, setCopied] = useState("");
  const router = useRouter();
  const copy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 1200);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <LeadDialog
        lead={lead}
        trigger={
          <Button size="sm" variant="outline">
            <Pencil /> تعديل
          </Button>
        }
      />
      <Button
        size="sm"
        variant="outline"
        onClick={() => copy(firstMessage, "first")}
      >
        {copied === "first" ? <Check /> : <Copy />} أول رسالة
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => copy(followUpMessage, "follow")}
      >
        {copied === "follow" ? <Check /> : <MessageCircle />} متابعة
      </Button>
      {["replied", "interested", "demo_sent", "payment_sent"].includes(
        lead.status,
      ) && <ConvertDialog lead={lead} />}
      {!["converted", "expired"].includes(lead.status) && (
        <select
          aria-label="تحديث الحالة"
          className="h-9 rounded-lg border bg-card px-2 text-sm"
          value={lead.status}
          onChange={async (event) => {
            await updatePotentialClientStatus(lead.id, event.target.value);
            router.refresh();
          }}
        >
          {activeStatuses.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

export function PotentialClients({ leads }: { leads: Lead[] }) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return !query
      ? leads
      : leads.filter((lead) =>
          [
            lead.businessName,
            lead.instagramUsername,
            lead.whatsappPhone,
            lead.city,
            lead.niche,
          ]
            .filter(Boolean)
            .some((value) => value!.toLowerCase().includes(query)),
        );
  }, [leads, search]);
  const stats = [
    ["كل العملاء", leads.length],
    ["تمت مراسلتهم", leads.filter((lead) => lead.status === "messaged").length],
    ["مهتمون", leads.filter((lead) => lead.status === "interested").length],
    [
      "أرسل لهم ديمو",
      leads.filter((lead) => lead.status === "demo_sent").length,
    ],
    [
      "تحولوا لعملاء",
      leads.filter((lead) => lead.status === "converted").length,
    ],
  ];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {stats.map(([label, value]) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-2xl font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
          <Input
            className="ps-10"
            placeholder="ابحث بالاسم أو الحساب أو الرقم"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <LeadDialog
          trigger={
            <Button>
              <Plus /> إضافة عميل محتمل
            </Button>
          }
        />
      </div>
      {!filtered.length ? (
        <div className="rounded-2xl border border-dashed py-16 text-center">
          <Store className="mx-auto mb-3 text-zinc-300" />
          <p className="font-bold">ماكو عملاء محتملين</p>
          <p className="mt-1 text-sm text-muted-foreground">
            أضف العميل قبل ما تراسله.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-3 md:hidden">
            {filtered.map((lead) => (
              <Card key={lead.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-bold">{lead.businessName}</h2>
                      <p
                        dir="ltr"
                        className="text-start text-sm text-muted-foreground"
                      >
                        {lead.instagramUsername ||
                          lead.whatsappPhone ||
                          lead.phone}
                      </p>
                    </div>
                    <Badge variant={variant(lead.status)}>
                      {labels[lead.status]}
                    </Badge>
                  </div>
                  <div className="my-4 grid grid-cols-2 gap-2 rounded-xl bg-muted p-3 text-sm">
                    <span>{lead.city || "بدون مدينة"}</span>
                    <span>{lead.niche || "بدون مجال"}</span>
                    <span>
                      الأولوية:{" "}
                      {lead.priority === "high"
                        ? "عالية"
                        : lead.priority === "low"
                          ? "منخفضة"
                          : "متوسطة"}
                    </span>
                    <span>
                      {new Date(lead.createdAt).toLocaleDateString("ar-IQ")}
                    </span>
                  </div>
                  <LeadActions lead={lead} />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card className="hidden md:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>النشاط</TableHead>
                    <TableHead>التواصل</TableHead>
                    <TableHead>المدينة والمجال</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead>المتابعة</TableHead>
                    <TableHead>الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((lead) => (
                    <TableRow key={lead.id}>
                      <TableCell>
                        <strong>{lead.businessName}</strong>
                      </TableCell>
                      <TableCell>
                        <p dir="ltr">{lead.instagramUsername || "—"}</p>
                        <p dir="ltr">
                          {lead.whatsappPhone || lead.phone || "—"}
                        </p>
                      </TableCell>
                      <TableCell>
                        {lead.city || "—"} · {lead.niche || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={variant(lead.status)}>
                          {labels[lead.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {lead.nextFollowUpAt
                          ? new Date(lead.nextFollowUpAt).toLocaleString(
                              "ar-IQ",
                            )
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <LeadActions lead={lead} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
