-- CreateEnum
CREATE TYPE "CardFormFactor" AS ENUM ('VIRTUAL', 'PHYSICAL');

-- CreateEnum
CREATE TYPE "CardStatus" AS ENUM ('REQUESTED', 'ACTIVE', 'FROZEN', 'BLOCKED', 'EXPIRED', 'CANCELLED');

-- CreateTable
CREATE TABLE "Card" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "formFactor" "CardFormFactor" NOT NULL,
    "status" "CardStatus" NOT NULL DEFAULT 'ACTIVE',
    "processorCardToken" TEXT NOT NULL,
    "network" TEXT NOT NULL DEFAULT 'VISA',
    "bin" TEXT NOT NULL,
    "panLast4" TEXT NOT NULL,
    "expiryMonth" INTEGER NOT NULL,
    "expiryYear" INTEGER NOT NULL,
    "cardholderName" TEXT NOT NULL,
    "onlineEnabled" BOOLEAN NOT NULL DEFAULT true,
    "contactlessEnabled" BOOLEAN NOT NULL DEFAULT true,
    "overseasEnabled" BOOLEAN NOT NULL DEFAULT false,
    "ecommerceEnabled" BOOLEAN NOT NULL DEFAULT true,
    "perTxnLimit" BIGINT,
    "dailyLimit" BIGINT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Card_processorCardToken_key" ON "Card"("processorCardToken");

-- CreateIndex
CREATE INDEX "Card_userId_idx" ON "Card"("userId");

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
