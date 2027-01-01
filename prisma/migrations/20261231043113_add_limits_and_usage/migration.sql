-- CreateEnum
CREATE TYPE "ReadingResult" AS ENUM ('READ', 'UNREADABLE', 'NO_LIST', 'FAILED', 'CANCELLED');

-- AlterTable
ALTER TABLE "AiModel" ADD COLUMN     "inputPrice" DOUBLE PRECISION,
ADD COLUMN     "outputPrice" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "AiPlatform" ADD COLUMN     "billingOn" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "PhotoReading" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "platform" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "attempt" INTEGER NOT NULL,
    "result" "ReadingResult" NOT NULL,
    "ms" INTEGER NOT NULL,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "cost" DOUBLE PRECISION,

    CONSTRAINT "PhotoReading_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "photosPerVisitor" INTEGER NOT NULL,
    "photosPerDay" INTEGER NOT NULL,

    CONSTRAINT "AppSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PhotoReading_createdAt_idx" ON "PhotoReading"("createdAt");
