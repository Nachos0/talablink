import { RepToolHeader } from "@/components/rep-tool-header";
import { requireRep } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const rules = [
  "الشغل بالعمولة فقط، وليس راتب ثابت.",
  "العمولة 10,000 دينار عن كل زبون يدفع ويتم تأكيد دفعه من الإدارة.",
  "سعر الخدمة للزبون 35,000 دينار لمدة 6 أشهر.",
  "المندوب لا يستلم فلوس من الزبون أبداً.",
  "الزبون يحول المبلغ إلى حساب الإدارة فقط.",
  "بعد الدفع، يتم رفع صورة الوصل داخل النظام.",
  "الإدارة فقط تؤكد الدفع.",
  "العمولة تُدفع أسبوعياً بعد تأكيد الدفع.",
  "لا تراسل أي محل قبل إضافته في صفحة العملاء المحتملين.",
  "إذا كان العميل محجوز لمندوب آخر، لا تراسله.",
  "لا توعد الزبون بميزات غير موجودة.",
  "لا تقول للزبون إن الخدمة مجانية.",
  "لا تستخدم أسلوب إزعاج أو ضغط قوي.",
  "لا تراسل نفس الزبون أكثر من اللازم.",
  "أي زبون خارج النظام لا تُحسب عليه عمولة.",
  "إذا صار خلاف على عميل، الإدارة تقرر حسب أول تسجيل داخل النظام.",
  "المندوب المزعج أو الذي يستخدم وعود كاذبة يتم إيقافه.",
];
const earns = [
  "عندما يدفع الزبون.",
  "عندما يتم رفع الوصل.",
  "عندما تؤكد الإدارة الدفع.",
  "عندما يكون العميل مسجل باسمك قبل المراسلة.",
];
const notEarns = [
  "إذا لم يكن العميل مسجل باسمك قبل المراسلة.",
  "إذا كان العميل محجوز لمندوب آخر.",
  "إذا كان الوصل مزور أو غير واضح.",
  "إذا الزبون لم يدفع.",
  "إذا وعدت الزبون بشيء غير موجود وسبب ذلك مشكلة.",
  "إذا استلمت المال بنفسك من الزبون بدون موافقة الإدارة.",
];

function ListCard({ title, items }: { title: string; items: string[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-3">
          {items.map((item, index) => (
            <li key={item} className="flex gap-3 text-sm leading-6">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 font-bold text-primary">
                {index + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

export default async function RulesPage() {
  await requireRep();
  return (
    <div className="min-h-[100dvh] bg-background">
      <RepToolHeader
        title="قواعد الشغل"
        description="حقوقك ومسؤولياتك كمندوب"
      />
      <main className="shell grid gap-5 py-6 sm:py-8 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <ListCard title="قواعد العمل للمندوبين" items={rules} />
        </div>
        <ListCard title="متى تنحسب العمولة؟" items={earns} />
        <ListCard title="متى لا تنحسب العمولة؟" items={notEarns} />
      </main>
    </div>
  );
}
