import type { PotentialClientStatus } from "@prisma/client";
import { normalizeInstagram } from "@/lib/validation";

export const closedLeadStatuses: PotentialClientStatus[] = [
  "converted",
  "rejected",
  "no_response",
  "expired",
];

export function leadInstagram(username?: string | null, url?: string | null) {
  const value = username || url;
  return value ? normalizeInstagram(value) || null : null;
}

export function leadExpiry(status: PotentialClientStatus, now = new Date()) {
  const hours =
    status === "claimed"
      ? 48
      : status === "messaged"
        ? 96
        : status === "interested" || status === "demo_sent"
          ? 168
          : null;
  return hours ? new Date(now.getTime() + hours * 60 * 60 * 1000) : null;
}
