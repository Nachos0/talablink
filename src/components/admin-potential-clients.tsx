"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Search,
  Store,
  Trash2,
  UserRoundCog,
  XCircle,
} from "lucide-react";
import {
  convertPotentialClientAsAdmin,
  deletePotentialClient,
  reassignPotentialClient,
  releasePotentialClient,
} from "@/app/admin/potential-clients/actions";
import type { Lead } from "@/components/potential-clients";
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

type AdminLead = Lead & { repId: string; repName: string };
type Rep = { id: string; name: string };
const statusLabels: Record<string, string> = {
  claimed: "محجوز",
  messaged: "تمت مراسلته",
  replied: "رد",
  interested: "مهتم",
  demo_sent: "تم إرسال ديمو",
  payment_sent: "أرسلت معلومات الدفع",
  converted: "تحول لبائع",
  rejected: "رفض",
  no_response: "لا يوجد رد",
  expired: "منتهي",
};

function Convert({ lead }: { lead: AdminLead }) {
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
          <Store /> تحويل
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تحويل {lead.businessName}</DialogTitle>
          <DialogDescription>
            إنشاء حساب بائع مربوط بالمندوب الحالي.
          </DialogDescription>
        </DialogHeader>
        <div className="field-group">
          <Label>الرابط العام</Label>
          <Input
            dir="ltr"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          />
        </div>
        <div className="field-group">
          <Label>رقم الدخول</Label>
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
                const result = await convertPotentialClientAsAdmin({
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
            إنشاء البائع
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AdminPotentialClients({
  leads,
  reps,
}: {
  leads: AdminLead[];
  reps: Rep[];
}) {
  const [query, setQuery] = useState("");
  const [rep, setRep] = useState("all");
  const [status, setStatus] = useState("all");
  const [city, setCity] = useState("all");
  const [niche, setNiche] = useState("all");
  const [error, setError] = useState("");
  const router = useRouter();
  const cities = [
    ...new Set(leads.map((lead) => lead.city).filter(Boolean)),
  ] as string[];
  const niches = [
    ...new Set(leads.map((lead) => lead.niche).filter(Boolean)),
  ] as string[];
  const filtered = useMemo(
    () =>
      leads.filter(
        (lead) =>
          (rep === "all" || lead.repId === rep) &&
          (status === "all" || lead.status === status) &&
          (city === "all" || lead.city === city) &&
          (niche === "all" || lead.niche === niche) &&
          [
            lead.businessName,
            lead.city,
            lead.niche,
            lead.instagramUsername,
            lead.whatsappPhone,
          ]
            .filter(Boolean)
            .some((value) =>
              value!.toLowerCase().includes(query.toLowerCase()),
            ),
      ),
    [leads, query, rep, status, city, niche],
  );
  const act = async (action: Promise<{ error?: string }>) => {
    const result = await action;
    if (result.error) return setError(result.error);
    setError("");
    router.refresh();
  };
  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="border-b bg-card">
        <div className="shell flex min-h-20 items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin" aria-label="العودة للوحة الإدارة">
              <ArrowRight />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold">العملاء المحتملين</h1>
            <p className="text-sm text-muted-foreground">
              إدارة الحجوزات ومنع التكرار
            </p>
          </div>
        </div>
      </header>
      <main className="shell py-6 sm:py-8">
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-400/10 dark:text-red-300"
          >
            {error}
          </p>
        )}
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3.5 top-3.5 size-4" />
            <Input
              className="ps-10"
              placeholder="بحث"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            className="h-11 rounded-xl border bg-card px-3"
            value={rep}
            onChange={(e) => setRep(e.target.value)}
          >
            <option value="all">كل المندوبين</option>
            {reps.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            className="h-11 rounded-xl border bg-card px-3"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          >
            <option value="all">كل المدن</option>
            {cities.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <select
            className="h-11 rounded-xl border bg-card px-3"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
          >
            <option value="all">كل المجالات</option>
            {niches.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <select
            className="h-11 rounded-xl border bg-card px-3"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">كل الحالات</option>
            {[
              "claimed",
              "messaged",
              "replied",
              "interested",
              "demo_sent",
              "payment_sent",
              "converted",
              "rejected",
              "no_response",
              "expired",
            ].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {filtered.map((lead) => (
            <Card key={lead.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold">{lead.businessName}</h2>
                    <p className="text-sm text-muted-foreground">
                      {lead.repName} · {lead.city || "—"} · {lead.niche || "—"}
                    </p>
                  </div>
                  <Badge>{statusLabels[lead.status]}</Badge>
                </div>
                <p dir="ltr" className="mt-3 text-start text-sm">
                  {lead.instagramUsername ||
                    lead.whatsappPhone ||
                    lead.phone ||
                    "—"}
                </p>
                {lead.status !== "converted" ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <select
                      aria-label="إعادة تعيين المندوب"
                      className="h-9 rounded-lg border bg-card px-2 text-sm"
                      value={lead.repId}
                      onChange={(e) =>
                        act(reassignPotentialClient(lead.id, e.target.value))
                      }
                    >
                      {reps.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => act(releasePotentialClient(lead.id))}
                    >
                      <XCircle /> تحرير
                    </Button>
                    <Convert lead={lead} />
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() =>
                        confirm("حذف هذا العميل؟") &&
                        act(deletePotentialClient(lead.id))
                      }
                    >
                      <Trash2 /> حذف
                    </Button>
                  </div>
                ) : (
                  <p className="mt-4 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                    تم إنشاء حساب البائع
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
        {!filtered.length && (
          <div className="py-16 text-center text-muted-foreground">
            <UserRoundCog className="mx-auto mb-3" />
            لا توجد نتائج
          </div>
        )}
      </main>
    </div>
  );
}
