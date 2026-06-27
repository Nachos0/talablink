import assert from "node:assert/strict";
import {
  catalogIsAvailable,
  SUBSCRIPTION_MONTHS,
  SUBSCRIPTION_PRICE,
  subscriptionEnd,
} from "../src/lib/billing";
import { leadExpiry, leadInstagram } from "../src/lib/leads";
import {
  normalizePhone,
  productSchema,
  sellerSchema,
} from "../src/lib/validation";

assert.equal(normalizePhone("0770 123 4567"), "9647701234567");
assert.equal(normalizePhone("+964 780 123 4567"), "9647801234567");
assert.equal(
  leadInstagram(null, "https://www.instagram.com/My.Store/"),
  "my.store",
);
assert.equal(
  leadExpiry("claimed", new Date("2026-01-01T00:00:00Z"))?.toISOString(),
  "2026-01-03T00:00:00.000Z",
);
assert.equal(
  sellerSchema.safeParse({
    name: "Test",
    slug: "not safe",
    whatsappPhone: "07701234567",
    phone: "07701234567",
    status: "trial",
    isActive: true,
  }).success,
  false,
);

const product = productSchema.parse({
  name: "Test product",
  description: "",
  price: 1000,
  imageUrl: "",
  categoryId: "",
  isAvailable: true,
});
assert.equal(productSchema.safeParse(product).success, true);

const seller = sellerSchema.parse({
  name: "Test store",
  slug: "test-store",
  description: "",
  whatsappPhone: "07701234567",
  logoUrl: "",
  primaryColor: "#168348",
  phone: "07701234567",
  password: "",
  status: "active",
  isActive: true,
  monthlyFee: "",
  notes: "",
});
assert.equal(sellerSchema.safeParse(seller).success, true);

assert.equal(SUBSCRIPTION_PRICE, 35000);
assert.equal(SUBSCRIPTION_MONTHS, 6);
assert.equal(
  subscriptionEnd(new Date("2026-01-15T00:00:00Z")).toISOString(),
  "2026-07-15T00:00:00.000Z",
);
assert.equal(
  catalogIsAvailable({
    isActive: true,
    publicAccessOverride: false,
    paymentStatus: "verified",
    subscriptionStatus: "active",
    setupStatus: "completed",
    subscriptionEndsAt: new Date(Date.now() + 60_000),
  }),
  true,
);
assert.equal(
  catalogIsAvailable({
    isActive: true,
    publicAccessOverride: false,
    paymentStatus: "unpaid",
    subscriptionStatus: "active",
    setupStatus: "quality_approved",
    subscriptionEndsAt: new Date(Date.now() + 60_000),
  }),
  false,
);
assert.equal(
  catalogIsAvailable({
    isActive: true,
    publicAccessOverride: false,
    paymentStatus: "verified",
    subscriptionStatus: "active",
    setupStatus: "quality_approved",
    subscriptionEndsAt: new Date(Date.now() - 60_000),
  }),
  false,
);

console.log("Core validation checks passed.");
