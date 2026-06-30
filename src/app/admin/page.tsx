import { AdminDashboard } from "@/components/admin-dashboard";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { effectiveSubscriptionStatus } from "@/lib/billing";
import { appUrl } from "@/lib/utils";

export const metadata = { title: "لوحة الإدارة" };

export default async function AdminPage() {
  await requireAdmin();
  const [sellers, reps] = await Promise.all([
    db.seller.findMany({
      include: {
        _count: { select: { products: true } },
        rep: { select: { name: true, phone: true } },
        commission: { select: { id: true, amount: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.rep.findMany({
      include: {
        sellers: {
          select: {
            id: true,
            name: true,
            commission: { select: { amount: true, status: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return (
    <AdminDashboard
      baseUrl={appUrl()}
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
          status,
          isActive,
          monthlyFee,
          notes,
          createdAt,
          repId,
          commissionAmount,
          commissionPaidAt,
          _count,
        }) => ({
          id,
          name,
          slug,
          description,
          whatsappPhone,
          logoUrl,
          primaryColor,
          phone,
          status,
          isActive,
          monthlyFee,
          notes,
          repId,
          commissionAmount,
          commissionPaidAt: commissionPaidAt?.toISOString() || null,
          createdAt: createdAt.toISOString(),
          productCount: _count.products,
        }),
      )}
      reps={reps.map((rep) => ({
        id: rep.id,
        name: rep.name,
        code: rep.code,
        phone: rep.phone,
        isActive: rep.isActive,
        notes: rep.notes,
        sellers: rep.sellers,
      }))}
      billingSellers={sellers.map((seller) => ({
        id: seller.id,
        name: seller.name,
        phone: seller.phone,
        slug: seller.slug,
        repId: seller.repId,
        repName: seller.rep?.name || null,
        repPhone: seller.rep?.phone || null,
        selectedPlan: seller.selectedPlan,
        pricePaid: seller.paymentStatus === "verified" ? seller.pricePaid : 0,
        paymentStatus: seller.paymentStatus,
        subscriptionStatus: effectiveSubscriptionStatus(seller),
        subscriptionEndsAt: seller.subscriptionEndsAt?.toISOString() || null,
        receiptImageUrl: seller.receiptImageUrl,
        paymentRejectionReason: seller.paymentRejectionReason,
        isActive: seller.isActive,
        publicAccessOverride: seller.publicAccessOverride,
        commission: seller.commission,
      }))}
    />
  );
}
