import Link from "next/link";
import { ShieldCheck, Store } from "lucide-react";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "دخول الإدارة" };

export default function AdminLoginPage() {
  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center bg-[#111318] p-5">
      <Link href="/" className="absolute start-6 top-6 flex items-center gap-2 font-bold text-white"><Store className="size-5 text-primary" />TalabLink</Link>
      <div className="grid w-full max-w-4xl items-center gap-14 lg:grid-cols-2">
        <div className="hidden text-white lg:block"><ShieldCheck className="mb-7 size-12 text-primary" /><h1 className="text-5xl font-bold leading-tight tracking-tight">كل المتاجر تحت السيطرة.</h1><p className="mt-5 text-lg leading-8 text-zinc-400">أنشئ حسابات البائعين، أدِر الاشتراكات، وتابع كل متجر بسهولة.</p></div>
        <AuthForm role="admin" />
      </div>
    </main>
  );
}
