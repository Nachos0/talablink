export type OrderLinkItem = { id: string; quantity: number; size: string; imageIndex: number };
export type OrderLinkPayload = {
  items: OrderLinkItem[];
  customer: { name: string; area: string; landmark: string };
};

export const encodeOrder = (payload: OrderLinkPayload) =>
  btoa(encodeURIComponent(JSON.stringify(payload)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

export const decodeOrder = (value: string | null): OrderLinkPayload | null => {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(atob(value.replaceAll("-", "+").replaceAll("_", "/"))));
    if (!parsed || typeof parsed !== "object" || !("items" in parsed) || !("customer" in parsed)) return null;
    const payload = parsed as { items: unknown; customer: unknown };
    if (!Array.isArray(payload.items) || !payload.customer || typeof payload.customer !== "object") return null;
    const customer = payload.customer as Record<string, unknown>;
    if (![customer.name, customer.area, customer.landmark].every((value) => typeof value === "string" && value.length <= 160)) return null;
    return {
      items: payload.items.filter((item): item is OrderLinkItem =>
          Boolean(item) &&
          typeof item.id === "string" &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0 &&
          typeof item.size === "string" &&
          Number.isInteger(item.imageIndex) &&
          item.imageIndex >= 0,
        ),
      customer: { name: customer.name as string, area: customer.area as string, landmark: customer.landmark as string },
    };
  } catch {
    return null;
  }
};
