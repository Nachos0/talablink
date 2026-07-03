import { z } from "zod";
import { normalizePhone } from "@/lib/validation";

export const orderRequestSchema = z.object({
  sellerSlug: z.string().min(1),
  customer: z.object({
    name: z.string().trim().min(2, "الاسم مطلوب").max(80),
    phone: z.string().trim().transform(normalizePhone).pipe(z.string().regex(/^9647\d{9}$/, "اكتب رقم موبايل عراقي صحيح")),
    area: z.string().trim().min(2, "العنوان مطلوب").max(120),
    landmark: z.string().trim().max(160),
  }),
  items: z.array(z.object({
    id: z.string().min(1),
    quantity: z.number().int().min(1).max(999),
    size: z.string().max(30),
    imageIndex: z.number().int().min(0).max(7),
  })).min(1).max(50),
});

export const orderItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  quantity: z.number().int().positive(),
  size: z.string(),
  imageUrl: z.string().nullable(),
  unitPrice: z.number().int().min(0),
  lineTotal: z.number().int().min(0),
});

export const orderItemsSchema = z.array(orderItemSchema);
export type OrderItem = z.infer<typeof orderItemSchema>;
