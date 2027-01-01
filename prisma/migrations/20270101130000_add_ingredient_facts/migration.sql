-- CreateEnum
CREATE TYPE "FactKind" AS ENUM ('WHAT', 'WHY', 'CAUTION', 'AVOID', 'EFFECT', 'LIMIT');

-- CreateEnum
CREATE TYPE "SearchResult" AS ENUM ('FOUND', 'NOTHING', 'FAILED');

-- AlterEnum
ALTER TYPE "AiTask" ADD VALUE 'FIND_FACTS';
ALTER TYPE "AiTask" ADD VALUE 'CHECK_FACTS';

-- AlterTable
ALTER TABLE "AppSettings" ADD COLUMN     "searchesPerDay" INTEGER NOT NULL DEFAULT 50;

-- AlterTable
ALTER TABLE "Ingredient" ADD COLUMN     "foundByAi" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lookedIn" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "IngredientText" ALTER COLUMN "explanation" DROP NOT NULL;

-- AlterTable
ALTER TABLE "UnknownIngredient" ADD COLUMN     "isSearching" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "searchAgainAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "searchedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "IngredientFact" (
    "id" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "kind" "FactKind" NOT NULL,
    "text" TEXT NOT NULL,
    "who" TEXT,
    "mgPerKg" DOUBLE PRECISION,
    "quote" TEXT,
    "sourceId" TEXT,

    CONSTRAINT "IngredientFact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FactSearch" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "platform" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "attempt" INTEGER NOT NULL,
    "result" "SearchResult" NOT NULL,
    "ms" INTEGER NOT NULL,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "cost" DOUBLE PRECISION,

    CONSTRAINT "FactSearch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "IngredientFact_ingredientId_locale_idx" ON "IngredientFact"("ingredientId", "locale");

-- CreateIndex
CREATE INDEX "IngredientFact_sourceId_idx" ON "IngredientFact"("sourceId");

-- CreateIndex
CREATE INDEX "FactSearch_createdAt_idx" ON "FactSearch"("createdAt");

-- AddForeignKey
ALTER TABLE "IngredientFact" ADD CONSTRAINT "IngredientFact_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IngredientFact" ADD CONSTRAINT "IngredientFact_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "IngredientSource"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Every text of today becomes a row of its own. The old columns stay for now, so
-- that the version online can still read them while the new one goes online.
INSERT INTO "IngredientFact" ("id", "ingredientId", "locale", "kind", "text")
SELECT gen_random_uuid()::text, t."ingredientId", t."locale", f."kind"::"FactKind", f."text"
FROM "IngredientText" t
CROSS JOIN LATERAL (
  VALUES ('WHAT', t."explanation"), ('WHY', t."purpose"), ('CAUTION', t."caution")
) AS f ("kind", "text")
WHERE f."text" IS NOT NULL;

-- Clara may look up the words of the list at once. CURRENT_TIMESTAMP would be local
-- time on some computers, and the app reads it as UTC.
UPDATE "UnknownIngredient" SET "searchAgainAt" = '1970-01-01';
