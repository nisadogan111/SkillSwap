-- Faz 13: Mesajlaşma altyapısı

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'NEW_MESSAGE';

-- DropIndex
DROP INDEX "Conversation_userAId_lastMessageAt_idx";

-- DropIndex
DROP INDEX "Conversation_userBId_lastMessageAt_idx";

-- DropIndex
DROP INDEX "Message_conversationId_createdAt_idx";

-- DropIndex
DROP INDEX "Message_conversationId_isRead_idx";

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "conversationId" TEXT;

-- Message: isRead (boolean) -> readAt (zaman damgası); okunmuş mesajların bilgisi korunur.
ALTER TABLE "Message" ADD COLUMN     "readAt" TIMESTAMP(3);
UPDATE "Message" SET "readAt" = "createdAt" WHERE "isRead" = true;
ALTER TABLE "Message" DROP COLUMN "isRead";
ALTER TABLE "Message" ALTER COLUMN "content" SET DATA TYPE VARCHAR(2000);

-- Conversation: lastMessageAt artık null olamaz (keyset sayfalaması için).
ALTER TABLE "Conversation" ADD COLUMN     "lastMessageId" TEXT;
UPDATE "Conversation" c SET "lastMessageAt" = COALESCE(
  (SELECT MAX(m."createdAt") FROM "Message" m WHERE m."conversationId" = c."id"),
  c."createdAt"
);
ALTER TABLE "Conversation" ALTER COLUMN "lastMessageAt" SET NOT NULL,
ALTER COLUMN "lastMessageAt" SET DEFAULT CURRENT_TIMESTAMP;

UPDATE "Conversation" c SET "lastMessageId" = (
  SELECT m."id" FROM "Message" m
  WHERE m."conversationId" = c."id"
  ORDER BY m."createdAt" DESC, m."id" DESC
  LIMIT 1
);

-- Kullanıcı çifti normalize edilir: userAId < userBId (bayt sırası, uygulamadaki JS karşılaştırmasıyla aynı).
UPDATE "Conversation"
SET "userAId" = "userBId", "userBId" = "userAId"
WHERE "userAId" COLLATE "C" > "userBId" COLLATE "C";

ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_ordered_participants_check"
  CHECK ("userAId" COLLATE "C" < "userBId" COLLATE "C");

-- Konuşması olmayan kabul edilmiş eşleşmeler için konuşma açılır.
INSERT INTO "Conversation" ("id", "matchId", "userAId", "userBId", "lastMessageAt", "createdAt", "updatedAt")
SELECT
  'c' || substr(md5(random()::text || m."id"), 1, 24),
  m."id",
  LEAST(m."requesterId" COLLATE "C", m."receiverId" COLLATE "C"),
  GREATEST(m."requesterId" COLLATE "C", m."receiverId" COLLATE "C"),
  COALESCE(m."respondedAt", m."updatedAt"),
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "Match" m
WHERE m."status" = 'ACCEPTED'
  AND NOT EXISTS (SELECT 1 FROM "Conversation" c WHERE c."matchId" = m."id")
ON CONFLICT DO NOTHING;

-- CreateIndex
CREATE INDEX "Notification_conversationId_userId_idx" ON "Notification"("conversationId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_lastMessageId_key" ON "Conversation"("lastMessageId");

-- CreateIndex
CREATE INDEX "Conversation_userAId_lastMessageAt_id_idx" ON "Conversation"("userAId", "lastMessageAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "Conversation_userBId_lastMessageAt_id_idx" ON "Conversation"("userBId", "lastMessageAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "Message_conversationId_createdAt_id_idx" ON "Message"("conversationId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Message_conversationId_readAt_idx" ON "Message"("conversationId", "readAt");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_lastMessageId_fkey" FOREIGN KEY ("lastMessageId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;
