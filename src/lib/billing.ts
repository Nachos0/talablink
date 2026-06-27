export const SUBSCRIPTION_PRICE = 35000;
export const SUBSCRIPTION_MONTHS = 6;

export function subscriptionEnd(start: Date) {
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + SUBSCRIPTION_MONTHS);
  return end;
}

export function effectiveSubscriptionStatus(seller: {
  subscriptionStatus: SubscriptionStatus;
  subscriptionEndsAt: Date | null;
}) {
  return seller.subscriptionStatus === "active" &&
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
  setupStatus: string;
  subscriptionEndsAt: Date | null;
}) {
  return (
    seller.isActive &&
    (seller.publicAccessOverride ||
      (seller.paymentStatus === "verified" &&
        effectiveSubscriptionStatus(seller) === "active" &&
        Boolean(
          seller.subscriptionEndsAt &&
            seller.subscriptionEndsAt.getTime() > Date.now(),
        ) &&
        (seller.setupStatus === "completed" ||
          seller.setupStatus === "quality_approved")))
  );
}
import type { SubscriptionStatus } from "@prisma/client";
