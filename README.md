# SkillSwap
SkillSwap is a peer-to-peer skill-sharing platform where users can teach and learn skills, connect with others, and build a trusted learning community through a rating system.

İnsanların bildikleri becerileri takas ettiği web platformu.

Teknoloji: Next.js 14.2 (App Router), TypeScript 5.4, Tailwind CSS 3.4, shadcn/ui, Prisma 6.19, PostgreSQL, NextAuth.js v5, Zod 3.25.

Yol haritası: [YOL_HARITASI.md](./YOL_HARITASI.md) · Değişiklikler: [CHANGELOG.md](./CHANGELOG.md) · Kapsam: [PROJECT_SCOPE.md](./PROJECT_SCOPE.md)

## Proje makalesi

B aşaması proje raporu: [PROJE_MAKALESI.md](./PROJE_MAKALESI.md)

## Son kontrol ve güvenlik

Son aşama senaryo, arayüz ve güvenlik raporu: [SON_KONTROL_VE_GUVENLIK_RAPORU.md](./SON_KONTROL_VE_GUVENLIK_RAPORU.md)

## Canlı Demo URL

[https://skill-swap-seven-navy.vercel.app](https://skill-swap-seven-navy.vercel.app)

## Demo hesapları

- Normal kullanıcı: `ayse@skillswap.dev` / `SkillSwap123!`
- Admin: `admin@skillswap.dev` / `SkillSwap123!`

Admin girişi `/admin` yönetim paneline, normal kullanıcı girişi `/dashboard` paneline gider.

## Yerel çalıştırma

1. [Node.js](https://nodejs.org/) 18.17 veya üzeri kurulu olmalı (önerilen: 22 LTS).
2. Bağımlılıkları kurun:

```powershell
npm install
```

3. `.env.example` dosyasını `.env` olarak kopyalayın ve `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_URL` değerlerini doldurun.
4. Veritabanı migration'larını uygulayın ve isteğe bağlı demo verisini yükleyin:

```powershell
npm run db:deploy
npm run db:seed
```

5. Geliştirme sunucusunu başlatın:

```powershell
npm run dev
```

Tarayıcıda [http://localhost:3000](http://localhost:3000) adresini açın.

## Kontroller

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Yerel üretim sunucusu: `npm run build` ardından `npm run start`. `npm run test:e2e` önce `npm run build` gerektirir.

## Canlıya alma (Vercel + Neon)

1. [Neon](https://console.neon.tech) üzerinde bir PostgreSQL projesi oluşturun. `pg_trgm` uzantısı migration ile açılır.
2. Connection string'lerden **pooled** olanı `DATABASE_URL`, **direct** olanı `DIRECT_URL` olarak kopyalayın. İkisinde de `sslmode=require` olsun.
3. [Vercel](https://vercel.com) hesabına GitHub ile girin, `nisadogan111/SkillSwap` deposunu import edin.
4. Environment Variables (Production + Preview):
   - `DATABASE_URL`
   - `DIRECT_URL`
   - `AUTH_SECRET` (en az 32 karakter; yereldekinden farklı üretin)
   - `AUTH_URL` (`https://skill-swap-seven-navy.vercel.app` veya özel alan adı)
   - `AUTH_TRUST_HOST` (`true`)
   - `ONLINE_SESSIONS` (`true` / `false`)
   - `POINTS_ENABLED` (`true` / `false`)
5. Deploy edin. Vercel `vercel-build` betiğini çalıştırır: Prisma Client üretilir, migration'lar uygulanır, Next.js derlenir.
6. İsteğe bağlı demo veri: yerelde `DATABASE_URL` ve `DIRECT_URL` değerlerini Neon adresleri yapıp `npm run db:seed` çalıştırın. Canlıda seed şifrelerini değiştirmeyi unutmayın.
7. Özel alan adı: Vercel → Project → Settings → Domains. SSL otomatik açılır. `AUTH_URL` değerini `https://alanadiniz` yapıp yeniden deploy edin.
8. `www` kullanıyorsanız Vercel Domains ekranında `www` → apex (veya tersi) yönlendirmesini seçin.

Supabase kullanıyorsanız pooler (6543, `pgbouncer=true`) adresini `DATABASE_URL`, doğrudan 5432 adresini `DIRECT_URL` yapın.

Canlı kontrol: `https://<alan>/api/health/db` → `{ "ok": true, "database": "connected" }`.

## Faz 17-18

1-16 korundu, 17-18 eklendi.

- **Faz 17:** Kabul edilmiş eşleşmelerde yüz yüze veya online oturum planlanır. Online oturumda Zoom / Meet / Jitsi gibi harici bir `https` link zorunludur. Görüşme uygulamaya gömülmez.
- **Faz 18:** Puanlar `points_ledger` tablosunda tutulur. Kullanıcı bakiyesi bu defterden hesaplanır. Tamamlanan oturum her iki tarafa +10 puan yazar. Aynı iki kişi 7 günde en fazla 2 kez tamamlanma puanı alabilir. Aynı oturum için mükerrer puan yazılmaz. Tamamlanmış oturum iptal edilirse yazılmış puanlar geri alınır; gelinmeyen oturumda gelmeyen tarafa -5 uygulanır.
- Bayraklar: `ONLINE_SESSIONS`, `POINTS_ENABLED` (tanımsızsa açık). Ayrıntı için `.env.example`, [faz-17.md](./faz-17.md) ve [faz-18.md](./faz-18.md).

Oturumlar: `/sessions` · Puan geçmişi: `/points`

### Yapılan düzeltmeler

- `.gitignore` eksik derleme çıktısı, log, geçici dosya, arşiv ve döküm kurallarıyla tamamlandı.
- Kullanılmayan `src/app/fonts/GeistVF.woff` yazı tipi kaldırıldı.
- Yol haritasındaki sürümler ve faz dosyalarındaki tutarsızlıklar düzeltildi.
- README'deki yerel kurulum adımları, test komutları ve klasör yapısı güncellendi.
- Oturum tarihi doğrulaması, eşzamanlı güncelleme hata mesajı ve seed tutarlılığı iyileştirildi.

Ayrıntılar: [CHANGELOG.md](./CHANGELOG.md)

## Klasör yapısı

```
prisma/           Şema, migration'lar ve seed
src/
  app/            Sayfalar, API rotaları, layout, loading, error ve 404
  components/     Uygulama bileşenleri
  components/ui/  shadcn/ui bileşenleri
  hooks/          React hook'ları
  lib/            İş mantığı, doğrulama ve yardımcı fonksiyonlar
tests/            Vitest (unit) ve Playwright (e2e) testleri
```

Yeni shadcn bileşeni eklemek için: `npx shadcn@2.1.8 add <bileşen>`

`.env` dosyasını Git'e eklemeyin; şablon için `.env.example` dosyasına bakın.
