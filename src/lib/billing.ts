export const SUBSCRIPTION_PRICE = 35000;
export const SUBSCRIPTION_MONTHS = 6;
export const DEMO_DAYS = 7;

export function subscriptionEnd(start: Date, plan: "trial" | "active" = "active") {
  const end = new Date(start);
  if (plan === "trial") end.setUTCDate(end.getUTCDate() + DEMO_DAYS);
  else end.setUTCMonth(end.getUTCMonth() + SUBSCRIPTION_MONTHS);
  return end;
}

export function demoSubscription(start = new Date()) {
  return {
    status: "trial" as const,
    subscriptionStatus: "trial" as const,
    paymentStatus: "unpaid" as const,
    paymentVerifiedAt: null,
    pricePaid: 0,
    isActive: true,
    subscriptionStartsAt: start,
    subscriptionEndsAt: subscriptionEnd(start, "trial"),
  };
}

export function effectiveSubscriptionStatus(seller: {
  subscriptionStatus: SubscriptionStatus;
  subscriptionEndsAt: Date | null;
}) {
  return ["trial", "active"].includes(seller.subscriptionStatus) &&
    seller.subscriptionEndsAt &&
    seller.subscriptionEndsAt.getTime() <= Date.now()
    ? "expired"
    : seller.subscriptionStatus;
}

export function catalogIsAvailable(seller: {
  isActive: boolean;
  publicAccessOverride: boolean;
  paymentStatus: string;
  paymentRejectedAt?: Date | null;
  subscriptionStatus: SubscriptionStatus;
  subscriptionEndsAt: Date | null;
  createdAt?: Date;
}) {
  const legacyTrial = seller.subscriptionStatus === "trial" && !seller.subscriptionEndsAt;
  const subscriptionEndsAt = legacyTrial && seller.createdAt
    ? subscriptionEnd(seller.createdAt, "trial")
    : seller.subscriptionEndsAt;
  const status = effectiveSubscriptionStatus({ ...seller, subscriptionEndsAt });
  const paymentRejected = seller.paymentStatus === "rejected" || Boolean(seller.paymentRejectedAt);
  return (
    (seller.isActive || legacyTrial) &&
    !paymentRejected &&
    (seller.publicAccessOverride ||
      ((status === "trial" ||
        (status === "active" && seller.paymentStatus === "verified")) &&
        Boolean(
          subscriptionEndsAt &&
            subscriptionEndsAt.getTime() > Date.now(),
        )))
  );
}
import type { SubscriptionStatus } from "@prisma/client";
