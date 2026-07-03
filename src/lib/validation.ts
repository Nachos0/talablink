import { z } from "zod";

const webUrl = z
  .url("الرابط غير صحيح")
  .refine(
    (value) =>
      URL.canParse(value) &&
      ["http:", "https:"].includes(new URL(value).protocol),
    "استخدم رابط HTTP أو HTTPS",
  );
const optionalUrl = z
  .union([z.literal(""), webUrl, z.null()])
  .optional();
const mediaUrl = z.union([
  z.string().regex(
    /^\/api\/media\/catalog\/\d{4}\/[0-9a-f-]{36}\.(?:jpg|png|webp|avif)$/,
    "رابط الصورة غير صحيح",
  ),
  webUrl,
]);
const optionalMediaUrl = z
  .union([z.literal(""), mediaUrl, z.null()])
  .optional();
const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || null);

export const normalizePhone = (input: string) => {
  let value = input.replace(/\D/g, "");
  if (value.startsWith("00964")) value = value.slice(2);
  if (value.startsWith("07")) value = `964${value.slice(1)}`;
  else if (value.startsWith("7") && value.length === 10) value = `964${value}`;
  return value;
};

export const normalizeInstagram = (input: string) =>
  input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");

const iraqiPhone = z
  .string()
  .transform(normalizePhone)
  .pipe(z.string().regex(/^9647\d{9}$/, "اكتب رقم موبايل عراقي صحيح"));

export const sellerLoginSchema = z.object({
  phone: iraqiPhone,
  password: z.string().min(8, "كلمة المرور لازم تكون 8 أحرف على الأقل"),
});

export const adminLoginSchema = z.object({
  username: z.string().trim().min(1, "اسم المستخدم مطلوب"),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

export const repLoginSchema = sellerLoginSchema;

export const repSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "اسم المندوب مطلوب").max(80),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^(?:TL-[A-Z0-9]{4,10})?$/, "كود المندوب غير صحيح"),
  phone: iraqiPhone,
  password: z
    .string()
    .min(8, "كلمة المرور لازم تكون 8 أحرف على الأقل")
    .optional()
    .or(z.literal("")),
  isActive: z.coerce.boolean().default(true),
  notes: optionalText,
});

export const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "اسم المنتج مطلوب").max(80),
  description: optionalText,
  price: z.coerce.number().int().min(0, "السعر ما يصير سالب"),
  offerPrice: z
    .union([z.literal(""), z.null(), z.coerce.number().int().positive()])
    .optional()
    .transform((value) => value === "" || value == null ? null : value),
  imageUrl: optionalMediaUrl.transform((value) => value || null),
  imageUrls: z.array(mediaUrl).max(8, "تقدر تضيف لحد 8 صور").default([]),
  sizes: z.array(z.string().trim().min(1).max(30)).max(20, "تقدر تضيف لحد 20 مقاس").default([]).transform((values) => [...new Set(values)]),
  categoryId: optionalText,
  sortOrder: z.coerce.number().int().min(0).default(0),
  isAvailable: z.coerce.boolean().default(false),
  trackStock: z.coerce.boolean().default(false),
  stock: z.coerce.number().int().min(0, "الكمية ما تصير سالبة").default(0),
  isBestSeller: z.coerce.boolean().default(false),
}).refine(
  ({ offerPrice, price }) => offerPrice == null || offerPrice < price,
  { path: ["offerPrice"], message: "سعر العرض لازم يكون أقل من السعر الأصلي" },
);

export const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "اسم القسم مطلوب").max(50),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const storeSchema = z.object({
  name: z.string().trim().min(2, "اسم المتجر مطلوب").max(80),
  description: optionalText,
  whatsappPhone: iraqiPhone,
  logoUrl: optionalMediaUrl.transform((value) => value || null),
  bannerUrl: optionalMediaUrl.transform((value) => value || null),
  bannerType: z.enum(["image", "text"]),
  bannerText: z.string().trim().max(100).nullish().transform((value) => value || null),
  bannerEmoji: z.string().trim().max(8).nullish().transform((value) => value || null),
  bannerColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "اختار لون صحيح"),
  catalogTheme: z.enum(["default", "fashion", "menu"]),
  cardStyle: z.enum(["classic", "minimal", "horizontal"]),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "اختار لون صحيح"),
  isActive: z.coerce.boolean().default(false),
});

export const sellerSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "اسم المتجر مطلوب").max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "استخدم أحرف إنكليزية صغيرة وأرقام وشرطة فقط",
    ),
  description: optionalText,
  whatsappPhone: iraqiPhone,
  logoUrl: optionalMediaUrl.transform((value) => value || null),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#2557d6"),
  phone: iraqiPhone,
  password: z
    .string()
    .min(8, "كلمة المرور لازم تكون 8 أحرف على الأقل")
    .optional()
    .or(z.literal("")),
  status: z.enum(["trial", "active", "expired", "suspended"]),
  isActive: z.coerce.boolean().default(false),
  monthlyFee: z
    .union([z.literal(""), z.coerce.number().int().min(0), z.null()])
    .optional()
    .transform((value) => (value === "" ? null : value)),
  notes: optionalText,
  repId: optionalText,
  commissionAmount: z.coerce.number().int().min(0).default(10000),
  selectedPlan: z
    .enum(["launch_3_months", "six_months", "renewal_6_months"])
    .default("six_months"),
  pricePaid: z.coerce.number().int().min(0).default(35000),
  city: optionalText,
  niche: optionalText,
  instagramUrl: optionalUrl.transform((value) => value || null),
  clientNotes: optionalText,
});

export const receiptSchema = z.object({
  sellerId: z.string().min(1),
  receiptImageUrl: mediaUrl,
});

export const paymentReviewSchema = z.object({
  sellerId: z.string().min(1),
  action: z.enum(["verify", "reject"]),
  rejectionReason: optionalText,
});

export const subscriptionSchema = z.object({
  sellerId: z.string().min(1),
  subscriptionEndsAt: z
    .union([z.literal(""), z.iso.datetime(), z.null()])
    .optional(),
  publicAccessOverride: z.coerce.boolean().default(false),
});

const optionalLeadPhone = z
  .string()
  .trim()
  .transform((value) => (value ? normalizePhone(value) : null))
  .pipe(
    z
      .string()
      .regex(/^9647\d{9}$/, "اكتب رقم موبايل عراقي صحيح")
      .nullable(),
  );

export const potentialClientSchema = z
  .object({
    id: z.string().optional(),
    businessName: z.string().trim().min(2, "اسم النشاط مطلوب").max(100),
    instagramUsername: optionalText,
    instagramUrl: optionalUrl.transform((value) => value || null),
    whatsappPhone: optionalLeadPhone,
    phone: optionalLeadPhone,
    city: optionalText,
    niche: optionalText,
    notes: optionalText,
    status: z
      .enum([
        "claimed",
        "messaged",
        "replied",
        "interested",
        "demo_sent",
        "payment_sent",
        "converted",
        "rejected",
        "no_response",
        "expired",
      ])
      .default("claimed"),
    priority: z.enum(["low", "medium", "high"]).default("medium"),
    nextFollowUpAt: z
      .union([
        z.literal(""),
        z
          .string()
          .refine(
            (value) => !Number.isNaN(Date.parse(value)),
            "التاريخ غير صحيح",
          ),
        z.null(),
      ])
      .optional(),
  })
  .refine(
    (value) =>
      value.instagramUsername ||
      value.instagramUrl ||
      value.whatsappPhone ||
      value.phone,
    { message: "أضف حساب انستغرام أو رقم موبايل" },
  );

export const convertLeadSchema = z.object({
  leadId: z.string().min(1),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "الرابط غير صحيح"),
  phone: iraqiPhone,
  password: z.string().min(8, "كلمة المرور لازم تكون 8 أحرف على الأقل"),
});

export type ProductInput = z.input<typeof productSchema>;
export type ProductOutput = z.output<typeof productSchema>;
export type CategoryInput = z.input<typeof categorySchema>;
export type CategoryOutput = z.output<typeof categorySchema>;
export type StoreInput = z.input<typeof storeSchema>;
export type StoreOutput = z.output<typeof storeSchema>;
export type SellerInput = z.input<typeof sellerSchema>;
export type SellerOutput = z.output<typeof sellerSchema>;
export type RepInput = z.input<typeof repSchema>;
export type RepOutput = z.output<typeof repSchema>;

export const firstError = (error: z.ZodError) =>
  error.issues[0]?.message || "البيانات غير صحيحة";
