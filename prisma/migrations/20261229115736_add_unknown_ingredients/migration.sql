-- CreateEnum
CREATE TYPE "UnknownStatus" AS ENUM ('NEW', 'ADDED', 'IGNORED');

-- CreateTable
CREATE TABLE "UnknownIngredient" (
    "id" TEXT NOT NULL,
    "normalized" TEXT NOT NULL,
    "sample" TEXT NOT NULL,
    "timesSeen" INTEGER NOT NULL DEFAULT 1,
    "status" "UnknownStatus" NOT NULL DEFAULT 'NEW',
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnknownIngredient_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UnknownIngredient_normalized_key" ON "UnknownIngredient"("normalized");

-- CreateIndex
CREATE INDEX "UnknownIngredient_status_timesSeen_idx" ON "UnknownIngredient"("status", "timesSeen");
