import { RepDashboard } from "@/components/rep-dashboard";
import { requireRep } from "@/lib/auth";
import { effectiveSubscriptionStatus } from "@/lib/billing";
import { db } from "@/lib/db";

export const metadata = { title: "لوحة المندوب" };

export default async function RepPage() {
  const rep = await requireRep();
  const sellers = await db.seller.findMany({
    where: { repId: rep.id },
    include: {
      commission: { select: { amount: true, status: true } },
      products: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });
  const paymentInstructions =
    process.env.PAYMENT_INSTRUCTIONS_AR ||
    "لإكمال تفعيل الكتالوك، يرجى تحويل مبلغ ٣٥,٠٠٠ دينار إلى الحساب التالي:\n[ضع معلومات الحساب هنا]\nبعد التحويل، أرسل صورة الوصل حتى يتم تفعيل الرابط.";
  return (
    <RepDashboard
      rep={{ name: rep.name, code: rep.code }}
      paymentInstructions={paymentInstructions}
      sellers={sellers.map(
        ({
          id,
          name,
          slug,
          description,
          whatsappPhone,
          logoUrl,
          primaryColor,
          phone,
          isActive,
          subscriptionStatus,
          subscriptionEndsAt,
          paymentStatus,
          setupStatus,
          selectedPlan,
          pricePaid,
          receiptImageUrl,
          city,
          niche,
          instagramUrl,
          clientNotes,
          createdAt,
          commission,
          products,
        }) => ({
          id,
          name,
          slug,
          description,
          whatsappPhone,
          logoUrl,
          primaryColor,
          phone,
          isActive,
          subscriptionStatus: effectiveSubscriptionStatus({
            subscriptionStatus,
            subscriptionEndsAt,
          }),
          paymentStatus,
          setupStatus,
          selectedPlan,
          pricePaid,
          receiptImageUrl,
          city,
          niche,
          instagramUrl,
          clientNotes,
          createdAt: createdAt.toISOString(),
          commission,
          products,
        }),
      )}
    />
  );
}
