-- AlterTable
ALTER TABLE "Ingredient" ADD COLUMN     "variantOfId" TEXT;

-- CreateIndex
CREATE INDEX "Ingredient_variantOfId_idx" ON "Ingredient"("variantOfId");

-- AddForeignKey
ALTER TABLE "Ingredient" ADD CONSTRAINT "Ingredient_variantOfId_fkey" FOREIGN KEY ("variantOfId") REFERENCES "Ingredient"("id") ON DELETE SET NULL ON UPDATE CASCADE;
