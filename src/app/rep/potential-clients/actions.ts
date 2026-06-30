"use server";

import { hash } from "bcryptjs";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireRep } from "@/lib/auth";
import { demoSubscription } from "@/lib/billing";
import { db } from "@/lib/db";
import { closedLeadStatuses, leadExpiry, leadInstagram } from "@/lib/leads";
import {
  convertLeadSchema,
  firstError,
  potentialClientSchema,
} from "@/lib/validation";

type Result = { ok?: true; error?: string };

const refresh = () => {
  revalidatePath("/rep");
  revalidatePath("/rep/potential-clients");
  revalidatePath("/admin/potential-clients");
};

export async function savePotentialClient(input: unknown): Promise<Result> {
  const rep = await requireRep();
  const parsed = potentialClientSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { id, nextFollowUpAt, ...data } = parsed.data;
  const normalizedInstagram = leadInstagram(
    data.instagramUsername,
    data.instagramUrl,
  );
  const normalizedPhone = data.whatsappPhone || data.phone;
  if (!normalizedInstagram && !normalizedPhone)
    return { error: "أضف حساب انستغرام أو رقم موبايل صحيح" };
  const now = new Date();

  try {
    await db.$transaction(
      async (tx) => {
        await tx.potentialClient.updateMany({
          where: {
            status: { notIn: closedLeadStatuses },
            claimExpiresAt: { lte: now },
          },
          data: { status: "expired" },
        });

        if (!id) {
          const activeCount = await tx.potentialClient.count({
            where: { repId: rep.id, status: { notIn: closedLeadStatuses } },
          });
          if (activeCount >= 50)
            throw new Error(
              "وصلت للحد الأعلى من العملاء المفتوحين. حدّث الحالات القديمة حتى تضيف عملاء جدد.",
            );
        }
        const current = id
          ? await tx.potentialClient.findFirst({
              where: { id, repId: rep.id },
            })
          : null;
        if (id && !current) throw new Error("العميل غير موجود");

        const duplicate = await tx.potentialClient.findFirst({
          where: {
            id: id ? { not: id } : undefined,
            status: { notIn: closedLeadStatuses },
            OR: [
              ...(normalizedInstagram ? [{ normalizedInstagram }] : []),
              ...(normalizedPhone ? [{ normalizedPhone }] : []),
            ],
          },
        });
        if (duplicate)
          throw new Error(
            duplicate.repId === rep.id
              ? "هذا العميل موجود ضمن قائمتك."
              : "هذا العميل موجود مسبقاً ومحجوز لمندوب آخر.",
          );

        if (!id) {
          const sellers = await tx.seller.findMany({
            where: {
              OR: [
                ...(normalizedPhone
                  ? [
                      { phone: normalizedPhone },
                      { whatsappPhone: normalizedPhone },
                    ]
                  : []),
                ...(normalizedInstagram
                  ? [{ instagramUrl: { not: null } }]
                  : []),
              ],
            },
            select: {
              id: true,
              phone: true,
              whatsappPhone: true,
              instagramUrl: true,
            },
          });
          if (
            sellers.some(
              (seller) =>
                seller.phone === normalizedPhone ||
                seller.whatsappPhone === normalizedPhone ||
                leadInstagram(null, seller.instagramUrl) ===
                  normalizedInstagram,
            )
          )
            throw new Error("هذا العميل مسجل كبائع مسبقاً.");
        }

        const { status: _requestedStatus, ...editableData } = data;
        void _requestedStatus;
        const status = current?.status || "claimed";
        const values = {
          ...editableData,
          status,
          normalizedInstagram,
          normalizedPhone,
          nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt) : null,
          claimExpiresAt: current?.claimExpiresAt || leadExpiry(status, now),
          lastContactedAt: current?.lastContactedAt || null,
        };
        const lead = id
          ? await tx.potentialClient.update({
              where: { id, repId: rep.id },
              data: values,
            })
          : await tx.potentialClient.create({
              data: { ...values, repId: rep.id },
            });
        await tx.auditLog.create({
          data: {
            actorType: "rep",
            actorId: rep.id,
            action: id
              ? "potential_client_status_changed"
              : "potential_client_created",
            targetType: "potential_client",
            targetId: lead.id,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "تعذر حفظ العميل المحتمل";
    if (message.includes("هذا العميل")) {
      await db.auditLog.create({
        data: {
          actorType: "rep",
          actorId: rep.id,
          action: "potential_client_duplicate_blocked",
          targetType: "potential_client",
          metadata: { normalizedInstagram, normalizedPhone },
        },
      });
    }
    return { error: message };
  }
  refresh();
  return { ok: true };
}

export async function updatePotentialClientStatus(
  id: string,
  status: string,
): Promise<Result> {
  const rep = await requireRep();
  const value = String(status) as
    | "claimed"
    | "messaged"
    | "replied"
    | "interested"
    | "demo_sent"
    | "payment_sent"
    | "rejected"
    | "no_response";
  const allowed = [
    "claimed",
    "messaged",
    "replied",
    "interested",
    "demo_sent",
    "payment_sent",
    "rejected",
    "no_response",
  ];
  if (!allowed.includes(value)) return { error: "الحالة غير صحيحة" };
  const now = new Date();
  const updated = await db.potentialClient.updateMany({
    where: { id, repId: rep.id, status: { not: "converted" } },
    data: {
      status: value,
      lastContactedAt: value === "claimed" ? undefined : now,
      claimExpiresAt: leadExpiry(value, now),
    },
  });
  if (!updated.count) return { error: "العميل غير موجود" };
  await db.auditLog.create({
    data: {
      actorType: "rep",
      actorId: rep.id,
      action: "potential_client_status_changed",
      targetType: "potential_client",
      targetId: id,
      metadata: { status: value },
    },
  });
  refresh();
  return { ok: true };
}

export async function convertPotentialClient(input: unknown): Promise<Result> {
  const rep = await requireRep();
  const parsed = convertLeadSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    await db.$transaction(async (tx) => {
      const lead = await tx.potentialClient.findFirst({
        where: {
          id: parsed.data.leadId,
          repId: rep.id,
          status: {
            in: ["replied", "interested", "demo_sent", "payment_sent"],
          },
        },
      });
      if (!lead) throw new Error("حدّث حالة العميل إلى مهتم قبل التحويل");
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
          repId: rep.id,
          selectedPlan: "six_months",
          ...demoSubscription(now),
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
          actorType: "rep",
          actorId: rep.id,
          action: "potential_client_converted_to_seller",
          targetType: "seller",
          targetId: seller.id,
          metadata: { potentialClientId: lead.id },
        },
      });
    });
  } catch (error) {
    return {
      error:
        error instanceof Error &&
        (error.message.includes("Unique") ||
          error.message.includes("constraint"))
          ? "الرابط أو رقم الدخول مستخدم مسبقاً"
          : error instanceof Error
            ? error.message
            : "تعذر تحويل العميل",
    };
  }
  refresh();
  return { ok: true };
}
