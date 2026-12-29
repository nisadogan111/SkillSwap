import { PrismaClient, SkillType, SkillLevel, MatchStatus, MatchSide, SessionType, SessionStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const SEED_PASSWORD = "SkillSwap123!";

// src/lib/password.ts ile aynı maliyet faktörü kullanılmalı.
function hashPassword(plainText) {
  return bcrypt.hashSync(plainText, 12);
}

function conversationPair(firstUserId, secondUserId) {
  return firstUserId < secondUserId
    ? { userAId: firstUserId, userBId: secondUserId }
    : { userAId: secondUserId, userBId: firstUserId };
}

async function upsertUser(user, passwordHash) {
  return prisma.user.upsert({
    where: { email: user.email },
    update: {
      name: user.name,
      bio: user.bio,
      location: user.location,
      role: user.role ?? "USER",
      passwordHash,
    },
    create: {
      ...user,
      passwordHash,
    },
  });
}

async function ensureConversation(match, messages) {
  const pair = conversationPair(match.requesterId, match.receiverId);
  const conversation = await prisma.conversation.upsert({
    where: { userAId_userBId: pair },
    update: { matchId: match.id },
    create: { matchId: match.id, ...pair },
  });

  const existingMessageCount = await prisma.message.count({
    where: { conversationId: conversation.id },
  });

  if (existingMessageCount > 0 || messages.length === 0) {
    return conversation;
  }

  let lastMessage = null;
  for (const [index, message] of messages.entries()) {
    const createdAt = new Date(Date.now() - (messages.length - index) * 6 * 60 * 1000);
    lastMessage = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: message.senderId,
        content: message.content,
        createdAt,
        readAt: message.read ? createdAt : null,
      },
    });
  }

  if (lastMessage) {
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageId: lastMessage.id, lastMessageAt: lastMessage.createdAt },
    });
  }

  return conversation;
}

async function main() {
  console.log("SkillSwap seed verileri yükleniyor...");
  const passwordHash = hashPassword(SEED_PASSWORD);

  const skillsData = [
    { name: "Python", slug: "python", category: "Yazılım", description: "Temel Python, veri analizi ve backend geliştirme." },
    { name: "TypeScript", slug: "typescript", category: "Yazılım", description: "Tip güvenli modern JavaScript ve web uygulamaları." },
    { name: "React", slug: "react", category: "Yazılım", description: "Bileşen tabanlı arayüz geliştirme ve state yönetimi." },
    { name: "SQL", slug: "sql", category: "Yazılım", description: "İlişkisel veritabanı sorguları ve veri modelleme." },
    { name: "Git", slug: "git", category: "Yazılım", description: "Sürüm kontrolü, branch stratejileri ve ekip çalışması." },
    { name: "UI/UX Tasarım", slug: "ui-ux-tasarim", category: "Tasarım", description: "Figma ile arayüz tasarımı ve kullanıcı deneyimi temelleri." },
    { name: "Figma Prototipleme", slug: "figma-prototipleme", category: "Tasarım", description: "Etkileşimli prototip, bileşen kütüphanesi ve tasarım sistemi." },
    { name: "Grafik Tasarım", slug: "grafik-tasarim", category: "Tasarım", description: "Tipografi, renk ve sosyal medya görselleri." },
    { name: "İngilizce Konuşma", slug: "ingilizce-konusma", category: "Yabancı Dil", description: "Günlük konuşma pratiği ve telaffuz geliştirme." },
    { name: "Almanca", slug: "almanca", category: "Yabancı Dil", description: "Günlük Almanca kalıplar ve temel gramer." },
    { name: "İspanyolca", slug: "ispanyolca", category: "Yabancı Dil", description: "Başlangıç seviyesinde konuşma ve kelime çalışmaları." },
    { name: "Gitar", slug: "gitar", category: "Müzik", description: "Akustik ve klasik gitar başlangıç-orta seviye dersleri." },
    { name: "Piyano", slug: "piyano", category: "Müzik", description: "Temel piyano tekniği, akorlar ve basit parçalar." },
    { name: "Şan", slug: "san", category: "Müzik", description: "Nefes, entonasyon ve sahne performansı." },
    { name: "Yoga", slug: "yoga", category: "Spor", description: "Başlangıç yoga akışları, nefes ve esneme." },
    { name: "Yüzme", slug: "yuzme", category: "Spor", description: "Su güvenliği ve temel yüzme stilleri." },
    { name: "Fotoğrafçılık", slug: "fotografcilik", category: "Sanat", description: "Kompozisyon, ışık ve mobil/DSLR çekim teknikleri." },
    { name: "Suluboya", slug: "suluboya", category: "Sanat", description: "Temel suluboya teknikleri ve renk karışımları." },
    { name: "İstatistik", slug: "istatistik", category: "Akademik", description: "Betimsel istatistik, olasılık ve veri yorumlama." },
    { name: "Akademik Yazım", slug: "akademik-yazim", category: "Akademik", description: "Makale yapısı, kaynak gösterme ve akademik dil." },
    { name: "Topluluk Önünde Konuşma", slug: "topluluk-onunde-konusma", category: "Kişisel Gelişim", description: "Sunum hazırlama, beden dili ve sahne hâkimiyeti." },
    { name: "Zaman Yönetimi", slug: "zaman-yonetimi", category: "Kişisel Gelişim", description: "Önceliklendirme, odak ve haftalık planlama." },
    { name: "Yemek Pişirme", slug: "yemek-pisirme", category: "Diğer", description: "Ev yemekleri, temel teknikler ve sofra düzeni." },
    { name: "Dijital Pazarlama", slug: "dijital-pazarlama", category: "Diğer", description: "İçerik, sosyal medya ve temel kampanya ölçümü." },
  ];

  const skills = {};
  for (const skill of skillsData) {
    skills[skill.slug] = await prisma.skill.upsert({
      where: { slug: skill.slug },
      update: {
        name: skill.name,
        category: skill.category,
        description: skill.description,
      },
      create: skill,
    });
  }

  const usersData = [
    { email: "admin@skillswap.dev", name: "SkillSwap Admin", location: "İstanbul", bio: "SkillSwap yönetim hesabı.", role: "ADMIN" },
    { email: "ayse@skillswap.dev", name: "Ayşe Yılmaz", location: "İstanbul", bio: "Bilgisayar mühendisliği öğrencisiyim. Python öğretip İngilizce pratiği yapmak istiyorum." },
    { email: "mert@skillswap.dev", name: "Mert Demir", location: "Ankara", bio: "İngilizce öğretmeniyim, boş zamanlarımda yazılım ve tasarım öğreniyorum." },
    { email: "zeynep@skillswap.dev", name: "Zeynep Kaya", location: "İzmir", bio: "Ürün tasarımcısıyım. Figma öğretebilir, akustik gitar öğrenebilirim." },
    { email: "can@skillswap.dev", name: "Can Öztürk", location: "Bursa", bio: "10 yıldır gitar çalıyorum, arayüz tasarımı öğrenmek istiyorum." },
    { email: "elif@skillswap.dev", name: "Elif Şahin", location: "İstanbul", bio: "Londra'da yaşadım, İngilizce konuşma pratiği yaptırabilirim. Python öğrenmek istiyorum." },
    { email: "deniz@skillswap.dev", name: "Deniz Arslan", location: "Antalya", bio: "Yoga eğitmeniyim. Fotoğrafçılık öğrenip daha iyi içerik üretmek istiyorum." },
    { email: "selin@skillswap.dev", name: "Selin Aydın", location: "Eskişehir", bio: "Grafik tasarımcıyım. React öğrenerek kendi portfolyomu geliştirmek istiyorum." },
    { email: "burak@skillswap.dev", name: "Burak Çelik", location: "Kocaeli", bio: "Backend geliştiriciyim. SQL ve Git öğretebilir, İspanyolca öğrenebilirim." },
    { email: "ece@skillswap.dev", name: "Ece Yıldız", location: "İzmir", bio: "Piyano çalıyorum. Akademik yazım konusunda destek arıyorum." },
    { email: "emre@skillswap.dev", name: "Emre Koç", location: "Ankara", bio: "Üniversitede istatistik çalışıyorum. Topluluk önünde konuşma pratiği yapmak istiyorum." },
    { email: "irem@skillswap.dev", name: "İrem Şen", location: "Adana", bio: "Yemek blogu yazıyorum. Dijital pazarlama ve fotoğrafçılık öğrenmek istiyorum." },
    { email: "kerem@skillswap.dev", name: "Kerem Aksoy", location: "Trabzon", bio: "Yüzme antrenörüyüm. Gitar öğrenmeye yeni başladım." },
    { email: "melis@skillswap.dev", name: "Melis Kurt", location: "Muğla", bio: "Almanca öğretmeniyim. UI/UX tasarımına meraklıyım." },
    { email: "oguzhan@skillswap.dev", name: "Oğuzhan Polat", location: "Gaziantep", bio: "Sunum koçuyum. Python ile veri analizi öğrenmek istiyorum." },
    { email: "derya@skillswap.dev", name: "Derya Acar", location: "Samsun", bio: "Şan dersi veriyorum. Zaman yönetimi ve İngilizce konuşma üzerine çalışıyorum." },
  ];

  const users = {};
  for (const user of usersData) {
    users[user.email] = await upsertUser(user, passwordHash);
  }

  const userSkillsData = [
    { email: "can@skillswap.dev", slug: "gitar", type: SkillType.TEACH, level: SkillLevel.EXPERT },
    { email: "can@skillswap.dev", slug: "ui-ux-tasarim", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "elif@skillswap.dev", slug: "ingilizce-konusma", type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { email: "elif@skillswap.dev", slug: "python", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "elif@skillswap.dev", slug: "typescript", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "ayse@skillswap.dev", slug: "python", type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { email: "ayse@skillswap.dev", slug: "ingilizce-konusma", type: SkillType.LEARN, level: SkillLevel.INTERMEDIATE },
    { email: "mert@skillswap.dev", slug: "ingilizce-konusma", type: SkillType.TEACH, level: SkillLevel.EXPERT },
    { email: "mert@skillswap.dev", slug: "python", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "zeynep@skillswap.dev", slug: "ui-ux-tasarim", type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { email: "zeynep@skillswap.dev", slug: "gitar", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "deniz@skillswap.dev", slug: "yoga", type: SkillType.TEACH, level: SkillLevel.EXPERT },
    { email: "deniz@skillswap.dev", slug: "fotografcilik", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "selin@skillswap.dev", slug: "grafik-tasarim", type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { email: "selin@skillswap.dev", slug: "react", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "burak@skillswap.dev", slug: "sql", type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { email: "burak@skillswap.dev", slug: "git", type: SkillType.TEACH, level: SkillLevel.EXPERT },
    { email: "burak@skillswap.dev", slug: "ispanyolca", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "ece@skillswap.dev", slug: "piyano", type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { email: "ece@skillswap.dev", slug: "akademik-yazim", type: SkillType.LEARN, level: SkillLevel.INTERMEDIATE },
    { email: "emre@skillswap.dev", slug: "istatistik", type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { email: "emre@skillswap.dev", slug: "topluluk-onunde-konusma", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "irem@skillswap.dev", slug: "yemek-pisirme", type: SkillType.TEACH, level: SkillLevel.EXPERT },
    { email: "irem@skillswap.dev", slug: "dijital-pazarlama", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "irem@skillswap.dev", slug: "fotografcilik", type: SkillType.LEARN, level: SkillLevel.INTERMEDIATE },
    { email: "kerem@skillswap.dev", slug: "yuzme", type: SkillType.TEACH, level: SkillLevel.EXPERT },
    { email: "kerem@skillswap.dev", slug: "gitar", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "melis@skillswap.dev", slug: "almanca", type: SkillType.TEACH, level: SkillLevel.EXPERT },
    { email: "melis@skillswap.dev", slug: "figma-prototipleme", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "oguzhan@skillswap.dev", slug: "topluluk-onunde-konusma", type: SkillType.TEACH, level: SkillLevel.EXPERT },
    { email: "oguzhan@skillswap.dev", slug: "python", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "derya@skillswap.dev", slug: "san", type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { email: "derya@skillswap.dev", slug: "zaman-yonetimi", type: SkillType.LEARN, level: SkillLevel.INTERMEDIATE },
    { email: "derya@skillswap.dev", slug: "ingilizce-konusma", type: SkillType.LEARN, level: SkillLevel.BEGINNER },
    { email: "ayse@skillswap.dev", slug: "react", type: SkillType.TEACH, level: SkillLevel.INTERMEDIATE },
    { email: "zeynep@skillswap.dev", slug: "figma-prototipleme", type: SkillType.TEACH, level: SkillLevel.ADVANCED },
    { email: "mert@skillswap.dev", slug: "akademik-yazim", type: SkillType.TEACH, level: SkillLevel.INTERMEDIATE },
    { email: "selin@skillswap.dev", slug: "fotografcilik", type: SkillType.TEACH, level: SkillLevel.INTERMEDIATE },
  ];

  for (const item of userSkillsData) {
    const userId = users[item.email].id;
    const skillId = skills[item.slug].id;
    await prisma.userSkill.upsert({
      where: {
        userId_skillId_type: {
          userId,
          skillId,
          type: item.type,
        },
      },
      update: { level: item.level },
      create: {
        userId,
        skillId,
        type: item.type,
        level: item.level,
      },
    });
  }

  const matchesData = [
    {
      requester: "ayse@skillswap.dev",
      receiver: "mert@skillswap.dev",
      status: MatchStatus.ACCEPTED,
      score: 2,
      note: "Merhaba Mert, Python karşılığında İngilizce konuşma pratiği yapabilir miyiz?",
      skills: [
        { slug: "python", taughtBy: MatchSide.REQUESTER },
        { slug: "ingilizce-konusma", taughtBy: MatchSide.RECEIVER },
      ],
      messages: [
        { sender: "ayse@skillswap.dev", content: "Merhaba Mert! Eşleşmemiz harika oldu, bu hafta sonu başlayalım mı?", read: true },
        { sender: "mert@skillswap.dev", content: "Selam Ayşe, kesinlikle! Cumartesi öğleden sonra bana çok uygun.", read: false },
      ],
    },
    {
      requester: "can@skillswap.dev",
      receiver: "zeynep@skillswap.dev",
      status: MatchStatus.ACCEPTED,
      score: 2,
      note: "Gitar karşılığında Figma ve arayüz tasarımı çalışabilir miyiz?",
      skills: [
        { slug: "gitar", taughtBy: MatchSide.REQUESTER },
        { slug: "ui-ux-tasarim", taughtBy: MatchSide.RECEIVER },
      ],
      messages: [
        { sender: "zeynep@skillswap.dev", content: "Can merhaba, gitar için sabırsızlanıyorum. Salı akşamı uygun musun?", read: true },
        { sender: "can@skillswap.dev", content: "Uygunum Zeynep. İlk derste temel akorlarla başlarız.", read: true },
      ],
    },
    {
      requester: "elif@skillswap.dev",
      receiver: "ayse@skillswap.dev",
      status: MatchStatus.ACCEPTED,
      score: 2,
      note: "İngilizce konuşma karşılığında Python temellerini öğrenmek istiyorum.",
      skills: [
        { slug: "ingilizce-konusma", taughtBy: MatchSide.REQUESTER },
        { slug: "python", taughtBy: MatchSide.RECEIVER },
      ],
      messages: [
        { sender: "elif@skillswap.dev", content: "Ayşe, ilk Python oturumunda değişkenler ve döngülerle başlayabilir miyiz?", read: true },
        { sender: "ayse@skillswap.dev", content: "Olur Elif. Karşılığında 20 dakika İngilizce konuşma pratiği yapalım.", read: false },
      ],
    },
    {
      requester: "ece@skillswap.dev",
      receiver: "mert@skillswap.dev",
      status: MatchStatus.ACCEPTED,
      score: 1,
      note: "Piyano karşılığında akademik yazım desteği alabilir miyim?",
      skills: [
        { slug: "piyano", taughtBy: MatchSide.REQUESTER },
        { slug: "akademik-yazim", taughtBy: MatchSide.RECEIVER },
      ],
      messages: [
        { sender: "ece@skillswap.dev", content: "Mert hocam, makale giriş paragrafımı birlikte gözden geçirebilir miyiz?", read: false },
      ],
    },
    {
      requester: "deniz@skillswap.dev",
      receiver: "selin@skillswap.dev",
      status: MatchStatus.PENDING,
      score: 1,
      note: "Yoga karşılığında fotoğrafçılıkta kompozisyon çalışmak isterim.",
      skills: [
        { slug: "yoga", taughtBy: MatchSide.REQUESTER },
        { slug: "fotografcilik", taughtBy: MatchSide.RECEIVER },
      ],
    },
    {
      requester: "burak@skillswap.dev",
      receiver: "melis@skillswap.dev",
      status: MatchStatus.PENDING,
      score: 0,
      note: "Git ve SQL öğretebilirim, karşılığında Almanca pratik yapmak istiyorum.",
      skills: [{ slug: "git", taughtBy: MatchSide.REQUESTER }],
    },
    {
      requester: "emre@skillswap.dev",
      receiver: "oguzhan@skillswap.dev",
      status: MatchStatus.PENDING,
      score: 2,
      note: "İstatistik karşılığında sunum pratiği yapabilir miyiz?",
      skills: [
        { slug: "istatistik", taughtBy: MatchSide.REQUESTER },
        { slug: "topluluk-onunde-konusma", taughtBy: MatchSide.RECEIVER },
      ],
    },
    {
      requester: "irem@skillswap.dev",
      receiver: "derya@skillswap.dev",
      status: MatchStatus.REJECTED,
      score: 0,
      note: "Yemek tarifleri karşılığında şan dersi alabilir miyim?",
      skills: [{ slug: "yemek-pisirme", taughtBy: MatchSide.REQUESTER }],
    },
    {
      requester: "kerem@skillswap.dev",
      receiver: "can@skillswap.dev",
      status: MatchStatus.PENDING,
      score: 2,
      note: "Yüzme öğretebilirim, senden gitar öğrenmek istiyorum.",
      skills: [
        { slug: "yuzme", taughtBy: MatchSide.REQUESTER },
        { slug: "gitar", taughtBy: MatchSide.RECEIVER },
      ],
    },
  ];

  for (const item of matchesData) {
    const requester = users[item.requester];
    const receiver = users[item.receiver];
    const match = await prisma.match.upsert({
      where: {
        requesterId_receiverId: {
          requesterId: requester.id,
          receiverId: receiver.id,
        },
      },
      update: {
        status: item.status,
        score: item.score,
        note: item.note,
      },
      create: {
        requesterId: requester.id,
        receiverId: receiver.id,
        status: item.status,
        score: item.score,
        note: item.note,
      },
    });

    await prisma.matchSkill.createMany({
      data: item.skills.map((skill) => ({
        matchId: match.id,
        skillId: skills[skill.slug].id,
        taughtBy: skill.taughtBy,
      })),
      skipDuplicates: true,
    });

    if (item.status === MatchStatus.ACCEPTED) {
      await ensureConversation(
        match,
        (item.messages ?? []).map((message) => ({
          senderId: users[message.sender].id,
          content: message.content,
          read: message.read,
        }))
      );
    }
  }

  const ayseMertMatch = await prisma.match.findUnique({
    where: {
      requesterId_receiverId: {
        requesterId: users["ayse@skillswap.dev"].id,
        receiverId: users["mert@skillswap.dev"].id,
      },
    },
  });
  const canZeynepMatch = await prisma.match.findUnique({
    where: {
      requesterId_receiverId: {
        requesterId: users["can@skillswap.dev"].id,
        receiverId: users["zeynep@skillswap.dev"].id,
      },
    },
  });
  const elifAyseMatch = await prisma.match.findUnique({
    where: {
      requesterId_receiverId: {
        requesterId: users["elif@skillswap.dev"].id,
        receiverId: users["ayse@skillswap.dev"].id,
      },
    },
  });
  const eceMertMatch = await prisma.match.findUnique({
    where: {
      requesterId_receiverId: {
        requesterId: users["ece@skillswap.dev"].id,
        receiverId: users["mert@skillswap.dev"].id,
      },
    },
  });

  const sessionSeeds = [
    ayseMertMatch
      ? {
          id: "seed-session-ayse-mert-complete",
          matchId: ayseMertMatch.id,
          hostId: users["ayse@skillswap.dev"].id,
          guestId: users["mert@skillswap.dev"].id,
          type: SessionType.IN_PERSON,
          meetingLink: null,
          scheduledAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
          status: SessionStatus.COMPLETED,
          notes: "Kadıköy kütüphanesinde Python ve İngilizce çalıştık.",
          completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
        }
      : null,
    canZeynepMatch
      ? {
          id: "seed-session-can-zeynep-online",
          matchId: canZeynepMatch.id,
          hostId: users["can@skillswap.dev"].id,
          guestId: users["zeynep@skillswap.dev"].id,
          type: SessionType.ONLINE,
          meetingLink: "https://meet.jit.si/skillswap-can-zeynep",
          scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
          status: SessionStatus.PLANNED,
          notes: "İlk gitar dersi online olacak.",
        }
      : null,
    elifAyseMatch
      ? {
          id: "seed-session-elif-ayse-cancel",
          matchId: elifAyseMatch.id,
          hostId: users["elif@skillswap.dev"].id,
          guestId: users["ayse@skillswap.dev"].id,
          type: SessionType.IN_PERSON,
          meetingLink: null,
          scheduledAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          status: SessionStatus.CANCELLED,
          notes: "Program çakışması nedeniyle iptal.",
          cancelledAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        }
      : null,
    eceMertMatch
      ? {
          id: "seed-session-ece-mert-noshow",
          matchId: eceMertMatch.id,
          hostId: users["ece@skillswap.dev"].id,
          guestId: users["mert@skillswap.dev"].id,
          type: SessionType.IN_PERSON,
          meetingLink: null,
          scheduledAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          status: SessionStatus.NO_SHOW,
          notes: "Piyano oturumuna gelinmedi.",
          noShowAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          noShowUserId: users["mert@skillswap.dev"].id,
        }
      : null,
  ].filter(Boolean);

  for (const item of sessionSeeds) {
    // Seed oturumu ilk durumuna dönerken sonradan oluşan puan hareketleri temizlenir.
    await prisma.pointsLedger.deleteMany({
      where: { OR: [{ refId: item.id }, { refId: { startsWith: `${item.id}:` } }] },
    });
    await prisma.skillSession.upsert({
      where: { id: item.id },
      update: {
        type: item.type,
        meetingLink: item.meetingLink,
        scheduledAt: item.scheduledAt,
        status: item.status,
        notes: item.notes,
        completedAt: item.completedAt ?? null,
        cancelledAt: item.cancelledAt ?? null,
        noShowAt: item.noShowAt ?? null,
        noShowUserId: item.noShowUserId ?? null,
      },
      create: item,
    });
  }

  const completedSessionId = "seed-session-ayse-mert-complete";
  const noShowSessionId = "seed-session-ece-mert-noshow";
  const ledgerSeeds = [
    {
      userId: users["ayse@skillswap.dev"].id,
      amount: 10,
      reason: "SESSION_COMPLETED",
      refId: completedSessionId,
    },
    {
      userId: users["mert@skillswap.dev"].id,
      amount: 10,
      reason: "SESSION_COMPLETED",
      refId: completedSessionId,
    },
    {
      userId: users["mert@skillswap.dev"].id,
      amount: -5,
      reason: "SESSION_NO_SHOW",
      refId: noShowSessionId,
    },
  ];

  const seededSessionIds = new Set(sessionSeeds.map((item) => item.id));
  for (const entry of ledgerSeeds) {
    // Oturumu oluşturulmayan kayıt için sahipsiz puan yazılmaz.
    if (!seededSessionIds.has(entry.refId)) continue;
    await prisma.pointsLedger.upsert({
      where: {
        userId_reason_refId: {
          userId: entry.userId,
          reason: entry.reason,
          refId: entry.refId,
        },
      },
      update: { amount: entry.amount },
      create: entry,
    });
  }

  const demoAyse = await prisma.user.findUnique({
    where: { email: "ayse@skillswap.dev" },
    select: {
      email: true,
      role: true,
      bio: true,
      location: true,
      _count: { select: { userSkills: true } },
    },
  });
  if (!demoAyse || demoAyse.role !== "USER" || demoAyse._count.userSkills < 2) {
    throw new Error("Seed demo kullanıcısı ayse@skillswap.dev eksik veya boş.");
  }

  const adminAccount = await prisma.user.findUnique({
    where: { email: "admin@skillswap.dev" },
    select: { email: true, role: true },
  });
  if (adminAccount?.role !== "ADMIN") {
    throw new Error("Seed admin hesabı ADMIN rolünde değil.");
  }

  const elevatedUsers = await prisma.user.findMany({
    where: {
      email: { in: usersData.map((user) => user.email) },
      NOT: { email: "admin@skillswap.dev" },
      role: { not: "USER" },
    },
    select: { email: true, role: true },
  });
  if (elevatedUsers.length > 0) {
    throw new Error("Seed normal kullanıcıları USER rolünde değil.");
  }

  // E2E ve önceki kontrol turlarından kalan deneme hesapları vitrini kirletmesin.
  const leftover = await prisma.user.deleteMany({
    where: {
      OR: [
        { email: { startsWith: "e2e-" } },
        { email: { startsWith: "sonkontrol-" } },
      ],
    },
  });
  if (leftover.count > 0) {
    console.log(`Temizlenen deneme hesabı: ${leftover.count}`);
  }

  console.log("Seed verileri başarıyla yüklendi.");
  console.log("Demo kullanıcı: ayse@skillswap.dev");
  console.log("Admin hesabı ADMIN rolünde: admin@skillswap.dev");
}

main()
  .catch((error) => {
    console.error("Seed hatası:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
