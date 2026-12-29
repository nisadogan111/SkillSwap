-- Faz 17: oturum durumu spec ile hizalanır (planned). Mevcut satırlar korunur.
ALTER TYPE "SessionStatus" RENAME VALUE 'SCHEDULED' TO 'PLANNED';
ALTER TABLE "SkillSession" ALTER COLUMN "status" SET DEFAULT 'PLANNED';
