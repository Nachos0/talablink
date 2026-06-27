import Link from "next/link";
import { ArrowUpLeft, Check, MessageCircleMore, Store } from "lucide-react";
import { Button } from "@/components/ui/button";

const demos = [
  ["مطبخ أم علي", "um-ali-kitchen"],
  ["لمعة بيوتي", "lamaa-beauty"],
  ["دار بغداد", "dar-baghdad"],
];

export default function Home() {
  return (
    <main className="min-h-[100dvh] overflow-hidden bg-white">
      <header className="shell flex h-20 items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 font-bold">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-white"><Store className="size-5" /></span>
          <span className="text-lg">TalabLink <span className="text-muted-foreground">/ رابط طلب</span></span>
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="hidden sm:inline-flex" asChild><Link href="/rep/login">دخول المندوب</Link></Button>
          <Button variant="ghost" asChild><Link href="/seller/login">دخول البائع</Link></Button>
          <Button className="hidden sm:inline-flex" asChild><Link href="/admin/login">الإدارة</Link></Button>
        </div>
      </header>

      <section className="shell grid min-h-[calc(100dvh-5rem)] items-center gap-14 py-16 lg:grid-cols-[1.05fr_.95fr]">
        <div className="max-w-2xl">
          <span className="mb-7 inline-flex items-center gap-2 rounded-full border bg-zinc-50 px-3 py-1.5 text-sm font-semibold text-zinc-700">
            <span className="size-2 rounded-full bg-primary" /> للمشاريع العراقية
          </span>
          <h1 className="text-5xl font-bold leading-[1.08] tracking-[-.045em] text-zinc-950 sm:text-6xl lg:text-7xl">
            منتجاتك كلها.<br /><span className="text-primary">برابط طلب واحد.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-zinc-600">
            متجر مرتب يتصفحه زبائنك، يضيفون للسلة، ويرسلون الطلب كامل على واتساب — بدون تحميل أي تطبيق.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button size="lg" asChild><Link href="/s/um-ali-kitchen">شوف المتجر التجريبي <ArrowUpLeft /></Link></Button>
            <Button size="lg" variant="outline" asChild><Link href="/seller/login">لوحة البائع</Link></Button>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-600">
            {["عربي من الأساس", "جاهز للموبايل", "مباشرة إلى واتساب"].map((item) => (
              <span className="flex items-center gap-2" key={item}><Check className="size-4 text-primary" />{item}</span>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -inset-20 -z-10 bg-[radial-gradient(circle,rgba(22,131,72,.12),transparent_62%)]" />
          <div className="rotate-[-2deg] rounded-[2rem] border border-zinc-200 bg-zinc-50 p-3 shadow-[0_40px_90px_-50px_rgba(24,24,27,.45)]">
            <div className="rounded-[1.4rem] bg-white p-5">
              <div className="flex items-center justify-between border-b pb-5">
                <div><p className="text-lg font-bold">مطبخ أم علي</p><p className="text-xs text-muted-foreground">أكلات عراقية بيتوتية</p></div>
                <div className="grid size-11 place-items-center rounded-xl bg-orange-50 text-orange-700"><Store /></div>
              </div>
              <div className="space-y-3 py-5">
                {[["دولمة عراقية", "١٢,٠٠٠ د.ع"], ["قوزي لحم", "١٨,٠٠٠ د.ع"], ["كبة حامض", "٧,٠٠٠ د.ع"]].map(([name, price], index) => (
                  <div key={name} className="flex items-center gap-3 rounded-xl border p-3">
                    <div className={`size-14 rounded-lg ${index === 0 ? "bg-orange-100" : index === 1 ? "bg-amber-100" : "bg-rose-100"}`} />
                    <div className="min-w-0 flex-1"><p className="font-bold">{name}</p><p className="text-sm text-muted-foreground">{price}</p></div>
                    <span className="grid size-8 place-items-center rounded-lg bg-zinc-950 font-bold text-white">+</span>
                  </div>
                ))}
              </div>
              <div className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#168348] font-bold text-white"><MessageCircleMore /> اطلب عبر واتساب</div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t bg-zinc-50 py-12">
        <div className="shell">
          <p className="mb-5 text-sm font-semibold text-muted-foreground">شوف المتاجر التجريبية الثلاثة</p>
          <div className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-3">
            {demos.map(([name, slug]) => (
              <Link key={slug} href={`/s/${slug}`} className="flex items-center justify-between bg-white p-5 font-bold transition-colors hover:bg-zinc-50">
                {name}<ArrowUpLeft className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
