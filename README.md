# SkillSwap

**Yapay Zeka Uygulamaları Dersi Final Projesi — Kullanım Kılavuzu**

SkillSwap, kullanıcıların bildikleri becerileri öğretip karşılığında yeni beceriler öğrendiği, karşılıklı eşleşme önerileri sunan bir web uygulamasıdır.

**Canlı demo:** [https://skill-swap-seven-navy.vercel.app](https://skill-swap-seven-navy.vercel.app)

## İçindekiler

- [Proje Hakkında](#proje-hakkında)
- [Kullanılan Yapay Zeka Yöntemleri ve Algoritmalar](#kullanılan-yapay-zeka-yöntemleri-ve-algoritmalar)
- [Gereksinimler ve Kütüphaneler](#gereksinimler-ve-kütüphaneler)
- [Kurulum](#kurulum)
- [Projeyi Çalıştırma](#projeyi-çalıştırma)
- [Demo Hesapları](#demo-hesapları)
- [Örnek Kullanım Senaryosu](#örnek-kullanım-senaryosu)
- [Ekran Görüntüleri](#ekran-görüntüleri)
- [Proje Yapısı](#proje-yapısı)
- [Canlıya Alma](#canlıya-alma)
- [Ek Belgeler](#ek-belgeler)
- [GitHub Deposu](#github-deposu)

## Proje Hakkında

### Amaç

Projenin amacı, birbirine bir şey öğretebilecek kişileri otomatik olarak buluşturarak öğrenmeyi ücretsiz ve karşılıklı hâle getirmektir. Örneğin Python bilen ve İngilizce pratik yapmak isteyen bir öğrenci, İngilizce bilen ve Python öğrenmek isteyen biriyle eşleşebilir. Birincil hedef kitle üniversite öğrencileridir.

### Kısa Açıklama

Kullanıcılar profiline **Biliyorum** ve **Öğrenmek istiyorum** etiketleriyle beceri ekler. Öneri sistemi bu becerileri diğer kullanıcılarınkiyle karşılaştırır ve iki tarafın da kazançlı çıkacağı takas ortaklarını sıralı olarak önerir. Her önerinin neden yapıldığı kart üzerinde açıklanır.

### Temel Özellikler

- E-posta ve şifre ile kayıt, giriş ve profil düzenleme
- Kategori ve seviyeye göre beceri ekleme
- Topluluk becerilerinde arama ve filtreleme
- Kişiye özel eşleşme ve beceri önerileri
- Takas isteği gönderme, kabul etme, reddetme ve geri çekme
- Kabul edilen eşleşmelerde mesajlaşma ve bildirimler
- Yüz yüze veya online oturum planlama
- Puan sistemi, puan geçmişi ve kullanıcı sıralaması
- Yönetici paneli
- Açık/koyu tema, mobil uyumlu arayüz ve cihaza yüklenebilir uygulama (PWA) desteği

## Kullanılan Yapay Zeka Yöntemleri ve Algoritmalar

Proje, **kural tabanlı (bilgi tabanlı) ve içerik tabanlı bir öneri sistemi** kullanır. Kararlar, kullanıcıların profilinde belirttiği beceriler üzerinden açık kurallarla verilir. Bu sayede her öneri deterministik ve açıklanabilirdir. Sistem eğitilmiş bir makine öğrenmesi modeli veya harici bir yapay zeka servisi kullanmaz.

| Bileşen | Yöntem | Kaynak dosya |
| --- | --- | --- |
| Eşleşme önerisi | Kural tabanlı karşılıklı öneri, küme kesişimi, çok ölçütlü sıralama | `src/lib/match-algorithm.ts` |
| Uyum yüzdesi | Skordan yüzdeye sezgisel dönüşüm | `src/lib/compatibility.ts` |
| Beceri önerisi | İçerik tabanlı (kategori) ve popülerlik tabanlı hibrit öneri | `src/lib/skills.ts` |
| Beceri arama | Metin normalizasyonu ve trigram indeksli alt dizi araması | `src/lib/skill-options.ts`, `src/lib/skills.ts` |
| Puanlama ve sıralama | Kural tabanlı puan defteri ve yarışma sıralaması | `src/lib/points.ts` |

### 1. Karşılıklı Eşleşme Önerisi (Reciprocal Recommendation)

**Kural:** A kullanıcısının öğrenmek istediği en az bir beceriyi B biliyor **ve** B'nin öğrenmek istediği en az bir beceriyi A biliyor olmalıdır. Tek yönlü örtüşmeler öneri listesine alınmaz.

**Algoritmanın adımları:**

1. Kullanıcının becerileri `Bildiğim` ve `Öğrenmek istediğim` olmak üzere iki kümeye ayrılır. Kümelerden biri boşsa öneri üretilmez.
2. Karşılıklılık kuralını sağlayan adaylar veritabanında filtrelenir. Kullanıcının kendisi ile bekleyen veya kabul edilmiş eşleşmesi olan kişiler dışarıda bırakılır. En fazla 100 aday değerlendirilir.
3. Her aday için iki küme kesişimi hesaplanır ve skor bulunur:

```text
X    = Bildiğim ∩ Adayın öğrenmek istedikleri
Y    = Öğrenmek istediğim ∩ Adayın bildikleri
Skor = |X| + |Y|          (karşılıklı eşleşmede en az 2)
```

4. Adaylar şu öncelik sırasıyla dizilir:
   1. Toplam skoru yüksek olan önce gelir.
   2. Skorlar eşitse daha dengeli takas önce gelir. Denge ölçütü `min(|X|, |Y|)` değeridir. Örneğin 2 + 2 dağılımı, 3 + 1 dağılımının önüne geçer.
   3. Eşitlik sürerse adaylar isme göre Türkçe alfabetik sırayla dizilir.
5. Varsayılan olarak ilk 12 öneri gösterilir.

Sonuçlar kullanıcı başına 5 dakika önbellekte tutulur. Kullanıcı kendi becerilerini değiştirdiğinde veya bir eşleşme işlemi yapıldığında önbellek hemen yenilenir. Diğer kullanıcıların beceri değişiklikleri en geç 5 dakika içinde yansır.

**Açıklanabilirlik:** Her öneri kartında **Neden eşleştiniz?** açıklaması ile **Sana öğretebilir** ve **Sen ona öğretebilirsin** listeleri bulunur. İstek gönderildiğinde skor ve örtüşen beceriler eşleşme kaydına yazılır.

**Sınırlar:** Eşleşme aynı katalog becerisi üzerinden yapılır. Beceri seviyesi, konum ve kullanıcı puanı skoru etkilemez. Katalogdan elle gönderilen tek yönlü isteklere izin verilir ve bunların skoru 0 olur.

### 2. Uyum Yüzdesi

Kartlardaki uyum halkası, skoru aşağıdaki formülle görsel bir yüzdeye çevirir:

```text
Uyum (%) = min(99, 46 + 12 × Skor)      (Skor 0 ise %0)
```

| Skor | Uyum |
| --- | --- |
| 2 | %70 |
| 3 | %82 |
| 4 | %94 |
| 5 ve üzeri | %99 |

Bu değer istatistiksel bir olasılık değildir; skoru kolay okunur hâle getiren görsel bir göstergedir.

### 3. Beceri Önerisi

Paneldeki **Önerilen beceriler** bölümü 6 beceri gösterir:

1. Kullanıcının profilinde zaten bulunan beceriler çıkarılır.
2. Kullanıcının öğrenmek istediği becerilerin kategorilerindeki beceriler önceliklidir (içerik tabanlı).
3. Bu beceriler, toplulukta kaç kez eklendiğine göre azalan sırada dizilir (popülerlik tabanlı). Eşitlikte alfabetik sıra kullanılır.
4. Liste 6'ya ulaşmazsa kalan yerler diğer kategorilerdeki en popüler becerilerle doldurulur.
5. Henüz öğrenme tercihi belirtmemiş kullanıcıya doğrudan en popüler beceriler gösterilir. Böylece yeni kullanıcı için soğuk başlangıç (cold start) sorunu azaltılır.

Ana sayfada öne çıkan beceriler de aynı popülerlik ölçütüyle seçilir.

### 4. Beceri Arama ve Tekilleştirme

- Arama metni Unicode NFKC ile normalize edilir; kontrol karakterleri ve joker karakterler temizlenir.
- Arama, beceri adı, açıklama ve kullanıcı notunda büyük/küçük harf duyarsız alt dizi eşleşmesiyle (`ILIKE`) yapılır.
- Beceri adı ve açıklaması üzerindeki PostgreSQL `pg_trgm` GIN indeksleri bu aramayı hızlandırır.
- Yeni beceri adları Türkçe karakterler dönüştürülerek standart bir anahtara (slug) çevrilir. Aynı anahtara sahip beceri varsa mevcut kayıt kullanılır; böylece eşleşme algoritması ortak bir katalog üzerinde çalışır.

### 5. Puanlama ve Sıralama

- Tamamlanan her oturumda iki tarafa da **+10** puan yazılır.
- Oturuma gelmeyen taraftan **5** puan düşülür.
- Aynı iki kişi son 7 gün içinde en fazla **2** oturumdan puan kazanabilir.
- Aynı oturum için mükerrer puan yazılmaz. Tamamlanmış bir oturum iptal edilirse yazılan puanlar ters kayıtla geri alınır.
- Bakiye, `points_ledger` tablosundaki hareketlerin toplamıdır.
- Sıralamada pozitif bakiyeli ilk 10 kullanıcı gösterilir. Eşit puanlılar aynı sırayı paylaşır ve sonraki sıra atlanır (1, 1, 3).

### Destekleyici Algoritmalar

- **Durum geçişleri:** Eşleşme ve oturum durumları tanımlı kurallara göre değişir. Eşzamanlı isteklerde yalnızca bir işlem geçerli olur.
- **Hız sınırlama:** Sabit zaman pencereli sayaç kullanılır. Örneğin aynı IP ve e-posta için 15 dakikada 5 başarısız giriş denemesine ve dakikada 30 mesaja izin verilir.
- **Parola güvenliği:** Şifreler bcrypt ile (maliyet faktörü 12) özetlenir.

## Gereksinimler ve Kütüphaneler

### Ön Koşullar

- **Node.js** 22.13 veya üzeri (npm ile birlikte gelir)
- **PostgreSQL** veritabanı (yerel kurulum veya [Neon](https://neon.tech) gibi bir bulut servisi)
- **Git**

### Kütüphaneler

Proje Node.js tabanlı olduğu için bağımlılıklar `requirements.txt` yerine `package.json` dosyasında tanımlıdır ve `npm install` ile birlikte kurulur.

| Paket | Sürüm | Kullanım amacı |
| --- | --- | --- |
| `next` | 14.2 | Web çatısı (App Router) |
| `react`, `react-dom` | 18.3 | Kullanıcı arayüzü |
| `typescript` | 5.4 | Programlama dili |
| `prisma`, `@prisma/client` | 6.19 | Veritabanı erişimi ve migration |
| `next-auth` | 5.0 (beta) | Kimlik doğrulama |
| `bcryptjs` | 2.4 | Şifre özetleme |
| `zod` | 3.25 | Girdi doğrulama |
| `tailwindcss`, `tailwindcss-animate`, `postcss` | 3.4 / 1.0 / 8 | Stil |
| `@radix-ui/react-slot`, `class-variance-authority`, `clsx`, `tailwind-merge` | — | shadcn/ui bileşen altyapısı |
| `sharp` | 0.35 | Görsel işleme |
| `vitest`, `@vitest/coverage-v8` | 3.2 | Birim testleri |
| `@playwright/test` | 1.66 | Uçtan uca testler |
| `eslint`, `eslint-config-next` | 8 / 14.2 | Kod denetimi |
| `netlify-cli`, `@netlify/plugin-nextjs` | — | Netlify dağıtımı |

## Kurulum

### 1. Projeyi indirin

```bash
git clone https://github.com/nisadogan111/SkillSwap.git
cd SkillSwap
```

### 2. Bağımlılıkları kurun

```bash
npm install
```

Kurulum sırasında Prisma Client otomatik olarak oluşturulur.

### 3. Ortam değişkenlerini ayarlayın

`.env.example` dosyasını `.env` adıyla kopyalayın:

```bash
cp .env.example .env
```

Ardından `.env` dosyasındaki değerleri doldurun:

| Değişken | Açıklama |
| --- | --- |
| `DATABASE_URL` | PostgreSQL bağlantı adresi |
| `DIRECT_URL` | Migration için doğrudan bağlantı adresi. Yerel veritabanında `DATABASE_URL` ile aynı olabilir. |
| `AUTH_SECRET` | Oturumları korumak için en az 32 karakterlik rastgele anahtar |
| `AUTH_URL` | Uygulamanın adresi. Yerelde `http://localhost:3000` |
| `ONLINE_SESSIONS` | Online oturumları açar veya kapatır (`true` / `false`, varsayılan açık) |
| `POINTS_ENABLED` | Puan sistemini açar veya kapatır (`true` / `false`, varsayılan açık) |

`AUTH_SECRET` üretmek için:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

`.env` dosyası gizli bilgiler içerir; Git deposuna eklemeyin.

### 4. Veritabanını hazırlayın

Önce boş bir PostgreSQL veritabanı oluşturun (örneğin `skillswap`), sonra tabloları kurun:

```bash
npm run db:deploy
```

### 5. Demo verisini yükleyin

```bash
npm run db:seed
```

Bu komut 24 beceri, 16 demo hesabı ile örnek eşleşme, mesaj, oturum ve puan kayıtları oluşturur. Aşağıdaki kullanım senaryosu bu veriyi kullanır.

## Projeyi Çalıştırma

### Geliştirme modu

```bash
npm run dev
```

Tarayıcıda [http://localhost:3000](http://localhost:3000) adresini açın. Sunucuyu durdurmak için terminalde `Ctrl + C` tuşlarına basın.

### Üretim modu

```bash
npm run build
npm run start
```

PWA desteği (service worker) üretim modunda etkindir. Uygulamayı Chrome veya Edge'de **Uygulamayı yükle** düğmesiyle, iPhone'da **Paylaş → Ana Ekrana Ekle** yoluyla kurabilirsiniz.

Veritabanı bağlantısını [http://localhost:3000/api/health/db](http://localhost:3000/api/health/db) adresinden kontrol edebilirsiniz.

### Testler ve kontroller

```bash
npm run lint        # Kod denetimi
npm run typecheck   # Tip denetimi
npm test            # Birim testleri
```

Yalnızca eşleşme algoritmasının testlerini çalıştırmak için:

```bash
npm test -- tests/unit/match-algorithm.test.ts
```

Uçtan uca testler için:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

### Sık Karşılaşılan Sorunlar

| Sorun | Çözüm |
| --- | --- |
| Windows PowerShell'de `npm.ps1 cannot be loaded` hatası | Komutları `npm.cmd` ile çalıştırın (örneğin `npm.cmd run dev`) veya Komut İstemi'ni kullanın. |
| Veritabanına bağlanılamıyor | PostgreSQL'in çalıştığını ve `DATABASE_URL` ile `DIRECT_URL` değerlerini kontrol edin. |
| 3000 portu kullanımda | `npm run dev -- -p 3001` komutunu kullanın ve `AUTH_URL` değerini `http://localhost:3001` yapın. |
| Öneri listesi boş | Profilinize en az bir **Biliyorum** ve bir **Öğrenmek istiyorum** becerisi ekleyin. |

## Demo Hesapları

Tüm demo hesaplarının şifresi `SkillSwap123!` şeklindedir.

| Hesap | E-posta | Neler görülebilir |
| --- | --- | --- |
| Ayşe Yılmaz | `ayse@skillswap.dev` | Kabul edilmiş eşleşmeler, mesajlar, oturumlar ve puanlar |
| Elif Şahin | `elif@skillswap.dev` | Örnek senaryodaki karşı taraf |
| Can Öztürk | `can@skillswap.dev` | Bekleyen gelen istek ve planlanmış online oturum |
| Yönetici | `admin@skillswap.dev` | Yönetim paneli |

Normal kullanıcılar girişten sonra `/dashboard`, yönetici ise `/admin` sayfasına yönlendirilir.

## Örnek Kullanım Senaryosu

Bu senaryoda yeni bir kullanıcı Python ve TypeScript öğretmek, karşılığında İngilizce konuşma pratiği yapmak ister. Demo hesapları arasındaki karşılıklı eşleşmeler zaten kurulmuş olduğundan, öneri sistemini görmek için yeni bir hesap açılır.

### 1. Hesap oluşturun

Ana sayfada **Kayıt ol** düğmesine tıklayın. Ad soyad, e-posta ve şifrenizi girin. Şifre en az 8 karakter olmalı, en az bir harf ve bir rakam içermelidir. Kayıttan sonra **Panel** açılır.

### 2. Becerilerinizi ekleyin

Panelde **Beceri ekle** düğmesine tıklayın ve aşağıdaki üç beceriyi sırayla ekleyin. Her biri için etiketi, kategoriyi, beceriyi ve seviyeyi seçip **Beceriyi ekle** düğmesine basın.

| Etiket | Kategori | Beceri | Seviye |
| --- | --- | --- | --- |
| Biliyorum | Yazılım | Python | İleri |
| Biliyorum | Yazılım | TypeScript | Orta |
| Öğrenmek istiyorum | Yabancı Dil | İngilizce Konuşma | Başlangıç |

### 3. Önerileri inceleyin

**Panel** sayfasındaki **Sana önerilen eşleşmeler** bölümüne inin. Sistem şu sırayla öneri sunar:

| Sıra | Kişi | Sana öğretebilir | Sen ona öğretebilirsin | Skor | Uyum |
| --- | --- | --- | --- | --- | --- |
| 1 | Elif Şahin | İngilizce Konuşma | Python, TypeScript | 3 | %82 |
| 2 | Mert Demir | İngilizce Konuşma | Python | 2 | %70 |

Python öğrenmek isteyen Oğuzhan Polat listede yer almaz, çünkü size İngilizce öğretemez. **Önerilen beceriler** bölümünün başında ise Yabancı Dil kategorisinden beceriler görünür.

### 4. Takas isteği gönderin

Elif Şahin'in kartında **Takas isteği gönder** düğmesine tıklayın. Ardından **Çıkış yap** ile hesabınızdan çıkın.

### 5. İsteği kabul edin

`elif@skillswap.dev` ile giriş yapın. Bildirim zilinde yeni isteği görebilirsiniz. **Eşleşmeler** sayfasında **Kabul et** düğmesine tıklayın.

### 6. Mesajlaşın

Kabul edilen eşleşmenin kartında **Mesaj gönder** düğmesine tıklayın. Mesajınızı yazıp `Enter` ile gönderin.

### 7. Oturum planlayın

**Eşleşmeler** sayfasına dönüp aynı kartta **Oturum planla** düğmesine tıklayın. **Yüz yüze** veya **Online** türünü seçin. Online oturum için `https://` ile başlayan bir toplantı linki girin (örneğin `https://meet.jit.si/skillswap-ornek`). Tarih ve saati belirleyip **Oturumu kaydet** düğmesine basın.

### 8. Oturumu tamamlayın ve puanları görün

Açılan oturum detayında **Tamamlandı** düğmesine tıklayın. İki taraf da 10 puan kazanır. **Puanlar** sayfasında bakiyenizi, puan geçmişinizi ve kullanıcı sıralamasını görebilirsiniz.

### Diğer Kullanımlar

- **Hızlı inceleme:** `ayse@skillswap.dev` ile giriş yaparak hazır eşleşme, mesaj, oturum ve puan verilerini gezebilirsiniz.
- **Elle arama:** **Beceri ara** sayfasında arama yapın, kategori veya etikete göre filtreleyin. Bir kaydı açıp isteğe bağlı bir notla takas isteği gönderebilirsiniz.
- **Yönetim:** `admin@skillswap.dev` ile giriş yaparak genel istatistikleri, kullanıcıları, becerileri, eşleşmeleri ve mesajları inceleyebilirsiniz. Yönetici kullanıcı rolünü değiştirebilir, kullanıcıları ve kullanıcıların beceri kayıtlarını silebilir.

## Ekran Görüntüleri

Uygulamanın güncel ekranları [canlı demoda](https://skill-swap-seven-navy.vercel.app) demo hesaplarıyla incelenebilir. Başlıca ekranlar şunlardır:

| Ekran | Adres |
| --- | --- |
| Ana sayfa | `/` |
| Panel ve öneriler | `/dashboard` |
| Beceri ekleme | `/skills/new` |
| Beceri arama | `/skills/browse` |
| Eşleşmeler | `/matches` |
| Mesajlar | `/messages` |
| Oturumlar | `/sessions` |
| Puanlar ve sıralama | `/points` |
| Yönetim paneli | `/admin` |

<!-- Ekran görüntüsü eklemek için dosyayı docs/screenshots/ klasörüne koyun ve şu biçimi kullanın:
![Panel ve eşleşme önerileri](./docs/screenshots/panel.png)
-->

## Proje Yapısı

```text
prisma/           Veritabanı şeması, migration dosyaları ve demo verisi
public/           PWA ikonları ve service worker
src/
  app/            Sayfalar ve API uç noktaları
  components/     Arayüz bileşenleri
  hooks/          React hook'ları
  lib/            Eşleşme algoritması, iş kuralları ve doğrulamalar
tests/            Birim (Vitest) ve uçtan uca (Playwright) testleri
```

## Canlıya Alma

Uygulama Vercel veya Netlify üzerinde, Neon PostgreSQL ile yayınlanabilir.

1. Neon'da bir veritabanı oluşturun. Havuzlu (pooled) adresi `DATABASE_URL`, doğrudan (direct) adresi `DIRECT_URL` olarak kullanın. İkisinde de `sslmode=require` bulunmalıdır.
2. Barındırma servisinde `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_URL` (canlı adres) ve `AUTH_TRUST_HOST=true` değişkenlerini tanımlayın. Canlı ortam için ayrı bir `AUTH_SECRET` üretin.
3. Dağıtımı başlatın. Vercel `vercel-build`, Netlify ise `netlify.toml` içindeki `netlify-build` betiğini çalıştırır. Her ikisi de migration'ları uygular ve uygulamayı derler.
4. Demo verisi gerekiyorsa `npm run db:seed` komutunu canlı veritabanı adresleriyle çalıştırın ve demo şifrelerini, özellikle yönetici şifresini değiştirin.

Supabase kullanılıyorsa `DATABASE_URL` için 6543 portlu havuz adresi (`pgbouncer=true`), `DIRECT_URL` için 5432 portlu doğrudan adres girilir.

## Ek Belgeler

- [Proje makalesi](./PROJE_MAKALESI.md)
- [Proje kapsamı](./PROJECT_SCOPE.md)
- [Yol haritası](./YOL_HARITASI.md)
- [Eşleşme algoritması](./faz-11.md), [oturumlar](./faz-17.md) ve [puan sistemi](./faz-18.md) notları
- [Son kontrol ve güvenlik raporu](./SON_KONTROL_VE_GUVENLIK_RAPORU.md)
- [Değişiklik günlüğü](./CHANGELOG.md)

## GitHub Deposu

[https://github.com/nisadogan111/SkillSwap](https://github.com/nisadogan111/SkillSwap)
