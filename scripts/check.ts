import assert from "node:assert/strict";
import {
  catalogIsAvailable,
  DEMO_DAYS,
  demoSubscription,
  effectiveSubscriptionStatus,
  SUBSCRIPTION_MONTHS,
  SUBSCRIPTION_PRICE,
  subscriptionEnd,
} from "../src/lib/billing";
import { leadExpiry, leadInstagram } from "../src/lib/leads";
import {
  normalizePhone,
  productSchema,
  receiptSchema,
  sellerSchema,
  storeSchema,
} from "../src/lib/validation";
import { pooledDatabaseUrl, runtimeDatabaseUrl } from "../src/lib/db";
import { developmentSellerLogin, secureEqual } from "../src/lib/auth";
import { isRateLimited } from "../src/lib/rate-limit";
import { contrastText, mediaUrl } from "../src/lib/utils";
import { validUpload } from "../src/app/api/uploads/route";
import { atStockLimit, canOrder, nextQuantity } from "../src/lib/inventory";
import { orderRequestSchema } from "../src/lib/orders";
import { isMobileDevice, whatsappUrl } from "../src/lib/whatsapp";

assert.equal(normalizePhone("0770 123 4567"), "9647701234567");
assert.equal(normalizePhone("+964 780 123 4567"), "9647801234567");
const pooled = new URL(pooledDatabaseUrl("postgresql://user:pass@pooler.example.com:6543/postgres")!);
assert.equal(pooled.searchParams.get("pgbouncer"), "true");
assert.equal(pooled.searchParams.get("connection_limit"), "5");
assert.equal(
  new URL(
    pooledDatabaseUrl(
      "postgresql://user:pass@pooler.example.com:6543/postgres?connection_limit=1",
    )!,
  ).searchParams.get("connection_limit"),
  "5",
);
assert.equal(
  runtimeDatabaseUrl(
    "postgresql://user:pass@pooler.example.com:6543/postgres",
    "",
  )?.includes("connection_limit=5"),
  true,
);
const session = new URL(
  runtimeDatabaseUrl(
    "postgresql://user:pass@pooler.example.com:6543/postgres",
    "postgresql://user:pass@aws-1.pooler.supabase.com:5432/postgres",
  )!,
);
assert.equal(session.port, "5432");
assert.equal(session.searchParams.get("connection_limit"), "5");
assert.equal(secureEqual("same", "same"), true);
assert.equal(secureEqual("same", "different"), false);
assert.equal(developmentSellerLogin({
  NODE_ENV: "production",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  DEV_SELLER_SLUG: "seller",
  DEV_SELLER_PHONE: "07701234567",
  DEV_SELLER_PASSWORD: "password",
}), null);
assert.equal(developmentSellerLogin({
  NODE_ENV: "development",
  NEXT_PUBLIC_APP_URL: "https://example.com",
  DEV_SELLER_SLUG: "seller",
  DEV_SELLER_PHONE: "07701234567",
  DEV_SELLER_PASSWORD: "password",
}), null);
assert.deepEqual(developmentSellerLogin({
  NODE_ENV: "development",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  DEV_SELLER_SLUG: "seller",
  DEV_SELLER_PHONE: "07701234567",
  DEV_SELLER_PASSWORD: "password",
}), { slug: "seller", phone: "07701234567", password: "password" });
assert.equal(isRateLimited("test", 2, 1000, 0), false);
assert.equal(isRateLimited("test", 2, 1000, 1), false);
assert.equal(isRateLimited("test", 2, 1000, 2), true);
assert.equal(isRateLimited("test", 2, 1000, 1000), false);
assert.equal(validUpload(new File(["x"], "test.jpg", { type: "image/jpeg" })), true);
assert.equal(validUpload(new File(["x"], "test.svg", { type: "image/svg+xml" })), false);
assert.equal(validUpload(new File([], "empty.jpg", { type: "image/jpeg" })), false);
assert.equal(
  mediaUrl("http://localhost:3000/api/media/catalog/2026/test.webp"),
  "/api/media/catalog/2026/test.webp",
);
assert.equal(contrastText("#ffffff"), "#18181b");
assert.equal(contrastText("#000000"), "#ffffff");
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
  imageUrls: [],
  sizes: [],
  categoryId: "",
  isAvailable: true,
});
assert.equal(productSchema.safeParse(product).success, true);
assert.equal(product.offerPrice, null);
assert.equal(product.trackStock, false);
assert.equal(product.stock, 0);
assert.equal(productSchema.safeParse({ ...product, trackStock: true, stock: -1 }).success, false);
assert.equal(productSchema.safeParse({ ...product, offerPrice: 0 }).success, false);
assert.equal(productSchema.safeParse({ ...product, imageUrls: Array(9).fill("https://example.com/image.jpg") }).success, false);
const tracked = { isAvailable: true, trackStock: true, stock: 2 };
assert.equal(canOrder(tracked), true);
assert.equal(canOrder({ ...tracked, stock: 0 }), false);
assert.equal(nextQuantity(tracked, 2, 1), 2);
assert.equal(atStockLimit(tracked, 2), true);
assert.equal(orderRequestSchema.safeParse({
  sellerSlug: "store",
  items: [{ id: "product-1", quantity: 2, size: "XL طويل", imageIndex: 1 }],
  customer: { name: "علي", phone: "07701234567", area: "المنصور", landmark: "قرب المجمع" },
}).success, true);
assert.equal(isMobileDevice("Mozilla/5.0 (Linux; Android 15)"), true);
assert.equal(whatsappUrl("9647700000000", "hello", true), "whatsapp://send?phone=9647700000000&text=hello");
assert.equal(whatsappUrl("9647700000000", "hello", false), "https://web.whatsapp.com/send?phone=9647700000000&text=hello");
assert.equal(
  receiptSchema.safeParse({
    sellerId: "seller-1",
    receiptImageUrl:
      "/api/media/catalog/2026/123e4567-e89b-12d3-a456-426614174000.webp",
  }).success,
  true,
);
assert.equal(
  storeSchema.safeParse({
    name: "Test store",
    whatsappPhone: "07701234567",
    logoUrl: "",
    bannerUrl: "",
    bannerType: "text",
    bannerText: "هلا بيكم",
    bannerEmoji: "👋",
    bannerColor: "#0f766e",
    catalogTheme: "menu",
    cardStyle: "classic",
    primaryColor: "#168348",
    isActive: true,
  }).success,
  true,
);
assert.equal(
  storeSchema.safeParse({
    name: "Test store",
    whatsappPhone: "07701234567",
    bannerType: "text",
    bannerColor: "#0f766e",
    catalogTheme: "unknown",
    cardStyle: "classic",
    primaryColor: "#168348",
    isActive: true,
  }).success,
  false,
);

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
assert.equal(
  sellerSchema.safeParse({
    ...seller,
    logoUrl:
      "/api/media/catalog/2026/123e4567-e89b-12d3-a456-426614174000.webp",
  }).success,
  true,
);
assert.equal(
  sellerSchema.safeParse({ ...seller, instagramUrl: "not-a-url" }).success,
  false,
);

assert.equal(SUBSCRIPTION_PRICE, 35000);
assert.equal(SUBSCRIPTION_MONTHS, 6);
assert.equal(DEMO_DAYS, 7);
const demo = demoSubscription(new Date("2026-01-15T00:00:00Z"));
assert.equal(demo.paymentStatus, "unpaid");
assert.equal(demo.isActive, true);
assert.equal(demo.subscriptionEndsAt.toISOString(), "2026-01-22T00:00:00.000Z");
assert.equal(
  subscriptionEnd(new Date("2026-01-15T00:00:00Z")).toISOString(),
  "2026-07-15T00:00:00.000Z",
);
assert.equal(
  subscriptionEnd(new Date("2026-01-15T00:00:00Z"), "trial").toISOString(),
  "2026-01-22T00:00:00.000Z",
);
assert.equal(
  catalogIsAvailable({
    isActive: true,
    publicAccessOverride: false,
    paymentStatus: "verified",
    subscriptionStatus: "active",
    subscriptionEndsAt: new Date(Date.now() + 60_000),
  }),
  true,
);
assert.equal(
  effectiveSubscriptionStatus({
    subscriptionStatus: "trial",
    subscriptionEndsAt: new Date(Date.now() - 60_000),
  }),
  "expired",
);
assert.equal(
  catalogIsAvailable({
    isActive: true,
    publicAccessOverride: false,
    paymentStatus: "unpaid",
    subscriptionStatus: "active",
    subscriptionEndsAt: new Date(Date.now() + 60_000),
  }),
  false,
);
assert.equal(
  catalogIsAvailable({
    isActive: true,
    publicAccessOverride: true,
    paymentStatus: "rejected",
    paymentRejectedAt: new Date(),
    subscriptionStatus: "trial",
    subscriptionEndsAt: new Date(Date.now() + 60_000),
  }),
  false,
);
assert.equal(
  catalogIsAvailable({
    isActive: true,
    publicAccessOverride: false,
    paymentStatus: "receipt_uploaded",
    paymentRejectedAt: new Date(),
    subscriptionStatus: "trial",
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
    subscriptionEndsAt: new Date(Date.now() - 60_000),
  }),
  false,
);
assert.equal(
  catalogIsAvailable({
    isActive: true,
    publicAccessOverride: false,
    paymentStatus: "unpaid",
    subscriptionStatus: "trial",
    subscriptionEndsAt: new Date(Date.now() + 60_000),
  }),
  true,
);
assert.equal(
  catalogIsAvailable({
    isActive: false,
    publicAccessOverride: false,
    paymentStatus: "unpaid",
    subscriptionStatus: "trial",
    subscriptionEndsAt: null,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
  }),
  true,
);
assert.equal(
  catalogIsAvailable({
    isActive: false,
    publicAccessOverride: false,
    paymentStatus: "unpaid",
    subscriptionStatus: "trial",
    subscriptionEndsAt: null,
    createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
  }),
  false,
);

console.log("Core validation checks passed.");
