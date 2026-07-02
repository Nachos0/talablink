BEGIN;

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('trial', 'active', 'expired', 'suspended');

-- CreateEnum
CREATE TYPE "SelectedPlan" AS ENUM ('launch_3_months', 'six_months', 'renewal_6_months');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('unpaid', 'receipt_uploaded', 'verified', 'rejected');

-- CreateEnum
CREATE TYPE "SetupStatus" AS ENUM ('pending', 'in_progress', 'completed', 'quality_approved');

-- CreateEnum
CREATE TYPE "CommissionStatus" AS ENUM ('pending', 'approved', 'paid', 'rejected');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('pending', 'paid', 'cancelled');

-- CreateEnum
CREATE TYPE "ActorType" AS ENUM ('admin', 'rep', 'seller');

-- CreateEnum
CREATE TYPE "PotentialClientStatus" AS ENUM ('claimed', 'messaged', 'replied', 'interested', 'demo_sent', 'payment_sent', 'converted', 'rejected', 'no_response', 'expired');

-- CreateEnum
CREATE TYPE "LeadPriority" AS ENUM ('low', 'medium', 'high');

-- CreateTable
CREATE TABLE "Seller" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "whatsappPhone" TEXT NOT NULL,
    "logoUrl" TEXT,
    "bannerUrl" TEXT,
    "bannerType" TEXT NOT NULL DEFAULT 'image',
    "bannerText" TEXT,
    "bannerEmoji" TEXT,
    "bannerColor" TEXT NOT NULL DEFAULT '#18181b',
    "catalogTheme" TEXT NOT NULL DEFAULT 'default',
    "cardStyle" TEXT NOT NULL DEFAULT 'classic',
    "primaryColor" TEXT,
    "phone" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'trial',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "monthlyFee" INTEGER,
    "notes" TEXT,
    "repId" TEXT,
    "commissionAmount" INTEGER NOT NULL DEFAULT 10000,
    "commissionPaidAt" TIMESTAMP(3),
    "selectedPlan" "SelectedPlan" NOT NULL DEFAULT 'six_months',
    "pricePaid" INTEGER NOT NULL DEFAULT 35000,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'unpaid',
    "setupStatus" "SetupStatus" NOT NULL DEFAULT 'pending',
    "subscriptionStatus" "SubscriptionStatus" NOT NULL DEFAULT 'trial',
    "subscriptionStartsAt" TIMESTAMP(3),
    "subscriptionEndsAt" TIMESTAMP(3),
    "receiptImageUrl" TEXT,
    "receiptUploadedAt" TIMESTAMP(3),
    "paymentVerifiedAt" TIMESTAMP(3),
    "paymentRejectedAt" TIMESTAMP(3),
    "paymentRejectionReason" TEXT,
    "qualityApprovedAt" TIMESTAMP(3),
    "activatedAt" TIMESTAMP(3),
    "city" TEXT,
    "niche" TEXT,
    "instagramUrl" TEXT,
    "clientNotes" TEXT,
    "publicAccessOverride" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Seller_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Rep" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "termsAcceptedAt" TIMESTAMP(3),
    "termsVersion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Rep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PotentialClient" (
    "id" TEXT NOT NULL,
    "repId" TEXT NOT NULL,
    "sellerId" TEXT,
    "businessName" TEXT NOT NULL,
    "instagramUsername" TEXT,
    "instagramUrl" TEXT,
    "normalizedInstagram" TEXT,
    "whatsappPhone" TEXT,
    "phone" TEXT,
    "normalizedPhone" TEXT,
    "city" TEXT,
    "niche" TEXT,
    "notes" TEXT,
    "status" "PotentialClientStatus" NOT NULL DEFAULT 'claimed',
    "priority" "LeadPriority" NOT NULL DEFAULT 'medium',
    "lastContactedAt" TIMESTAMP(3),
    "nextFollowUpAt" TIMESTAMP(3),
    "claimExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PotentialClient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Commission" (
    "id" TEXT NOT NULL,
    "repId" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 10000,
    "status" "CommissionStatus" NOT NULL DEFAULT 'pending',
    "approvedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "payoutBatchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Commission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayoutBatch" (
    "id" TEXT NOT NULL,
    "repId" TEXT NOT NULL,
    "totalAmount" INTEGER NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'pending',
    "weekStart" TIMESTAMP(3) NOT NULL,
    "weekEnd" TIMESTAMP(3) NOT NULL,
    "paidAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayoutBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorType" "ActorType" NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "categoryId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" INTEGER NOT NULL,
    "offerPrice" INTEGER,
    "imageUrl" TEXT,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "isBestSeller" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Seller_slug_key" ON "Seller"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Seller_phone_key" ON "Seller"("phone");

-- CreateIndex
CREATE INDEX "Seller_name_idx" ON "Seller"("name");

-- CreateIndex
CREATE INDEX "Seller_repId_idx" ON "Seller"("repId");

-- CreateIndex
CREATE UNIQUE INDEX "Rep_code_key" ON "Rep"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Rep_phone_key" ON "Rep"("phone");

-- CreateIndex
CREATE INDEX "Rep_name_idx" ON "Rep"("name");

-- CreateIndex
CREATE UNIQUE INDEX "PotentialClient_sellerId_key" ON "PotentialClient"("sellerId");

-- CreateIndex
CREATE INDEX "PotentialClient_repId_status_idx" ON "PotentialClient"("repId", "status");

-- CreateIndex
CREATE INDEX "PotentialClient_normalizedInstagram_status_idx" ON "PotentialClient"("normalizedInstagram", "status");

-- CreateIndex
CREATE INDEX "PotentialClient_normalizedPhone_status_idx" ON "PotentialClient"("normalizedPhone", "status");

-- CreateIndex
CREATE INDEX "PotentialClient_claimExpiresAt_idx" ON "PotentialClient"("claimExpiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Commission_sellerId_key" ON "Commission"("sellerId");

-- CreateIndex
CREATE INDEX "Commission_repId_status_idx" ON "Commission"("repId", "status");

-- CreateIndex
CREATE INDEX "Commission_payoutBatchId_idx" ON "Commission"("payoutBatchId");

-- CreateIndex
CREATE INDEX "PayoutBatch_repId_weekStart_idx" ON "PayoutBatch"("repId", "weekStart");

-- CreateIndex
CREATE INDEX "AuditLog_targetType_targetId_idx" ON "AuditLog"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "AuditLog_actorType_actorId_idx" ON "AuditLog"("actorType", "actorId");

-- CreateIndex
CREATE INDEX "Category_sellerId_sortOrder_idx" ON "Category"("sellerId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Category_sellerId_name_key" ON "Category"("sellerId", "name");

-- CreateIndex
CREATE INDEX "Product_sellerId_sortOrder_idx" ON "Product"("sellerId", "sortOrder");

-- CreateIndex
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");

-- AddForeignKey
ALTER TABLE "Seller" ADD CONSTRAINT "Seller_repId_fkey" FOREIGN KEY ("repId") REFERENCES "Rep"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PotentialClient" ADD CONSTRAINT "PotentialClient_repId_fkey" FOREIGN KEY ("repId") REFERENCES "Rep"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PotentialClient" ADD CONSTRAINT "PotentialClient_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Commission" ADD CONSTRAINT "Commission_repId_fkey" FOREIGN KEY ("repId") REFERENCES "Rep"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Commission" ADD CONSTRAINT "Commission_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Commission" ADD CONSTRAINT "Commission_payoutBatchId_fkey" FOREIGN KEY ("payoutBatchId") REFERENCES "PayoutBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayoutBatch" ADD CONSTRAINT "PayoutBatch_repId_fkey" FOREIGN KEY ("repId") REFERENCES "Rep"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Seller" ADD CONSTRAINT "Seller_cardStyle_check" CHECK ("cardStyle" IN ('classic', 'minimal', 'horizontal'));
ALTER TABLE "Seller" ADD CONSTRAINT "Seller_catalogTheme_check" CHECK ("catalogTheme" IN ('default', 'fashion', 'menu'));
ALTER TABLE "Seller" ADD CONSTRAINT "Seller_bannerType_check" CHECK ("bannerType" IN ('image', 'text'));

ALTER TABLE "Product" ADD CONSTRAINT "Product_offerPrice_check" CHECK ("offerPrice" IS NULL OR ("offerPrice" > 0 AND "offerPrice" < "price"));

COMMIT;
