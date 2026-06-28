import { RepToolHeader } from "@/components/rep-tool-header";
import { requireRep } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const sections = [
  {
    title: "شنو نبيع؟",
    items: [
      "ما نبيع موقع فقط. نبيع طريقة أسهل للطلب.",
      "الزبون يفتح الرابط، يشوف المنتجات، يختار ويرسل طلب واتساب جاهز.",
      "الجملة الأساسية: نرتبلك الطلبات ونقلل أسئلة الدايركت.",
    ],
  },
  {
    title: "منو أفضل زبون؟",
    items: [
      "صفحات التجميل ذات المنتجات الكثيرة",
      "المطاعم والكافيهات ذات المنيو غير المرتب",
      "صفحات الملابس والإكسسوارات",
      "الأكل المنزلي والكيك والعطور",
      "أي بائع يستلم طلبات على واتساب",
    ],
  },
  {
    title: "منو لا تضيع وقتك وياه؟",
    items: [
      "صفحات صغيرة جداً وما بيها نشاط",
      "علامات كبيرة عندها موقع أو تطبيق كامل",
      "من يطلب شغل مجاني فقط",
      "من يرفض إرسال المنتجات والأسعار",
      "من عنده رابط طلب جيد وما عنده مشكلة وياه",
    ],
  },
  {
    title: "طريقة الشغل اليومية",
    items: [
      "دور على بائعين بانستغرام وفيسبوك وتيك توك.",
      "قبل المراسلة، افحص وأضف العميل المحتمل.",
      "إذا غير محجوز، احجزه وأرسل أول رسالة.",
      "إذا رد، أرسل ديمو واجمع معلومات المتجر.",
      "الزبون يدفع لحساب الإدارة وترفع الوصل.",
      "الإدارة تؤكد الدفع وتصير العمولة معتمدة.",
    ],
  },
  {
    title: "معلومات تجمعها من الزبون",
    items: [
      "اسم المتجر ورقم واتساب الطلبات",
      "انستا أو فيسبوك والمدينة ونوع النشاط",
      "المنتجات والأسعار وصورها",
      "الشعار إن وجد",
    ],
  },
  {
    title: "ممنوعات",
    items: [
      "ممنوع تستلم فلوس بنفسك.",
      "ممنوع توعد بتطبيق موبايل أو توصيل.",
      "ممنوع تضمن زيادة المبيعات.",
      "ممنوع تقول مجاني.",
      "ممنوع تراسل عميل محجوز.",
    ],
  },
];

export default async function TrainingPage() {
  await requireRep();
  return (
    <div className="min-h-[100dvh] bg-background">
      <RepToolHeader
        title="طريقة البيع"
        description="خطوات عملية من البحث إلى العمولة"
      />
      <main className="shell grid gap-4 py-6 sm:py-8 md:grid-cols-2">
        {sections.map((section) => (
          <Card key={section.title}>
            <CardHeader>
              <CardTitle>{section.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm leading-6">
                {section.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                    {item}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </main>
    </div>
  );
}
