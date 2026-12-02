-- AlterTable
ALTER TABLE "User" ADD COLUMN     "pinlessEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pinlessThreshold" BIGINT NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "DuitNowId" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "proxyType" TEXT NOT NULL,
    "proxyValue" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuitNowId_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuitNowFavourite" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "nickname" TEXT NOT NULL,
    "proxyType" TEXT NOT NULL,
    "proxyValue" TEXT NOT NULL,
    "bankCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuitNowFavourite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PointsTxn" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PointsTxn_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DuitNowId_userId_idx" ON "DuitNowId"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DuitNowId_proxyType_proxyValue_key" ON "DuitNowId"("proxyType", "proxyValue");

-- CreateIndex
CREATE INDEX "DuitNowFavourite_userId_idx" ON "DuitNowFavourite"("userId");

-- CreateIndex
CREATE INDEX "PointsTxn_userId_createdAt_idx" ON "PointsTxn"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "DuitNowId" ADD CONSTRAINT "DuitNowId_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuitNowFavourite" ADD CONSTRAINT "DuitNowFavourite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PointsTxn" ADD CONSTRAINT "PointsTxn_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
