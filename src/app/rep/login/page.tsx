import Link from "next/link";
import { Handshake, Store } from "lucide-react";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "دخول المندوب" };

export default function RepLoginPage() {
  return (
    <main className="grid min-h-[100dvh] bg-background lg:grid-cols-[.85fr_1.15fr]">
      <section className="flex items-center justify-center p-5 sm:p-10"><AuthForm role="rep" /></section>
      <section className="relative hidden overflow-hidden bg-[#111318] p-12 text-[#f3f5f7] lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="flex items-center gap-3 font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary"><Store /></span>TalabLink</Link>
        <div className="max-w-xl"><Handshake className="mb-7 size-12 text-primary" /><p className="text-5xl font-bold leading-[1.1] tracking-tight">جيب متاجر، تابعهم، واعرف عمولتك.</p><p className="mt-6 text-lg leading-8 text-zinc-400">لوحة واضحة لإضافة البائعين ومتابعة حالتهم وأجور الإحالة.</p></div>
      </section>
    </main>
  );
}
