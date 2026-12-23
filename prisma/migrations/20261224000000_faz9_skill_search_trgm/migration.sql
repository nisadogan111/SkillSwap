-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- CreateIndex
CREATE INDEX "Skill_name_trgm_idx" ON "Skill" USING GIN ("name" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "Skill_description_trgm_idx" ON "Skill" USING GIN ("description" gin_trgm_ops);
