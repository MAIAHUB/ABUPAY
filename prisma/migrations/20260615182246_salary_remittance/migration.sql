-- CreateEnum
CREATE TYPE "SalaryBatchStatus" AS ENUM ('DRAFT', 'FUNDED', 'PROCESSING', 'COMPLETED', 'PARTIALLY_FAILED', 'FAILED');

-- CreateEnum
CREATE TYPE "RemittanceStatus" AS ENUM ('QUOTED', 'FUNDS_RESERVED', 'COMPLIANCE_REVIEW', 'SUBMITTED_TO_PARTNER', 'PARTNER_PROCESSING', 'PAID_OUT', 'FAILED', 'REFUNDED');

-- CreateTable
CREATE TABLE "Employer" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "registrationNo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Employer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalaryBatch" (
    "id" TEXT NOT NULL,
    "employerId" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "status" "SalaryBatchStatus" NOT NULL DEFAULT 'DRAFT',
    "totalAmount" BIGINT NOT NULL DEFAULT 0,
    "employeeCount" INTEGER NOT NULL DEFAULT 0,
    "fundedAt" TIMESTAMP(3),
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SalaryBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalaryItem" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "phoneE164" TEXT NOT NULL,
    "userId" TEXT,
    "amount" BIGINT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "transactionId" TEXT,
    "failureReason" TEXT,

    CONSTRAINT "SalaryItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RemittanceBeneficiary" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "payoutMethod" TEXT NOT NULL DEFAULT 'BANK',
    "bankName" TEXT,
    "accountNo" TEXT,
    "relationship" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RemittanceBeneficiary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Remittance" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "beneficiaryId" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "corridor" TEXT NOT NULL,
    "status" "RemittanceStatus" NOT NULL DEFAULT 'QUOTED',
    "sendAmount" BIGINT NOT NULL,
    "fee" BIGINT NOT NULL DEFAULT 0,
    "fxRate" DECIMAL(18,6) NOT NULL,
    "receiveAmount" BIGINT NOT NULL,
    "receiveCurrency" TEXT NOT NULL,
    "purpose" TEXT,
    "sourceOfFunds" TEXT,
    "quoteExpiresAt" TIMESTAMP(3) NOT NULL,
    "transactionId" TEXT,
    "paidOutAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Remittance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SalaryBatch_reference_key" ON "SalaryBatch"("reference");

-- CreateIndex
CREATE INDEX "RemittanceBeneficiary_userId_idx" ON "RemittanceBeneficiary"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Remittance_reference_key" ON "Remittance"("reference");

-- CreateIndex
CREATE INDEX "Remittance_userId_createdAt_idx" ON "Remittance"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "SalaryBatch" ADD CONSTRAINT "SalaryBatch_employerId_fkey" FOREIGN KEY ("employerId") REFERENCES "Employer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalaryItem" ADD CONSTRAINT "SalaryItem_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "SalaryBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Remittance" ADD CONSTRAINT "Remittance_beneficiaryId_fkey" FOREIGN KEY ("beneficiaryId") REFERENCES "RemittanceBeneficiary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
