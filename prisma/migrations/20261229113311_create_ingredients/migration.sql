-- CreateEnum
CREATE TYPE "IngredientKind" AS ENUM ('FOOD', 'ADDITIVE');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('UNVERIFIED', 'VERIFIED');

-- CreateEnum
CREATE TYPE "AllergenGroup" AS ENUM ('GLUTEN_CEREAL', 'CRUSTACEAN', 'MILK', 'EGG', 'FISH', 'NUT', 'SOY', 'SULPHITE');

-- CreateTable
CREATE TABLE "Ingredient" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "IngredientKind" NOT NULL,
    "insNumber" TEXT,
    "functionalClasses" TEXT[],
    "isAddedSugar" BOOLEAN NOT NULL DEFAULT false,
    "allergens" "AllergenGroup"[],
    "status" "ReviewStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ingredient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IngredientText" (
    "id" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "purpose" TEXT,
    "caution" TEXT,

    CONSTRAINT "IngredientText_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IngredientAlias" (
    "id" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "normalized" TEXT NOT NULL,

    CONSTRAINT "IngredientAlias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IngredientSource" (
    "id" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "accessedAt" DATE NOT NULL,

    CONSTRAINT "IngredientSource_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Ingredient_slug_key" ON "Ingredient"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Ingredient_insNumber_key" ON "Ingredient"("insNumber");

-- CreateIndex
CREATE INDEX "Ingredient_status_idx" ON "Ingredient"("status");

-- CreateIndex
CREATE UNIQUE INDEX "IngredientText_ingredientId_locale_key" ON "IngredientText"("ingredientId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "IngredientAlias_normalized_key" ON "IngredientAlias"("normalized");

-- CreateIndex
CREATE INDEX "IngredientAlias_ingredientId_idx" ON "IngredientAlias"("ingredientId");

-- CreateIndex
CREATE UNIQUE INDEX "IngredientSource_ingredientId_url_section_key" ON "IngredientSource"("ingredientId", "url", "section");

-- AddForeignKey
ALTER TABLE "IngredientText" ADD CONSTRAINT "IngredientText_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IngredientAlias" ADD CONSTRAINT "IngredientAlias_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IngredientSource" ADD CONSTRAINT "IngredientSource_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A verified record always has the date it was checked, and only then.
ALTER TABLE "Ingredient" ADD CONSTRAINT "Ingredient_verified_has_date"
  CHECK (("status" = 'VERIFIED') = ("verifiedAt" IS NOT NULL));
