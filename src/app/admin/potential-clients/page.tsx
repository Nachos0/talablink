import { AdminPotentialClients } from "@/components/admin-potential-clients";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "العملاء المحتملين" };

export default async function AdminPotentialClientsPage() {
  await requireAdmin();
  const [leads, reps] = await Promise.all([
    db.potentialClient.findMany({
      include: { rep: { select: { name: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    db.rep.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return (
    <AdminPotentialClients
      reps={reps}
      leads={leads.map((lead) => ({
        id: lead.id,
        repId: lead.repId,
        repName: lead.rep.name,
        businessName: lead.businessName,
        instagramUsername: lead.instagramUsername,
        instagramUrl: lead.instagramUrl,
        whatsappPhone: lead.whatsappPhone,
        phone: lead.phone,
        city: lead.city,
        niche: lead.niche,
        notes: lead.notes,
        status: lead.status,
        priority: lead.priority,
        lastContactedAt: lead.lastContactedAt?.toISOString() || null,
        nextFollowUpAt: lead.nextFollowUpAt?.toISOString() || null,
        createdAt: lead.createdAt.toISOString(),
      }))}
    />
  );
}
