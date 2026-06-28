"use server";

import { revalidatePath } from "next/cache";
import { hash } from "bcryptjs";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { subscriptionEnd } from "@/lib/billing";
import { convertLeadSchema, firstError } from "@/lib/validation";

type Result = { ok?: true; error?: string };

const refresh = () => {
  revalidatePath("/admin/potential-clients");
  revalidatePath("/rep/potential-clients");
};

export async function reassignPotentialClient(
  id: string,
  repId: string,
): Promise<Result> {
  await requireAdmin();
  const rep = await db.rep.findUnique({ where: { id: repId } });
  if (!rep?.isActive) return { error: "المندوب غير موجود أو متوقف" };
  const updated = await db.potentialClient.updateMany({
    where: { id, status: { not: "converted" } },
    data: {
      repId,
      status: "claimed",
      claimExpiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
    },
  });
  if (!updated.count) return { error: "لا يمكن إعادة تعيين عميل تم تحويله" };
  await db.$transaction([
    db.auditLog.create({
      data: {
        actorType: "admin",
        action: "potential_client_reassigned",
        targetType: "potential_client",
        targetId: id,
        metadata: { repId },
      },
    }),
  ]);
  refresh();
  return { ok: true };
}

export async function releasePotentialClient(id: string): Promise<Result> {
  await requireAdmin();
  const updated = await db.potentialClient.updateMany({
    where: { id, status: { not: "converted" } },
    data: { status: "expired", claimExpiresAt: null },
  });
  if (!updated.count) return { error: "لا يمكن تحرير عميل تم تحويله" };
  await db.$transaction([
    db.auditLog.create({
      data: {
        actorType: "admin",
        action: "potential_client_released",
        targetType: "potential_client",
        targetId: id,
      },
    }),
  ]);
  refresh();
  return { ok: true };
}

export async function deletePotentialClient(id: string): Promise<Result> {
  await requireAdmin();
  const deleted = await db.potentialClient.deleteMany({
    where: { id, status: { not: "converted" } },
  });
  if (!deleted.count) return { error: "لا يمكن حذف عميل تم تحويله" };
  refresh();
  return { ok: true };
}

export async function convertPotentialClientAsAdmin(
  input: unknown,
): Promise<Result> {
  await requireAdmin();
  const parsed = convertLeadSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    await db.$transaction(async (tx) => {
      const lead = await tx.potentialClient.findUnique({
        where: { id: parsed.data.leadId },
      });
      if (!lead || lead.status === "converted")
        throw new Error("العميل غير موجود");
      const now = new Date();
      const seller = await tx.seller.create({
        data: {
          name: lead.businessName,
          slug: parsed.data.slug,
          phone: parsed.data.phone,
          whatsappPhone: lead.whatsappPhone || lead.phone || parsed.data.phone,
          passwordHash: await hash(parsed.data.password, 10),
          instagramUrl: lead.instagramUrl,
          city: lead.city,
          niche: lead.niche,
          clientNotes: lead.notes,
          repId: lead.repId,
          selectedPlan: "six_months",
          pricePaid: 0,
          status: "trial",
          subscriptionStatus: "trial",
          paymentStatus: "verified",
          paymentVerifiedAt: now,
          subscriptionStartsAt: now,
          subscriptionEndsAt: subscriptionEnd(now, "trial"),
          isActive: true,
        },
      });
      await tx.potentialClient.update({
        where: { id: lead.id },
        data: {
          sellerId: seller.id,
          status: "converted",
          claimExpiresAt: null,
        },
      });
      await tx.auditLog.create({
        data: {
          actorType: "admin",
          action: "potential_client_converted_to_seller",
          targetType: "seller",
          targetId: seller.id,
          metadata: { potentialClientId: lead.id },
        },
      });
    });
  } catch {
    return { error: "الرابط أو رقم الدخول مستخدم مسبقاً" };
  }
  refresh();
  return { ok: true };
}
