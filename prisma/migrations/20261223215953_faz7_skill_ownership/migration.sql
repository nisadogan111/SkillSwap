-- DropIndex
DROP INDEX "Skill_category_idx";

-- AlterTable
ALTER TABLE "Skill" ADD COLUMN     "createdById" TEXT;

-- CreateIndex
CREATE INDEX "Skill_category_name_idx" ON "Skill"("category", "name");

-- CreateIndex
CREATE INDEX "Skill_createdById_idx" ON "Skill"("createdById");

-- AddForeignKey
ALTER TABLE "Skill" ADD CONSTRAINT "Skill_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
