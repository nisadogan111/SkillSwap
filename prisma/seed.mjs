import { PrismaClient, SkillType, SkillLevel, MatchStatus, MatchSide } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// src/lib/password.ts ile aynı maliyet faktörü kullanılmalı.
function hashPassword(plainText) {
  return bcrypt.hashSync(plainText, 12);
}

async function main() {
  console.log("SkillSwap seed verileri yükleniyor...");

  const skillsData = [
    {
      name: "Python",
      slug: "python",
      category: "Yazılım",
      description: "Temel Python, veri analizi ve backend geliştirme.",
    },
    {
      name: "İngilizce Konuşma",
      slug: "ingilizce-konusma",
      category: "Yabancı Dil",
      description: "Günlük konuşma pratiği ve telaffuz geliştirme.",
    },
    {
      name: "UI/UX Tasarım",
      slug: "ui-ux-tasarim",
      category: "Tasarım",
      description: "Figma ile arayüz tasarımı ve kullanıcı deneyimi temelleri.",
    },
    {
      name: "Gitar",
      slug: "gitar",
      category: "Müzik",
      description: "Akustik ve klasik gitar başlangıç-orta seviye dersleri.",
    },
    {
      name: "TypeScript",
      slug: "typescript",
      category: "Yazılım",
      description: "Tip güvenli modern JavaScript ve web uygulamaları.",
    },
  ];

  const skills = {};
  for (const s of skillsData) {
    skills[s.slug] = await prisma.skill.upsert({
      where: { slug: s.slug },
      update: { name: s.name, category: s.category, description: s.description },
      create: s,
    });
  }

  const ayse = await prisma.user.upsert({
    where: { email: "ayse@skillswap.dev" },
    update: { name: "Ayşe Yılmaz", passwordHash: hashPassword("SkillSwap123!") },
    create: {
      email: "ayse@skillswap.dev",
      passwordHash: hashPassword("SkillSwap123!"),
      name: "Ayşe Yılmaz",
      bio: "Bilgisayar mühendisliği öğrencisiyim. Python öğretip İngilizce pratiği yapmak istiyorum.",
      location: "İstanbul",
    },
  });

  const mert = await prisma.user.upsert({
    where: { email: "mert@skillswap.dev" },
    update: { name: "Mert Demir", passwordHash: hashPassword("SkillSwap123!") },
    create: {
      email: "mert@skillswap.dev",
      passwordHash: hashPassword("SkillSwap123!"),
      name: "Mert Demir",
      bio: "İngilizce öğretmeniyim, boş zamanlarımda yazılım ve tasarım öğreniyorum.",
      location: "Ankara",
    },
  });

  const zeynep = await prisma.user.upsert({
    where: { email: "zeynep@skillswap.dev" },
    update: { name: "Zeynep Kaya", passwordHash: hashPassword("SkillSwap123!") },
    create: {
      email: "zeynep@skillswap.dev",
      passwordHash: hashPassword("SkillSwap123!"),
      name: "Zeynep Kaya",
      bio: "Ürün tasarımcısıyım. Figma öğretebilir, akustik gitar öğrenebilirim.",
      location: "İzmir",
    },
  });

  // Faz 11: Karşılıklı eşleşme senaryoları (Can ↔ Zeynep, Elif ↔ Ayşe).
  const can = await prisma.user.upsert({
    where: { email: "can@skillswap.dev" },
    update: { name: "Can Öztürk", passwordHash: hashPassword("SkillSwap123!") },
    create: {
      email: "can@skillswap.dev",
      passwordHash: hashPassword("SkillSwap123!"),
      name: "Can Öztürk",
      bio: "10 yıldır gitar çalıyorum, arayüz tasarımı öğrenmek istiyorum.",
      location: "Bursa",
    },
  });

  const elif = await prisma.user.upsert({
    where: { email: "elif@skillswap.dev" },
    update: { name: "Elif Şahin", passwordHash: hashPassword("SkillSwap123!") },
    create: {
      email: "elif@skillswap.dev",
      passwordHash: hashPassword("SkillSwap123!"),
      name: "Elif Şahin",
      bio: "Londra'da yaşadım, İngilizce konuşma pratiği yaptırabilirim. Python öğrenmek istiyorum.",
      location: "İstanbul",
    },
  });

  const userSkillsData = [
    { userId: can.id, skillId: skills["gitar"].id, type: SkillType.TEACH, level: SkillLevel.EXPERT },
    { userId: can.id, skillId: skills["ui-ux-tasarim"].id, type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { userId: elif.id, skillId: skills["ingilizce-konusma"].id, type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { userId: elif.id, skillId: skills["python"].id, type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { userId: elif.id, skillId: skills["typescript"].id, type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { userId: ayse.id, skillId: skills["python"].id, type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { userId: ayse.id, skillId: skills["ingilizce-konusma"].id, type: SkillType.LEARN, level: SkillLevel.INTERMEDIATE },
    { userId: mert.id, skillId: skills["ingilizce-konusma"].id, type: SkillType.TEACH, level: SkillLevel.EXPERT },
    { userId: mert.id, skillId: skills["python"].id, type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { userId: zeynep.id, skillId: skills["ui-ux-tasarim"].id, type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { userId: zeynep.id, skillId: skills["gitar"].id, type: SkillType.LEARN, level: SkillLevel.BEGINNER },
  ];

  for (const us of userSkillsData) {
    await prisma.userSkill.upsert({
      where: {
        userId_skillId_type: {
          userId: us.userId,
          skillId: us.skillId,
          type: us.type,
        },
      },
      update: { level: us.level },
      create: us,
    });
  }

  const match = await prisma.match.upsert({
    where: {
      requesterId_receiverId: {
        requesterId: ayse.id,
        receiverId: mert.id,
      },
    },
    update: { status: MatchStatus.ACCEPTED, score: 2 },
    create: {
      requesterId: ayse.id,
      receiverId: mert.id,
      status: MatchStatus.ACCEPTED,
      score: 2,
      note: "Merhaba Mert, Python karşılığında İngilizce konuşma pratiği yapabilir miyiz?",
    },
  });

  await prisma.matchSkill.createMany({
    data: [
      { matchId: match.id, skillId: skills["python"].id, taughtBy: MatchSide.REQUESTER },
      { matchId: match.id, skillId: skills["ingilizce-konusma"].id, taughtBy: MatchSide.RECEIVER },
    ],
    skipDuplicates: true,
  });

  // Konuşma çifti veritabanındaki CHECK kısıtı gereği userAId < userBId sırasıyla yazılır.
  const [userAId, userBId] = ayse.id < mert.id ? [ayse.id, mert.id] : [mert.id, ayse.id];

  const conversation = await prisma.conversation.upsert({
    where: { userAId_userBId: { userAId, userBId } },
    update: { matchId: match.id },
    create: { matchId: match.id, userAId, userBId },
  });

  const existingMessageCount = await prisma.message.count({
    where: { conversationId: conversation.id },
  });

  if (existingMessageCount === 0) {
    const firstAt = new Date(Date.now() - 5 * 60 * 1000);
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: ayse.id,
        content: "Merhaba Mert! Eşleşmemiz harika oldu, bu hafta sonu başlayalım mı?",
        createdAt: firstAt,
        readAt: firstAt,
      },
    });
    const last = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: mert.id,
        content: "Selam Ayşe, kesinlikle! Cumartesi öğleden sonra bana çok uygun.",
      },
    });
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageId: last.id, lastMessageAt: last.createdAt },
    });
  }

  console.log("Seed verileri başarıyla yüklendi.");
}

main()
  .catch((error) => {
    console.error("Seed hatası:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
