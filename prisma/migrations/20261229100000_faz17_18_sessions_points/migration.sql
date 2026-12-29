-- Faz 17-18: Online oturum desteği ve puan defteri.
-- Mevcut tablolar ve satırlar değiştirilmez; yalnızca yeni tipler, tablolar ve indeksler eklenir.

-- CreateEnum
CREATE TYPE "SessionType" AS ENUM ('ONLINE', 'IN_PERSON');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');

-- CreateTable
CREATE TABLE "SkillSession" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "guestId" TEXT NOT NULL,
    "type" "SessionType" NOT NULL DEFAULT 'IN_PERSON',
    "meeting_link" TEXT,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'SCHEDULED',
    "notes" TEXT,
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "noShowAt" TIMESTAMP(3),
    "noShowUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SkillSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "points_ledger" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "ref_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "points_ledger_pkey" PRIMARY KEY ("id")
);

-- Online oturumda harici toplantı linki zorunludur; yüz yüze oturumda link tutulmaz.
ALTER TABLE "SkillSession" ADD CONSTRAINT "SkillSession_meeting_link_check"
  CHECK (
    ("type" = 'ONLINE' AND "meeting_link" IS NOT NULL AND length(btrim("meeting_link")) > 0)
    OR
    ("type" = 'IN_PERSON' AND "meeting_link" IS NULL)
  );

ALTER TABLE "SkillSession" ADD CONSTRAINT "SkillSession_distinct_participants_check"
  CHECK ("hostId" <> "guestId");

-- CreateIndex
CREATE INDEX "SkillSession_hostId_scheduledAt_idx" ON "SkillSession"("hostId", "scheduledAt" DESC);

-- CreateIndex
CREATE INDEX "SkillSession_guestId_scheduledAt_idx" ON "SkillSession"("guestId", "scheduledAt" DESC);

-- CreateIndex
CREATE INDEX "SkillSession_matchId_status_idx" ON "SkillSession"("matchId", "status");

-- CreateIndex
CREATE INDEX "SkillSession_status_scheduledAt_idx" ON "SkillSession"("status", "scheduledAt");

-- CreateIndex
CREATE UNIQUE INDEX "points_ledger_user_id_reason_ref_id_key" ON "points_ledger"("user_id", "reason", "ref_id");

-- CreateIndex
CREATE INDEX "points_ledger_user_id_created_at_idx" ON "points_ledger"("user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "SkillSession" ADD CONSTRAINT "SkillSession_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillSession" ADD CONSTRAINT "SkillSession_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillSession" ADD CONSTRAINT "SkillSession_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillSession" ADD CONSTRAINT "SkillSession_noShowUserId_fkey" FOREIGN KEY ("noShowUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "points_ledger" ADD CONSTRAINT "points_ledger_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
