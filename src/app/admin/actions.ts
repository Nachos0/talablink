"use server";

import { hash } from "bcryptjs";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import {
  demoSubscription,
  SUBSCRIPTION_PRICE,
  subscriptionEnd,
} from "@/lib/billing";
import {
  firstError,
  paymentReviewSchema,
  repSchema,
  sellerSchema,
  subscriptionSchema,
} from "@/lib/validation";

export type AdminActionResult = { ok?: true; error?: string };

const permanentDeleteSchema = z.object({
  id: z.string().min(1),
  confirmation: z.string(),
});

const refresh = (slug?: string) => {
  revalidatePath("/admin");
  revalidatePath("/rep");
  if (slug) revalidatePath(`/s/${slug}`);
};

export async function saveSeller(input: unknown): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = sellerSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { id, password, ...data } = parsed.data;
  if (!id && !password) return { error: "كلمة المرور مطلوبة للبائع الجديد" };
  try {
    if (id) {
      const current = await db.seller.findUniqueOrThrow({ where: { id } });
      const subscriptionChanged = current.subscriptionStatus !== data.status;
      const now = new Date();
      await db.seller.update({
        where: { id },
        data: {
          ...data,
          selectedPlan: "six_months",
          subscriptionStatus: data.status,
          ...(subscriptionChanged && ["trial", "active"].includes(data.status)
            ? {
                pricePaid: data.status === "trial" ? 0 : SUBSCRIPTION_PRICE,
                subscriptionStartsAt: now,
                subscriptionEndsAt: subscriptionEnd(
                  now,
                  data.status as "trial" | "active",
                ),
              }
            : {}),
          ...(password ? { passwordHash: await hash(password, 10) } : {}),
        },
      });
      await db.auditLog.create({
        data: {
          actorType: "admin",
          action: "seller_updated",
          targetType: "seller",
          targetId: id,
          metadata: { repId: data.repId },
        },
      });
    } else {
      const now = new Date();
      const seller = await db.seller.create({
        data: {
          ...data,
          selectedPlan: "six_months",
          ...demoSubscription(now),
          receiptImageUrl: null,
          passwordHash: await hash(password!, 10),
        },
      });
      await db.auditLog.create({
        data: {
          actorType: "admin",
          action: "seller_created",
          targetType: "seller",
          targetId: seller.id,
        },
      });
    }
  } catch {
    return { error: "الرابط أو رقم الدخول مستخدم مسبقاً" };
  }
  refresh(data.slug);
  return { ok: true };
}

export async function toggleSeller(
  id: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  await requireAdmin();
  const seller = await db.seller.update({
    where: { id },
    data: { isActive, activatedAt: isActive ? new Date() : null },
  });
  await db.auditLog.create({
    data: {
      actorType: "admin",
      action: isActive ? "seller_activated" : "seller_deactivated",
      targetType: "seller",
      targetId: id,
    },
  });
  refresh(seller.slug);
  return { ok: true };
}

export async function deleteSeller(
  input: unknown,
): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = permanentDeleteSchema.safeParse(input);
  if (!parsed.success) return { error: "طلب الحذف غير صحيح" };
  const seller = await db.seller.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, name: true, slug: true },
  });
  if (!seller) return { error: "البائع غير موجود" };
  if (parsed.data.confirmation !== seller.name)
    return { error: "اكتب اسم البائع كما هو للتأكيد" };
  try {
    await db.$transaction([
      db.commission.deleteMany({ where: { sellerId: seller.id } }),
      db.seller.delete({ where: { id: seller.id } }),
      db.auditLog.create({
        data: {
          actorType: "admin",
          action: "seller_permanently_deleted",
          targetType: "seller",
          targetId: seller.id,
          metadata: { name: seller.name, slug: seller.slug },
        },
      }),
    ]);
  } catch {
    return { error: "تعذر حذف البائع نهائياً" };
  }
  refresh(seller.slug);
  return { ok: true };
}

export async function reviewPayment(
  input: unknown,
): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = paymentReviewSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const seller = await db.seller.findUnique({
    where: { id: parsed.data.sellerId },
  });
  if (!seller) return { error: "البائع غير موجود" };
  if (seller.paymentStatus !== "receipt_uploaded")
    return { error: "يجب رفع وصل جديد قبل مراجعة الدفع" };
  if (parsed.data.action === "reject") {
    if (!parsed.data.rejectionReason) return { error: "سبب الرفض مطلوب" };
    await db.$transaction([
      db.seller.update({
        where: { id: seller.id },
        data: {
          paymentStatus: "rejected",
          paymentVerifiedAt: null,
          paymentRejectedAt: new Date(),
          paymentRejectionReason: parsed.data.rejectionReason,
          pricePaid: 0,
          publicAccessOverride: false,
        },
      }),
      db.auditLog.create({
        data: {
          actorType: "admin",
          action: "payment_rejected",
          targetType: "seller",
          targetId: seller.id,
          metadata: { reason: parsed.data.rejectionReason },
        },
      }),
    ]);
    refresh(seller.slug);
    return { ok: true };
  }
  if (!seller.receiptImageUrl) return { error: "لا توجد صورة وصل" };
  const now = new Date();
  const endsAt = subscriptionEnd(now);
  await db.$transaction(async (tx) => {
    await tx.seller.update({
      where: { id: seller.id },
      data: {
        paymentStatus: "verified",
        paymentVerifiedAt: now,
        paymentRejectedAt: null,
        paymentRejectionReason: null,
        subscriptionStatus: "active",
        status: "active",
        selectedPlan: "six_months",
        pricePaid: SUBSCRIPTION_PRICE,
        subscriptionStartsAt: now,
        subscriptionEndsAt: endsAt,
      },
    });
    await tx.auditLog.create({
      data: {
        actorType: "admin",
        action: "payment_verified",
        targetType: "seller",
        targetId: seller.id,
      },
    });
    if (seller.repId) {
      const existing = await tx.commission.findUnique({
        where: { sellerId: seller.id },
      });
      await tx.commission.upsert({
        where: { sellerId: seller.id },
        create: {
          repId: seller.repId,
          sellerId: seller.id,
          amount: seller.commissionAmount,
          status: "approved",
          approvedAt: now,
        },
        update: {
          repId: seller.repId,
          amount: seller.commissionAmount,
          status: "approved",
          approvedAt: now,
          rejectedAt: null,
          rejectionReason: null,
        },
      });
      if (!existing)
        await tx.auditLog.create({
          data: {
            actorType: "admin",
            action: "commission_created",
            targetType: "seller",
            targetId: seller.id,
            metadata: { amount: seller.commissionAmount },
          },
        });
    }
  });
  refresh(seller.slug);
  return { ok: true };
}

export async function updateSubscription(
  input: unknown,
): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const seller = await db.seller.update({
    where: { id: parsed.data.sellerId },
    data: {
      subscriptionEndsAt: parsed.data.subscriptionEndsAt
        ? new Date(parsed.data.subscriptionEndsAt)
        : undefined,
      publicAccessOverride: parsed.data.publicAccessOverride,
    },
  });
  await db.auditLog.create({
    data: {
      actorType: "admin",
      action: "subscription_extended",
      targetType: "seller",
      targetId: seller.id,
      metadata: { endsAt: seller.subscriptionEndsAt },
    },
  });
  refresh(seller.slug);
  return { ok: true };
}

export async function setSubscriptionStatus(
  sellerId: string,
  status: "trial" | "active",
): Promise<AdminActionResult> {
  await requireAdmin();
  const now = new Date();
  const seller = await db.seller.update({
    where: { id: sellerId },
    data: {
      subscriptionStatus: status,
      status,
      paymentStatus: status === "trial" ? "unpaid" : "verified",
      paymentVerifiedAt: status === "trial" ? null : now,
      pricePaid: status === "trial" ? 0 : SUBSCRIPTION_PRICE,
      subscriptionStartsAt: now,
      subscriptionEndsAt: subscriptionEnd(now, status),
    },
  });
  await db.auditLog.create({
    data: {
      actorType: "admin",
      action: "subscription_status_changed",
      targetType: "seller",
      targetId: seller.id,
      metadata: { status },
    },
  });
  refresh(seller.slug);
  return { ok: true };
}

export async function updateCommissionStatus(
  id: string,
  status: "approved" | "rejected",
  reason?: string,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (status === "rejected" && !reason?.trim())
    return { error: "سبب الرفض مطلوب" };
  const commission = await db.commission.findUnique({ where: { id } });
  if (!commission) return { error: "العمولة غير موجودة" };
  if (commission.status !== "pending")
    return { error: "لا يمكن تغيير عمولة سبق اتخاذ قرار بشأنها" };
  await db.$transaction([
    db.commission.update({
      where: { id },
      data: {
        status,
        approvedAt: status === "approved" ? new Date() : null,
        rejectedAt: status === "rejected" ? new Date() : null,
        rejectionReason: status === "rejected" ? reason!.trim() : null,
      },
    }),
    db.auditLog.create({
      data: {
        actorType: "admin",
        action:
          status === "approved" ? "commission_approved" : "commission_rejected",
        targetType: "commission",
        targetId: id,
        metadata:
          status === "rejected" ? { reason: reason!.trim() } : undefined,
      },
    }),
  ]);
  refresh();
  return { ok: true };
}

function currentWeek() {
  const weekStart = new Date();
  weekStart.setUTCHours(0, 0, 0, 0);
  weekStart.setUTCDate(
    weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7),
  );
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
  return { weekStart, weekEnd };
}

export async function payWeeklyCommissions(
  repId: string,
): Promise<AdminActionResult> {
  await requireAdmin();
  const commissions = await db.commission.findMany({
    where: { repId, status: "approved", payoutBatchId: null },
  });
  if (!commissions.length) return { error: "لا توجد عمولات جاهزة للدفع" };
  const now = new Date();
  const { weekStart, weekEnd } = currentWeek();
  await db.$transaction(async (tx) => {
    const batch = await tx.payoutBatch.create({
      data: {
        repId,
        totalAmount: commissions.reduce((sum, item) => sum + item.amount, 0),
        status: "paid",
        weekStart,
        weekEnd,
        paidAt: now,
      },
    });
    await tx.commission.updateMany({
      where: { id: { in: commissions.map((item) => item.id) } },
      data: { status: "paid", paidAt: now, payoutBatchId: batch.id },
    });
    await tx.auditLog.create({
      data: {
        actorType: "admin",
        action: "commission_marked_paid",
        targetType: "payout_batch",
        targetId: batch.id,
        metadata: { count: commissions.length, total: batch.totalAmount },
      },
    });
  });
  refresh();
  return { ok: true };
}

export async function payAllWeeklyCommissions(): Promise<AdminActionResult> {
  await requireAdmin();
  const rows = await db.commission.findMany({
    where: { status: "approved", payoutBatchId: null },
    select: { repId: true },
    distinct: ["repId"],
  });
  if (!rows.length) return { error: "لا توجد عمولات جاهزة للدفع" };
  for (const { repId } of rows) await payWeeklyCommissions(repId);
  return { ok: true };
}

export async function resetSellerPassword(
  id: string,
  password: string,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (password.length < 8)
    return { error: "كلمة المرور لازم تكون 8 أحرف على الأقل" };
  await db.seller.update({
    where: { id },
    data: { passwordHash: await hash(password, 10) },
  });
  await db.auditLog.create({
    data: {
      actorType: "admin",
      action: "seller_password_reset",
      targetType: "seller",
      targetId: id,
    },
  });
  return { ok: true };
}

export async function saveRep(input: unknown): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = repSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { id, password, code, ...data } = parsed.data;
  if (!id && !password) return { error: "كلمة المرور مطلوبة للمندوب الجديد" };
  const repCode = code || `TL-${randomBytes(3).toString("hex").toUpperCase()}`;
  try {
    if (id)
      await db.rep.update({
        where: { id },
        data: {
          ...data,
          code: repCode,
          ...(password ? { passwordHash: await hash(password, 10) } : {}),
        },
      });
    else
      await db.rep.create({
        data: {
          ...data,
          code: repCode,
          passwordHash: await hash(password!, 10),
        },
      });
  } catch {
    return { error: "الكود أو رقم الموبايل مستخدم مسبقاً" };
  }
  refresh();
  return { ok: true };
}

export async function toggleRep(
  id: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  await requireAdmin();
  await db.rep.update({ where: { id }, data: { isActive } });
  refresh();
  return { ok: true };
}

export async function deleteRep(input: unknown): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = permanentDeleteSchema.safeParse(input);
  if (!parsed.success) return { error: "طلب الحذف غير صحيح" };
  const rep = await db.rep.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, name: true },
  });
  if (!rep) return { error: "المندوب غير موجود" };
  if (parsed.data.confirmation !== rep.name)
    return { error: "اكتب اسم المندوب كما هو للتأكيد" };
  try {
    await db.$transaction([
      db.commission.deleteMany({ where: { repId: rep.id } }),
      db.payoutBatch.deleteMany({ where: { repId: rep.id } }),
      db.rep.delete({ where: { id: rep.id } }),
      db.auditLog.create({
        data: {
          actorType: "admin",
          action: "rep_permanently_deleted",
          targetType: "rep",
          targetId: rep.id,
          metadata: { name: rep.name },
        },
      }),
    ]);
  } catch {
    return { error: "تعذر حذف المندوب نهائياً" };
  }
  refresh();
  return { ok: true };
}

// Kept for existing UI callers; the Commission row is now the source of truth.
export async function markCommissionPaid(
  sellerId: string,
  paid: boolean,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!paid) return { error: "لا يمكن إلغاء دفعة مسجلة" };
  const commission = await db.commission.findUnique({ where: { sellerId } });
  if (!commission) return { error: "لا توجد عمولة لهذا البائع" };
  if (commission.status !== "approved")
    return { error: "العمولة ليست جاهزة للدفع" };
  const paidAt = new Date();
  await db.$transaction([
    db.commission.update({
      where: { id: commission.id },
      data: { status: "paid", paidAt },
    }),
    db.auditLog.create({
      data: {
        actorType: "admin",
        action: "commission_marked_paid",
        targetType: "commission",
        targetId: commission.id,
        metadata: { amount: commission.amount },
      },
    }),
  ]);
  refresh();
  return { ok: true };
}
