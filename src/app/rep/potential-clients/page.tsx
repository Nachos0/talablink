import { PotentialClients } from "@/components/potential-clients";
import { RepToolHeader } from "@/components/rep-tool-header";
import { requireRep } from "@/lib/auth";
import { db } from "@/lib/db";
import { closedLeadStatuses } from "@/lib/leads";

export const metadata = { title: "العملاء المحتملين" };

export default async function PotentialClientsPage() {
  const rep = await requireRep();
  await db.potentialClient.updateMany({
    where: {
      repId: rep.id,
      status: { notIn: closedLeadStatuses },
      claimExpiresAt: { lte: new Date() },
    },
    data: { status: "expired" },
  });
  const leads = await db.potentialClient.findMany({
    where: { repId: rep.id },
    orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
  });
  return (
    <div className="min-h-[100dvh] bg-background">
      <RepToolHeader
        title="العملاء المحتملين"
        description="احجز العميل قبل المراسلة وتابع كل فرصة"
      />
      <main className="shell py-6 sm:py-8">
        <PotentialClients
          leads={leads.map((lead) => ({
            ...lead,
            lastContactedAt: lead.lastContactedAt?.toISOString() || null,
            nextFollowUpAt: lead.nextFollowUpAt?.toISOString() || null,
            createdAt: lead.createdAt.toISOString(),
          }))}
        />
      </main>
    </div>
  );
}
