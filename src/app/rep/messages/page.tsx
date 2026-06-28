import { MessageLibrary } from "@/components/message-library";
import { RepToolHeader } from "@/components/rep-tool-header";
import { requireRep } from "@/lib/auth";

export const metadata = { title: "الرسائل الجاهزة" };

export default async function MessagesPage() {
  await requireRep();
  const payment =
    process.env.PAYMENT_INSTRUCTIONS_AR ||
    "لإكمال التفعيل، يرجى تحويل مبلغ 35,000 دينار إلى حساب الإدارة. بعد التحويل، أرسل صورة الوصل حتى يتم تفعيل الكتالوك.";
  return (
    <div className="min-h-[100dvh] bg-background">
      <RepToolHeader
        title="الرسائل الجاهزة"
        description="رسائل واضحة تقدر تعدلها وتنسخها بسرعة"
      />
      <main className="shell py-6 sm:py-8">
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-200">
          لا تنسخ الرسالة بشكل أعمى. عدّل أول سطر حسب صفحة الزبون حتى تبين
          الرسالة طبيعية.
        </div>
        <MessageLibrary payment={payment} />
      </main>
    </div>
  );
}
