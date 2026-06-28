import { PrismaClient, SubscriptionStatus } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient({
  datasources: { db: { url: process.env.DIRECT_URL } },
});

const stores = [
  {
    name: "مطبخ أم علي",
    slug: "um-ali-kitchen",
    description: "أكلات عراقية بيتوتية تنطبخ يومياً بحب ومكونات طازجة.",
    whatsappPhone: "9647701234567",
    phone: "9647701234567",
    primaryColor: "#d9480f",
    categories: [
      ["الأطباق الرئيسية", ["دولمة عراقية", "قوزي لحم", "برياني دجاج"]],
      ["إضافات", ["كبة حامض", "لبن بالخيار"]],
    ],
    prices: [12000, 18000, 9000, 7000, 2500],
  },
  {
    name: "لمعة بيوتي",
    slug: "lamaa-beauty",
    description: "منتجات عناية ومكياج مختارة بعناية، أصلية ومضمونة.",
    whatsappPhone: "9647801234567",
    phone: "9647801234567",
    primaryColor: "#be185d",
    categories: [
      ["العناية", ["سيروم فيتامين C", "واقي شمس", "مرطب يومي"]],
      ["مكياج", ["أحمر شفاه مطفي", "ماسكارا سوداء"]],
    ],
    prices: [22000, 18000, 15000, 12000, 14000],
  },
  {
    name: "دار بغداد",
    slug: "dar-baghdad",
    description: "ملابس يومية مريحة بذوق عراقي عصري.",
    whatsappPhone: "9647501234567",
    phone: "9647501234567",
    primaryColor: "#1d4ed8",
    categories: [
      ["نسائي", ["قميص كتان", "عباية عملية", "بنطلون واسع"]],
      ["رجالي", ["تيشيرت قطن", "قميص كلاسيك"]],
    ],
    prices: [35000, 55000, 32000, 25000, 40000],
  },
] as const;

async function main() {
  const passwordHash = await hash("demo1234", 10);
  const rep = await prisma.rep.upsert({
    where: { code: "TL-DEMO" },
    update: { phone: "9647901234567", passwordHash },
    create: {
      name: "مندوب بغداد",
      code: "TL-DEMO",
      phone: "9647901234567",
      passwordHash,
    },
  });

  for (const store of stores) {
    const repId = store.slug === "dar-baghdad" ? rep.id : null;
    const subscriptionStartsAt = new Date();
    const subscriptionEndsAt = new Date(subscriptionStartsAt);
    subscriptionEndsAt.setUTCMonth(subscriptionEndsAt.getUTCMonth() + 6);
    const seller = await prisma.seller.upsert({
      where: { slug: store.slug },
      update: {
        phone: store.phone,
        whatsappPhone: store.whatsappPhone,
        repId,
        paymentStatus: "verified",
        setupStatus: "quality_approved",
        subscriptionStatus: "active",
        selectedPlan: "six_months",
        pricePaid: 35000,
        subscriptionStartsAt,
        subscriptionEndsAt,
      },
      create: {
        name: store.name,
        slug: store.slug,
        description: store.description,
        whatsappPhone: store.whatsappPhone,
        phone: store.phone,
        primaryColor: store.primaryColor,
        passwordHash,
        status: SubscriptionStatus.active,
        repId,
        paymentStatus: "verified",
        setupStatus: "quality_approved",
        subscriptionStatus: "active",
        selectedPlan: "six_months",
        pricePaid: 35000,
        subscriptionStartsAt,
        subscriptionEndsAt,
        paymentVerifiedAt: new Date(),
        qualityApprovedAt: new Date(),
      },
    });

    if (repId) {
      await prisma.commission.upsert({
        where: { sellerId: seller.id },
        update: {},
        create: {
          repId,
          sellerId: seller.id,
          amount: 10000,
          status: "approved",
          approvedAt: new Date(),
        },
      });
    }

    let productIndex = 0;
    for (const [categoryName, productNames] of store.categories) {
      const category = await prisma.category.upsert({
        where: { sellerId_name: { sellerId: seller.id, name: categoryName } },
        update: {},
        create: {
          sellerId: seller.id,
          name: categoryName,
          sortOrder: productIndex,
        },
      });

      for (const name of productNames) {
        const existing = await prisma.product.findFirst({
          where: { sellerId: seller.id, name },
        });
        if (!existing) {
          await prisma.product.create({
            data: {
              sellerId: seller.id,
              categoryId: category.id,
              name,
              price: store.prices[productIndex],
              sortOrder: productIndex++,
            },
          });
        } else {
          productIndex++;
        }
      }
    }
  }
}

main()
  .finally(() => prisma.$disconnect())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
