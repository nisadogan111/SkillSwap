-- CreateEnum
CREATE TYPE "MatchSide" AS ENUM ('REQUESTER', 'RECEIVER');

-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "score" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "MatchSkill" (
    "matchId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "taughtBy" "MatchSide" NOT NULL,

    CONSTRAINT "MatchSkill_pkey" PRIMARY KEY ("matchId","skillId","taughtBy")
);

-- CreateIndex
CREATE INDEX "MatchSkill_skillId_idx" ON "MatchSkill"("skillId");

-- AddForeignKey
ALTER TABLE "MatchSkill" ADD CONSTRAINT "MatchSkill_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchSkill" ADD CONSTRAINT "MatchSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;
