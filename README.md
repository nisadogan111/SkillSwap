# SkillSwap
SkillSwap is a peer-to-peer skill-sharing platform where users can teach and learn skills, connect with others, and build a trusted learning community through a rating system.

İnsanların bildikleri becerileri takas ettiği web platformu.

Teknoloji: Next.js 14.2 (App Router), TypeScript 5.4, Tailwind CSS 3.4, shadcn/ui.

## Yerel çalıştırma

1. [Node.js](https://nodejs.org/) 18.17 veya üzeri kurulu olmalı (önerilen: 22 LTS).
2. Bağımlılıkları kurun:

```powershell
npm install
```

3. Geliştirme sunucusunu başlatın:

```powershell
npm run dev
```

Tarayıcıda [http://localhost:3000](http://localhost:3000) adresini açın.

## Kontroller

```powershell
npm run lint
npm run typecheck
npm run build
```

## Klasör yapısı

```
src/
  app/            Sayfalar, layout, loading, error ve 404
  components/     Uygulama bileşenleri
  components/ui/  shadcn/ui bileşenleri
  lib/utils.ts    cn() yardımcı fonksiyonu
```

Yeni shadcn bileşeni eklemek için: `npx shadcn@2.1.8 add <bileşen>`

`.env` dosyasını Git'e eklemeyin; şablon için `.env.example` dosyasına bakın.
