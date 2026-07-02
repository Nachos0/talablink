import Link from "next/link";
import { Store } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { developmentSellerLogin } from "@/lib/auth";

export const metadata = { title: "دخول البائع" };

export default function SellerLoginPage() {
  const devCredentials = developmentSellerLogin();
  return (
    <main className="grid min-h-[100dvh] bg-background lg:grid-cols-[.85fr_1.15fr]">
      <section className="flex items-center justify-center p-5 sm:p-10"><AuthForm role="seller" devCredentials={devCredentials} /></section>
      <section className="relative hidden overflow-hidden bg-[#111318] p-12 text-[#f3f5f7] lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="flex items-center gap-3 font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary"><Store /></span>TalabLink</Link>
        <div className="max-w-xl"><p className="text-5xl font-bold leading-[1.1] tracking-tight">خلّي منتجاتك محدثة، وخلي واتساب يكمل الطلب.</p><p className="mt-6 text-lg leading-8 text-zinc-400">عدّل التوفر والأسعار والأقسام ومعلومات المتجر من لوحة واحدة واضحة.</p></div>
        <p className="text-sm text-zinc-500">رابط طلب — البيع صار أبسط.</p>
      </section>
    </main>
  );
}
