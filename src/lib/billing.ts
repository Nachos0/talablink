export const SUBSCRIPTION_PRICE = 35000;
export const SUBSCRIPTION_MONTHS = 6;
export const DEMO_DAYS = 3;

export function subscriptionEnd(start: Date, plan: "trial" | "active" = "active") {
  const end = new Date(start);
  if (plan === "trial") end.setUTCDate(end.getUTCDate() + DEMO_DAYS);
  else end.setUTCMonth(end.getUTCMonth() + SUBSCRIPTION_MONTHS);
  return end;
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
  subscriptionStatus: SubscriptionStatus;
  subscriptionEndsAt: Date | null;
}) {
  return (
    seller.isActive &&
    (seller.publicAccessOverride ||
      (seller.paymentStatus === "verified" &&
        ["trial", "active"].includes(effectiveSubscriptionStatus(seller)) &&
        Boolean(
          seller.subscriptionEndsAt &&
            seller.subscriptionEndsAt.getTime() > Date.now(),
        )))
  );
}
import type { SubscriptionStatus } from "@prisma/client";
