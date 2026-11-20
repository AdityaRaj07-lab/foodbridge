-- CreateEnum
CREATE TYPE "Role" AS ENUM ('DONOR', 'RECIPIENT', 'ADMIN');

-- CreateEnum
CREATE TYPE "OrgType" AS ENUM ('RESTAURANT', 'CAFE', 'HOTEL', 'HOSTEL_MESS', 'CATERER', 'OTHER_FOOD_BUSINESS', 'NGO', 'COMMUNITY_KITCHEN', 'SHELTER', 'FOOD_BANK', 'CHARITY', 'OTHER_RECIPIENT');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "Unit" AS ENUM ('PORTIONS', 'KG', 'LITRES', 'PACKETS');

-- CreateEnum
CREATE TYPE "StorageCondition" AS ENUM ('ROOM_TEMP', 'HOT_HELD', 'REFRIGERATED', 'FROZEN');

-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'AVAILABLE', 'FULLY_ALLOCATED', 'COMPLETED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED', 'DECLINED', 'CANCELLED', 'EXPIRED', 'FAILED');

-- CreateEnum
CREATE TYPE "Initiator" AS ENUM ('DONOR', 'RECIPIENT');

-- CreateEnum
CREATE TYPE "CollectorType" AS ENUM ('RECIPIENT_STAFF', 'VOLUNTEER', 'OTHER');

-- CreateEnum
CREATE TYPE "ReportType" AS ENUM ('UNSAFE_FOOD', 'NO_SHOW', 'QUANTITY_MISMATCH', 'MISLEADING_LISTING', 'OTHER');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT,
    "role" "Role" NOT NULL,
    "organisationId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Organisation" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "OrgType" NOT NULL,
    "description" TEXT,
    "addressLine" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "city" TEXT NOT NULL DEFAULT 'Jaipur',
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "registrationNumber" TEXT,
    "fssaiNumber" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organisation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DonorProfile" (
    "organisationId" TEXT NOT NULL,
    "typicalSurplus" TEXT,
    "pickupHours" TEXT,

    CONSTRAINT "DonorProfile_pkey" PRIMARY KEY ("organisationId")
);

-- CreateTable
CREATE TABLE "RecipientProfile" (
    "organisationId" TEXT NOT NULL,
    "serviceRadiusKm" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "beneficiariesNote" TEXT,
    "availableFrom" TEXT,
    "availableTo" TEXT,
    "isAcceptingFood" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "RecipientProfile_pkey" PRIMARY KEY ("organisationId")
);

-- CreateTable
CREATE TABLE "RecipientCapacity" (
    "id" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "unit" "Unit" NOT NULL,
    "maxPerDay" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "RecipientCapacity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "maxHoldingHours" DOUBLE PRECISION,
    "requiresColdChain" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "FoodCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecipientCategory" (
    "recipientId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "preferred" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "RecipientCategory_pkey" PRIMARY KEY ("recipientId","categoryId")
);

-- CreateTable
CREATE TABLE "FoodListing" (
    "id" TEXT NOT NULL,
    "donorOrgId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "categoryId" TEXT NOT NULL,
    "quantityTotal" DECIMAL(10,2) NOT NULL,
    "unit" "Unit" NOT NULL,
    "isVegetarian" BOOLEAN NOT NULL,
    "allergenNotes" TEXT,
    "storageCondition" "StorageCondition" NOT NULL,
    "packagingNotes" TEXT,
    "preparedAt" TIMESTAMP(3) NOT NULL,
    "pickupDeadline" TIMESTAMP(3) NOT NULL,
    "pickupInstructions" TEXT,
    "pickupAddressLine" TEXT NOT NULL,
    "pickupArea" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "photoUrls" TEXT[],
    "safetyDeclaredAt" TIMESTAMP(3),
    "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FoodListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DonationRequest" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "recipientOrgId" TEXT NOT NULL,
    "initiatedBy" "Initiator" NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'REQUESTED',
    "holdExpiresAt" TIMESTAMP(3),
    "recipientAckInspection" BOOLEAN NOT NULL DEFAULT false,
    "failureReason" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DonationRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Match" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "recipientOrgId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "distanceKm" DOUBLE PRECISION NOT NULL,
    "travelMinutes" DOUBLE PRECISION NOT NULL,
    "suggestedQty" DECIMAL(10,2) NOT NULL,
    "components" JSONB NOT NULL,
    "eligible" BOOLEAN NOT NULL,
    "exclusionReason" TEXT,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Match_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PickupSchedule" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "windowEnd" TIMESTAMP(3) NOT NULL,
    "collectorType" "CollectorType" NOT NULL,
    "collectorName" TEXT NOT NULL,
    "collectorPhone" TEXT,
    "notes" TEXT,

    CONSTRAINT "PickupSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CollectionRecord" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "collectedAt" TIMESTAMP(3),
    "donorConfirmedById" TEXT,
    "deliveredAt" TIMESTAMP(3),
    "recipientConfirmedById" TEXT,
    "quantityReceived" DECIMAL(10,2),
    "outcomeNote" TEXT,

    CONSTRAINT "CollectionRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatusHistory" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "fromStatus" "RequestStatus",
    "toStatus" "RequestStatus" NOT NULL,
    "actorId" TEXT,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "linkPath" TEXT,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Feedback" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationRecord" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "submitted" JSONB NOT NULL,
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificationRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IssueReport" (
    "id" TEXT NOT NULL,
    "requestId" TEXT,
    "listingId" TEXT,
    "reportedById" TEXT NOT NULL,
    "type" "ReportType" NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "IssueReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminAction" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_organisationId_idx" ON "User"("organisationId");

-- CreateIndex
CREATE INDEX "Organisation_latitude_longitude_idx" ON "Organisation"("latitude", "longitude");

-- CreateIndex
CREATE INDEX "Organisation_verificationStatus_type_idx" ON "Organisation"("verificationStatus", "type");

-- CreateIndex
CREATE UNIQUE INDEX "RecipientCapacity_recipientId_unit_key" ON "RecipientCapacity"("recipientId", "unit");

-- CreateIndex
CREATE UNIQUE INDEX "FoodCategory_name_key" ON "FoodCategory"("name");

-- CreateIndex
CREATE INDEX "FoodListing_status_pickupDeadline_idx" ON "FoodListing"("status", "pickupDeadline");

-- CreateIndex
CREATE INDEX "FoodListing_donorOrgId_status_idx" ON "FoodListing"("donorOrgId", "status");

-- CreateIndex
CREATE INDEX "FoodListing_latitude_longitude_idx" ON "FoodListing"("latitude", "longitude");

-- CreateIndex
CREATE INDEX "DonationRequest_listingId_status_idx" ON "DonationRequest"("listingId", "status");

-- CreateIndex
CREATE INDEX "DonationRequest_recipientOrgId_status_idx" ON "DonationRequest"("recipientOrgId", "status");

-- CreateIndex
CREATE INDEX "Match_listingId_computedAt_idx" ON "Match"("listingId", "computedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PickupSchedule_requestId_key" ON "PickupSchedule"("requestId");

-- CreateIndex
CREATE UNIQUE INDEX "CollectionRecord_requestId_key" ON "CollectionRecord"("requestId");

-- CreateIndex
CREATE INDEX "StatusHistory_requestId_createdAt_idx" ON "StatusHistory"("requestId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE UNIQUE INDEX "Feedback_requestId_authorId_key" ON "Feedback"("requestId", "authorId");

-- CreateIndex
CREATE INDEX "VerificationRecord_orgId_status_idx" ON "VerificationRecord"("orgId", "status");

-- CreateIndex
CREATE INDEX "IssueReport_status_createdAt_idx" ON "IssueReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AdminAction_createdAt_idx" ON "AdminAction"("createdAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DonorProfile" ADD CONSTRAINT "DonorProfile_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecipientProfile" ADD CONSTRAINT "RecipientProfile_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecipientCapacity" ADD CONSTRAINT "RecipientCapacity_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "RecipientProfile"("organisationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecipientCategory" ADD CONSTRAINT "RecipientCategory_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "RecipientProfile"("organisationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecipientCategory" ADD CONSTRAINT "RecipientCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "FoodCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodListing" ADD CONSTRAINT "FoodListing_donorOrgId_fkey" FOREIGN KEY ("donorOrgId") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodListing" ADD CONSTRAINT "FoodListing_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "FoodCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DonationRequest" ADD CONSTRAINT "DonationRequest_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "FoodListing"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DonationRequest" ADD CONSTRAINT "DonationRequest_recipientOrgId_fkey" FOREIGN KEY ("recipientOrgId") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "FoodListing"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PickupSchedule" ADD CONSTRAINT "PickupSchedule_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "DonationRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CollectionRecord" ADD CONSTRAINT "CollectionRecord_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "DonationRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusHistory" ADD CONSTRAINT "StatusHistory_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "DonationRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feedback" ADD CONSTRAINT "Feedback_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "DonationRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationRecord" ADD CONSTRAINT "VerificationRecord_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IssueReport" ADD CONSTRAINT "IssueReport_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "DonationRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IssueReport" ADD CONSTRAINT "IssueReport_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminAction" ADD CONSTRAINT "AdminAction_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Custom Business & Integrity Constraints (Section 7)
ALTER TABLE "FoodListing" ADD CONSTRAINT "chk_listing_quantity_positive" CHECK ("quantityTotal" > 0);
ALTER TABLE "DonationRequest" ADD CONSTRAINT "chk_request_quantity_positive" CHECK ("quantity" > 0);
ALTER TABLE "Feedback" ADD CONSTRAINT "chk_feedback_rating_range" CHECK ("rating" >= 1 AND "rating" <= 5);

-- Partial unique index: at most one active request per recipient per listing
CREATE UNIQUE INDEX "unique_active_recipient_request" ON "DonationRequest" ("listingId", "recipientOrgId") 
WHERE "status" IN ('REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED');

