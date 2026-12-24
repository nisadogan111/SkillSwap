# SkillSwap: Eşler Arası Beceri Takası İçin Açık Bir Öğrenme Platformu

**Proje raporu / makale — B aşaması**

**Canlı demo:** [https://skill-swap-seven-navy.vercel.app](https://skill-swap-seven-navy.vercel.app)  
**Kaynak kod:** [https://github.com/nisadogan111/SkillSwap](https://github.com/nisadogan111/SkillSwap)

---

## Özet

SkillSwap, insanların bildikleri becerileri öğretip öğrenmek istedikleri alanlarda birbirleriyle eşleştiği, eşler arası (peer-to-peer) bir beceri takas platformudur. Kullanıcı profil oluşturur, “Biliyorum” ve “Öğrenmek istiyorum” etiketleriyle becerilerini kaydeder, karşılıklı örtüşmeye göre önerilen kişilerle eşleşme ister, kabul edilen takasta mesajlaşır. Sistem Next.js 14 App Router, TypeScript, Prisma, PostgreSQL (Neon), NextAuth v5 ve Vercel üzerine kurulmuştur. Bu makale, B aşaması kapsamında problemin tanımını, çözüm mimarisini, hedef kitleyi ve beklenen kazanımları ayrıntılı olarak ortaya koyar.

---

## 1. Problem Tanımı

### 1.1 Beceri takası ihtiyacı

Öğrenme, çoğu zaman tek yönlü bir tüketim ilişkisine sıkışır. Bir kişi bir konuyu öğrenmek ister; karşısında ya ücretli bir kurs, ya da rastgele bulunmuş bir video vardır. Oysa aynı topluluk içinde, özellikle üniversite kampüslerinde, birinin zaten bildiği bir beceri başka birinin öğrenmek istediği şeydir. Python bilen bir öğrenci İngilizce konuşma pratiği ararken, İngilizcesi güçlü bir öğrenci de kodlamaya yeni başlamak isteyebilir. Bu iki ihtiyaç yan yana durduğu hâlde, onları güvenli ve düzenli biçimde buluşturan bir ortam çoğu zaman yoktur.

Beceri takası, paranın aracı olmadığı bir öğrenme modelidir. Taraflar birbirine zaman ve bilgi verir; karşılığında da kendi öğrenme hedefine yaklaşır. Bu modelin işe yaraması için üç koşulun birlikte sağlanması gerekir:

1. **Görünürlük.** Kimin neyi bildiği ve neyi öğrenmek istediği açıkça listelenmelidir.
2. **Karşılıklılık.** Eşleşme, yalnızca “ben senden öğrenmek istiyorum” isteğine dayanmamalı; her iki tarafın da verebileceği bir şey olmalıdır.
3. **Güvenli iletişim.** Eşleşme kabul edildikten sonra taraflar, dağınık sosyal medya mesajlarına dağılmadan, platform içinde konuşabilmelidir.

Bu üç koşul sağlanmadığında beceri paylaşımı ya hiç başlamaz ya da kişisel çevreyle sınırlı kalır. Kampüste duyuru panosuna asılan “gitar dersi veririm” notu, aynı anda hem dağınık hem de takip edilmesi güçtür. WhatsApp grupları hızlıdır ama arama, filtre ve eşleşme mantığı sunmaz. Ücretli eğitim platformları ise kaliteli içerik sunsa da, özellikle öğrenciler için maliyet engeli oluşturur ve öğrenmeyi çoğu zaman tek yönlü bırakır.

SkillSwap tam da bu boşluğu hedef alır: öğrenmek isteyen ile paylaşmak isteyeni aynı çatı altında, karşılıklı bir takas mantığıyla buluşturmak.

### 1.2 Mevcut çözümlerin eksikliği

Piyasada ve günlük hayatta öğrenmeye hizmet eden birçok araç vardır. Her biri sorunun bir parçasını çözer; hiçbiri beceri takasının bütününü karşılamaz.

**Ücretli kurs ve özel ders platformları.** Udemy, Coursera benzeri içerik siteleri ve özel ders uygulamaları, belirli bir konuda yapılandırılmış eğitim sunar. Ancak erişim ücrete bağlıdır, etkileşim çoğu zaman tek yönlüdür ve “ben de sana bir şey öğretebilirim” fikri sistemin merkezinde yer almaz. Öğrenci bütçesi kısıtlıysa bu kanallar pratikte kapalıdır.

**Genel sosyal ağlar ve mesajlaşma grupları.** Instagram, Discord veya sınıf WhatsApp grupları insanları bir araya getirir. Buna karşılık beceri araması yoktur, kategoriler dağınıktır, kimlik ve niyet net değildir. Bir mesajın ardından gelen sessizlik, takasın neden yürümediğini anlamayı zorlaştırır. Ayrıca kişisel telefon numarası veya sosyal hesap üzerinden kurulan iletişim, özellikle genç kullanıcılar için gereksiz bir mahremiyet riski taşır.

**Klasik ilan ve forum siteleri.** “Ders verilir / ders alınır” ilanları niyeti görünür kılar; fakat eşleştirme kullanıcının kendi çabasına kalır. İlan sahibi ile başvuranın karşılıklı bir şey sunup sunmadığı sistem tarafından kontrol edilmez. Sonuç, tek taraflı taleplerin yığılması ve düşük dönüş oranıdır.

**Yalnızca öğretici–öğrenci pazaryerleri.** Bazı platformlar öğreticiyi öne çıkarır, öğrenciyi müşteri konumuna koyar. Bu model, herkesin hem öğreten hem öğrenen olabileceği bir topluluk fikrinden uzaktır. SkillSwap’in çıkış noktası ise tam tersidir: her üye hem “Biliyorum” hem “Öğrenmek istiyorum” listesine sahip olabilir.

Mevcut çözümlerin ortak eksiği şöyle özetlenebilir: ya maliyet vardır, ya karşılıklılık yoktur, ya da güvenli ve izlenebilir bir eşleşme akışı kurulmamıştır. Üniversite öğrencisi, yeni bir dil konuşmak, bir yazılım diline başlamak veya bir enstrüman denemek istediğinde çoğu zaman ya para ödemek ya da tanıdık çevresine sormak zorunda kalır. SkillSwap bu ikilemi, ücretsiz, karşılıklı ve platform içinde yürüyen bir takas süreciyle aşmayı amaçlar.

### 1.3 Problemin kapsamı

Bu proje, beceri takasını uçtan uca işleyen bir web uygulaması olarak ele alır. Kullanıcı kaydolur ve giriş yapar; profilini düzenler; becerilerini kategori, seviye ve niyet (öğretme / öğrenme) ile ekler; katalogda arama ve filtre yapar; sistemin önerdiği karşılıklı eşleşmeleri görür; istek gönderir, kabul eder veya reddeder; kabul edilen eşleşmede mesajlaşır; bildirimlerle süreci takip eder. Amaç, dağınık ve güvensiz denemeleri, izlenebilir bir ürün akışına dönüştürmektir.

---

## 2. Çözüm Mimarisi

### 2.1 Genel bakış

SkillSwap, tek bir Next.js uygulaması içinde sunucu tarafı sayfalar, API rotaları ve kimlik doğrulama katmanını birleştiren modern bir web mimarisine sahiptir. İstemci, tarayıcıda çalışan arayüzü sunar; asıl iş kuralları, veri erişimi ve yetkilendirme sunucuda yürür. Veri, PostgreSQL üzerinde Prisma ORM ile tutulur. Canlı ortamda uygulama Vercel’de, veritabanı Neon’da çalışır.

```
[Tarayıcı]
    │
    ▼
[Vercel — Next.js 14 App Router]
    ├── Sayfalar (React Server Components)
    ├── API rotaları ve sunucu eylemleri
    ├── NextAuth v5 (JWT oturum, middleware)
    └── Prisma Client
            │
            ▼
[Neon PostgreSQL]
    ├── Kullanıcı, beceri, eşleşme
    ├── Konuşma ve mesaj
    └── Bildirim
```

Bu yapı, küçük ve orta ölçekli bir ürün için yeterli sadelik sunar: ayrı bir backend servisi, ayrı bir kimlik sunucusu veya ayrı bir mesaj kuyruğu zorunlu değildir. Aynı zamanda üretim ortamına taşınabilir; ortam değişkenleri, migration’lar ve sağlık kontrolü uç noktası canlıya alma sürecinin parçasıdır.

### 2.2 Teknoloji yığını

| Katman | Teknoloji | Rolü |
| --- | --- | --- |
| Uygulama çatısı | Next.js 14.2 (App Router) | Sayfa yönlendirme, sunucu bileşenleri, API, derleme |
| Dil | TypeScript 5.4 | Uçtan uca tip güvenliği |
| Arayüz | Tailwind CSS 3.4, shadcn/ui, Radix | Tutarlı bileşenler, erişilebilir temel |
| Kimlik | NextAuth.js v5 (Auth.js) | Kayıt sonrası oturum, JWT, korumalı rotalar |
| Doğrulama | Zod | Form ve API girdilerinin şema kontrolü |
| Şifreleme | bcryptjs | Parola özetleme |
| Veri erişimi | Prisma | Şema, migration, tip güvenli sorgular |
| Veritabanı | PostgreSQL 16 / Neon | İlişkisel veri, `pg_trgm` arama indeksleri |
| Barındırma | Vercel | CI/CD, SSL, önizleme ve üretim ortamı |
| Test | Vitest, Playwright | Birim, API ve uçtan uca kontroller |

Yığın seçimi rastgele değildir. Next.js App Router, sayfa verisini sunucuda çekmeyi varsayılan hâle getirir; bu da hem ilk yükleme süresini hem de istemciye giden JavaScript miktarını düşürür. TypeScript ve Prisma birlikte, veritabanı şemasından arayüze kadar aynı kavramların (beceri türü, eşleşme durumu, bildirim tipi) kaybolmadan taşınmasını sağlar. Neon, sunucusuz PostgreSQL sunduğu için Vercel’in kısa ömürlü çalışma ortamıyla uyumludur. NextAuth v5, App Router ve Edge middleware ile birlikte çalışacak şekilde yapılandırılmıştır.

### 2.3 Uygulama katmanları

**Sunum katmanı.** Ana sayfa, kayıt/giriş, panel, profil, beceri kataloğu, beceri detayı, eşleşmeler ve mesajlar App Router sayfaları olarak düzenlenmiştir. Yükleme iskeletleri (`loading.tsx`), hata sınırı ve 404 sayfası, kullanıcıyı boş veya kırık bir ekranla baş başa bırakmamak için eklenmiştir. Arayüz dili Türkçedir; `html` belgesi `lang="tr"` ile işaretlenmiştir.

**İş kuralı katmanı.** Eşleşme algoritması, mesajlaşma kuralları, bildirim üretimi, sayfalama ve girdi temizleme `src/lib` altında toplanmıştır. Örneğin karşılıklı eşleşme kuralı şudur: A’nın öğrenmek istediği beceriyi B biliyor olmalı **ve** B’nin öğrenmek istediği beceriyi A biliyor olmalıdır. Tek yönlü örtüşme öneri sayılmaz. Skor, iki yöndeki örtüşen beceri sayısının toplamıdır. Bu kural hem öneri listesinde hem de istek anında kaydedilen `MatchSkill` anlık görüntüsünde kullanılır; böylece kullanıcı “neden eşleştik?” sorusunun yanıtını kart üzerinde görebilir.

**Veri katmanı.** Şema; `User`, `Skill`, `UserSkill`, `Match`, `MatchSkill`, `Conversation`, `Message` ve `Notification` modellerinden oluşur. Kullanıcı parolası düz metin olarak saklanmaz; yalnızca `passwordHash` tutulur. Beceriler paylaşılan bir katalogdur; kullanıcı ile beceri arasındaki bağ `UserSkill` üzerinden kurulur ve aynı kullanıcı aynı beceriyi aynı niyetle iki kez ekleyemez. İki kullanıcı arasında tek bir konuşma vardır; konuşma çifti veritabanında sıralı kimlik kuralıyla tekilleştirilir. Mesaj göndermek için bağlı eşleşmenin kabul edilmiş olması gerekir.

**Kimlik ve erişim katmanı.** NextAuth, e-posta ve parola ile kimlik doğrular. Oturum JWT stratejisindedir. Middleware, `/dashboard`, `/profile`, `/skills`, `/matches` ve `/messages` gibi korumalı rotaları oturumsuz kullanıcıya kapatır; giriş yapmış kullanıcıyı kayıt/giriş sayfalarından panele yönlendirir. API rotaları ayrıca kendi yetki kontrollerini yapar: bir kullanıcı yalnızca kendi becerisini silebilir, yalnızca tarafı olduğu eşleşmeye yanıt verebilir, yalnızca üyesi olduğu konuşmanın mesajlarını okuyabilir.

### 2.4 Temel ürün akışı

1. Kullanıcı kayıt olur, giriş yapar ve profilini oluşturur.
2. “Biliyorum” ve “Öğrenmek istiyorum” becerilerini kategori ve seviye ile ekler.
3. Katalogda arama, kategori filtresi ve sayfalama ile diğer üyelerin becerilerini inceler.
4. Sistem, karşılıklı örtüşmeye göre eşleşme önerileri üretir.
5. Kullanıcı istek gönderir; karşı taraf kabul, red veya gönderen iptal edebilir.
6. Kabul edilen eşleşmede konuşma açılır; mesajlar, okundu bilgisi ve bildirimlerle süreç sürer.

Bu akış, ana sayfadaki “Nasıl çalışır?” bölümünde üç adımda özetlenir: becerini yaz, karşılığını seç, takas et.

### 2.5 Güvenlik ilkesi

Güvenlik, yol haritasındaki dört temel ilkeden ilkidir ve mimarinin her katmanına yayılmıştır.

**Kimlik ve parola.** Parolalar bcrypt ile (12 tur) özetlenir. Giriş sırasında kullanıcı bulunamasa bile sahte bir özet üzerinde karşılaştırma yapılır; böylece yanıt süresinden bir e-postanın kayıtlı olup olmadığı anlaşılmaz. Giriş denemeleri hem IP+e-posta hem de e-posta bazında hız sınırına tabidir.

**Girdi doğrulama.** Kayıt, profil, beceri, eşleşme ve mesaj girdileri Zod şemalarıyla sunucuda yeniden doğrulanır. Arama sorgusu NFKC normalizasyonundan geçer; kontrol karakterleri ve LIKE jokerleri (`%`, `_`, `\`) temizlenir. Mesaj içeriği uzunluk sınırına (2000 karakter) bağlıdır.

**Yetkilendirme.** Korumalı sayfalar middleware ile, API işlemleri ise kaynak sahipliği kontrolüyle korunur. Oturum güncellemesinde istemcinin gönderdiği ada ve avatara güvenilmez; bu alanlar veritabanından yeniden okunur. Açık yönlendirme (open redirect) riskine karşı giriş sonrası dönüş adresi güvenli yönlendirme yardımcısından geçirilir.

**Tarayıcı güvenliği.** Tüm yanıtlara Content-Security-Policy, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, Referrer-Policy, Permissions-Policy ve üretimde HSTS başlıkları eklenir. `X-Powered-By` kapatılır. Bu başlıklar Playwright güvenlik testleriyle doğrulanır.

**Sırlar ve ortam.** `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` ve `AUTH_URL` ortam değişkenlerinde tutulur; `.env` dosyası Git’e eklenmez. Canlıda havuzlanmış bağlantı uygulama sorguları için, doğrudan bağlantı ise migration için kullanılır.

**Bilinen sınır.** Hız sınırlayıcı şu an süreç belleğinde çalışır. Vercel gibi çok örnekli ortamlarda paylaşımlı bir depoya (örneğin Redis) taşınması, ilerideki güçlendirme adımıdır. Bu sınır, mevcut korumanın yok sayıldığı anlamına gelmez; tek örnek için kaba kuvvet denemelerini yavaşlatır ve canlı ölçekte iyileştirilmesi gereken noktayı açıkça belgeler.

### 2.6 Performans ve hız ilkesi

Performans, “sayfa açılsın yeter” düzeyinde bırakılmamıştır. Veri modeli ve sorgu biçimleri, listenin büyümesiyle birlikte yavaşlamayacak şekilde tasarlanmıştır.

**Sunucu tarafı veri çekme.** Ana sayfa ve katalog gibi ekranlar, veriyi React Server Components ile sunucuda okur. Kullanıcı, boş bir kabuk görüp ardından istemcinin ikinci bir tur atmasını beklemek zorunda kalmaz.

**İndeksler.** Beceri araması için PostgreSQL `pg_trgm` uzantısı ve GIN indeksleri kullanılır. Eşleşme geçmişi, bildirim listesi, gelen kutusu ve mesaj geçmişi, sıralama alanlarını da içeren bileşik indekslerle desteklenir.

**Keyset sayfalama.** Mesaj ve konuşma listelerinde klasik `OFFSET` yerine zaman damgası + kimlik tabanlı imleç (cursor) kullanılır. Bu yöntem, derin sayfalarda tabloyu baştan taramaz; araya yeni kayıt girse bile kayma ve tekrar üretmez.

**Önbellek ve havuz.** Eşleşme önerileri kısa süreli önbelleğe alınır; aday havuzu sınırlı tutulur çünkü puanlama bellekte yapılır. Prisma istemcisi, Vercel’in sıcak kalan sunucusuz örneklerinde yeniden oluşturulmaz. Canlı bölge `fra1` olarak seçilmiştir; Avrupa’daki kullanıcıya gidiş-dönüş süresi kısalır.

**Arayüz maliyeti.** Arama kutusu debounce ile çalışır; her tuş vuruşu sunucuya gitmez. Görseller `next/image` üzerinden sunulur. Yazı tipleri `display: swap` ile yüklenir. Topluluk istatistikleri gibi özetler, ana sayfada paralel sorgularla alınır.

### 2.7 Kullanıcı deneyimi (UX) ilkesi

UX ilkesi, kullanıcının “şimdi ne yapmalıyım?” sorusuna her ekranda yanıt verebilmesini hedefler.

**Boş durumlar.** Henüz becerisi olmayan, eşleşmesi bulunmayan veya gelen kutusu boş olan kullanıcıya yalnızca boş bir liste gösterilmez; bir sonraki adımı anlatan boş durum bileşenleri sunulur. Karşılıklı eşleşme için hem öğretilecek hem öğrenilecek beceri gerektiği, eksik olan etiket adıyla birlikte açıklanır.

**Geri bildirim.** Yükleme sırasında iskelet ekranlar, işlem sırasında toast bildirimleri, eşleşme durumları için rozetler kullanılır. Bildirim zili, eşleşme isteği, kabul, red, iptal ve yeni mesaj olaylarını tek yerde toplar. Yeni mesaj bildirimleri konuşma başına birleştirilir; aynı sohbetten gelen her satır ayrı bir gürültü üretmez.

**Anlaşılır eşleşme.** Öneri kartı, “onun sana öğretebilecekleri” ile “senin ona öğretebileceklerin” ayrımını gösterir. Uyum halkası, skoru görsel bir özete çevirir. Kullanıcı, algoritmanın kara kutusuna bakmak zorunda kalmaz.

**Hata ve yönlendirme.** 404, genel hata ve kök hata sayfaları vardır. Oturumsuz kullanıcı korumalı bir adrese giderse girişe yönlendirilir ve dönüş adresi korunur. Giriş yapmış kullanıcı kayıt veya giriş sayfasına gelirse panele alınır.

**Erişilebilirlik temelleri.** Form etiketleri, odak stilleri, `sr-only` başlıklar ve klavye ile kullanılabilir shadcn/Radix bileşenleri tercih edilmiştir. Tema, sistem tercihine veya kullanıcının seçimine göre açık/koyu olarak değişir; sayfa yüklenirken tema betiği, yanlış temanın bir an görünmesini (FOUC) azaltır.

### 2.8 Front-end tasarım ilkesi

Tasarım, işlevi süslemek için değil, takas fikrini ilk bakışta anlatmak için kurulmuştur. Arayüz, Y2K esintili holografik bir dil kullanır: cam paneller, krom kenarlar, atmosfer arka planı, kayan beceri şeridi ve mikro etkileşimler. Bu dil, ürünü “sıradan bir yönetim paneli” görünümünden çıkarır; aynı zamanda kart, rozet, düğme ve form gibi temel bileşenlerde shadcn/ui tutarlılığını korur.

Tipografi iki aileye ayrılır: gövde metni için Outfit, başlıklar için Syne. Her ikisi de Latin ve Latin-ext alt kümelerini yükler; Türkçe karakterler bozulmadan görünür. Renk sistemi CSS değişkenleriyle açık ve koyu temayı destekler. Yerleşim mobil önceliklidir; ana sayfa, katalog, eşleşme kartları ve sohbet ekranı dar ekranda da kullanılabilir kalacak şekilde kırılır.

Tasarım kararlarının ortak paydası şudur: kullanıcı, platformun ne işe yaradığını kaydırma yapmadan anlamalı; birincil eylem (hemen başla, beceri ekle, eşleşme iste, mesaj yaz) her zaman görünür olmalıdır.

### 2.9 Canlıya alma

Uygulama Vercel üzerinde yayınlanır. `vercel-build` betiği Prisma Client üretir, migration’ları uygular ve Next.js’i derler. Sağlık kontrolü `/api/health/db` adresinden veritabanı bağlantısını doğrular. SSL Vercel tarafından sağlanır. Bu düzen, B aşamasında yalnızca yerelde çalışan bir prototip değil, herkese açık bir demo sunmayı mümkün kılar.

---

## 3. Hedef Kitle

SkillSwap’in hedef kitlesi, öğrenmeyi bir topluluk pratiği olarak gören ve karşılıklı paylaşmaya açık kişilerdir. Üç ana grup öne çıkar.

### 3.1 Üniversite öğrencileri

Üniversite öğrencileri, projenin birincil kitlesidir. Ders yükü, staj arayışı ve bütçe kısıtı aynı anda yaşanır. Bir öğrenci dönem içinde hem “veri yapıları” konusunda destek arayabilir hem de kendi güçlü olduğu alanda (örneğin İngilizce sunum, Figma veya gitar) başkasına zaman ayırabilir. Kampüs, beceri takası için doğal bir zemindir: insanlar aynı şehirde, benzer yaş grubunda ve benzer akademik takvimdedir.

Bu kitle için platformun değeri üç noktada toplanır:

- **Maliyet.** Ücretli özel ders her zaman mümkün değildir. Takas, öğrenmeyi bütçeden bağımsız kılar.
- **Karşılıklılık.** Öğrenci yalnızca “yardım isteyen” konumunda kalmaz; bildiği bir beceriyi ortaya koyarak sürece eşit katılır.
- **Pratik.** Dil konuşma pratiği, kod incelemesi, portfolyo geri bildirimi gibi ihtiyaçlar, kayıtlı video izlemekten farklı bir etkileşim ister. Eşleşme ve mesajlaşma bu etkileşimi başlatır.

Lise öğrencileri ve yeni mezunlar da aynı ihtiyaç kümesine yakındır: sınav hazırlığı, ilk yazılım denemeleri, yabancı dil pratiği. Platform yaş doğrulaması üzerine kurulu bir sosyal ağ değildir; yine de ürün dili ve akış, genç öğrenenlerin kendi başına kullanabileceği sadelikte tutulmuştur.

### 3.2 Öğrenmek isteyenler

İkinci grup, belirli bir beceriyi edinmek isteyen herkestir. Bu kişi üniversite öğrencisi olmak zorunda değildir. Yeni bir işe hazırlanan biri SQL öğrenmek, hobi olarak fotoğrafa başlamak veya günlük konuşma İngilizcesini geliştirmek isteyebilir.

Öğrenmek isteyen kullanıcı için kritik olan, doğru kişiyi bulma süresidir. Katalogda kategori filtresi, arama ve beceri detay sayfası bu aramayı kısaltır. “Öğrenmek istiyorum” kaydı ise sistemi tek yönlü bir ilan panosu olmaktan çıkarır: kullanıcı yalnızca talep etmez, kendi verebileceği beceriyi de tanımlar. Böylece öğrenme isteği, bir eşleşme önerisine dönüşebilir.

Bu kitle için deneyimin sade olması şarttır. Kayıt, beceri ekleme ve eşleşme isteği birkaç adımdan oluşur. Teknik bilgi gerektirmez. Arayüz Türkçedir; kategori adları (Yazılım, Tasarım, Yabancı Dil, Müzik, Spor, Sanat, Akademik, Kişisel Gelişim, Diğer) günlük dile yakındır.

### 3.3 Beceri paylaşmak isteyenler

Üçüncü grup, bildiğini aktarmak isteyenlerdir. Bu kişiler her zaman “öğretmen” kimliği taşımaz. İleri seviye bir öğrenci, bir kulüp üyesi veya yıllardır bir enstrüman çalan biri, bilgisini paylaşmak isteyebilir ama ücretli ders vermek istemeyebilir. SkillSwap onlara, paylaşımı bir iş modeline dönüştürmeden görünür olma imkânı verir.

Paylaşmak isteyen kullanıcı için önemli olan, emeğinin karşılıksız bir talepler yığınına dönüşmemesidir. Karşılıklı eşleşme kuralı tam da bunu korur: sistem, yalnızca “bana öğret” diyenleri değil, karşı tarafa da bir şey sunabilenleri öne çıkarır. Kabul/red akışı, paylaşan kişiye kontrol bırakır. Mesajlaşma, kabul edilmemiş bir eşleşmede açılmaz; böylece istenmeyen iletişim azaltılır.

### 3.4 Ortak ihtiyaç ve kullanım bağlamı

Üç grubun kesişimi şudur: insanlar birbirinden öğrenebilir, fakat bunu başlatacak güvenilir bir yer yoktur. SkillSwap bu kesişime hitap eder. Kullanım bağlamı çoğu zaman kısa ve amaçlıdır: bir beceri eklemek, bir öneriyi incelemek, bir isteği yanıtlamak, bir ders saatini mesajla netleştirmek. Bu yüzden panel, bildirimler ve sohbet, ürünün merkezinde durur.

Hedef kitle aynı zamanda dolaylı bir kitleyi de içerir: açık kaynak meraklıları ve benzer bir ürün geliştirmek isteyen öğrenciler. Onlar için SkillSwap, yalnızca kullanılacak bir site değil, incelenebilecek bir örnek uygulamadır. Bu boyut, bir sonraki bölümde kazanımlar başlığı altında ele alınır.

---

## 4. Kazanımlar

### 4.1 Kullanıcılar açısından kazanımlar

**Erişilebilir öğrenme.** Kullanıcı, bir beceriyi öğrenmek için önce ödeme yapmak zorunda kalmaz. Bildiği bir alanı ortaya koyarak öğrenme sürecine katılır. Bu, özellikle bütçesi kısıtlı öğrenciler için somut bir fark yaratır.

**Karşılıklı ve adil bir model.** Takas, tek taraflı bir rica olmaktan çıkar. Her iki taraf da hem öğreten hem öğrenen olabilir. Bu denge, paylaşım isteğini artırır; çünkü kişi yalnızca veren veya yalnızca alan konumuna sıkışmaz.

**Zaman kazancı.** Arama, kategori, seviye ve eşleşme önerileri, doğru kişiyi rastgele gruplarda arama süresini kısaltır. “Neden eşleştik?” bilgisi, önerinin gerekçesini görünür kılar.

**Kontrollü iletişim.** Eşleşme kabul edilmeden sohbet başlamaz. Kullanıcı, tanımadığı birinden gelen sınırsız mesaj yerine, kendi onayladığı bir takas üzerinden konuşur. Bildirimler, isteğin ve yanıtın kaybolmasını önler.

**Profil ve görünürlük.** Kullanıcı, öğretebildiği ve öğrenmek istediği becerileri tek profilde toplar. Bu profil, kampüs veya arkadaş çevresinin ötesinde yeni öğrenme ortakları bulmayı mümkün kılar.

**Güvenli bir başlangıç.** Parola özetleme, korumalı rotalar, girdi doğrulama ve güvenlik başlıkları, kullanıcının hesabını ve oturumunu temel düzeyde korur. Platform, kişisel telefon numarası paylaşmadan ilk teması kurmayı sağlar.

**Kendi hızında ilerleme.** Seviye etiketleri (Başlangıç, Orta, İleri, Uzman) beklentiyi baştan netleştirir. Kullanıcı, kendine uygun bir öğrenme ortağı ararken “herkes herkese uyar” varsayımına mahkûm kalmaz.

### 4.2 Geliştirici açısından kazanımlar

**Uçtan uca ürün deneyimi.** SkillSwap, tek bir özellik demosu değildir. Kimlik doğrulama, ilişkisel veri modeli, yetkilendirme, arama, eşleştirme, mesajlaşma, bildirim, test ve canlıya alma aynı depoda bir araya gelir. Geliştirici, bir web ürününün iskeletinden üretime kadar olan yolu uygulamalı olarak görür.

**Modern yığın hâkimiyeti.** Next.js App Router, sunucu bileşenleri, middleware, Prisma migration’ları, Neon bağlantı havuzu ve Vercel dağıtımı, güncel full-stack pratiklerini zorunlu kılar. TypeScript, bu pratikleri tip hatalarını erken yakalayarak destekler.

**İlke odaklı mühendislik.** Dört temel ilke — güvenlik, performans, UX ve front-end tasarım — her fazda kontrol listesi olarak kullanılmıştır. Bu yaklaşım, “çalışıyor” ile “kullanılabilir ve bakımı yapılabilir” arasındaki farkı görünür kılar. Örneğin keyset sayfalama veya sahte parola karşılaştırması, ilk bakışta görünmeyen ama ürün kalitesini belirleyen kararlardır.

**Test ve güvenlik bilinci.** Vitest ile birim ve API testleri, Playwright ile kimlik, kamuya açık sayfalar ve OWASP odaklı güvenlik kontrolleri yazılmıştır. Geliştirici, değişikliğin yalnızca derlendiğini değil, kritik akışların bozulmadığını da doğrulamayı öğrenir.

**Canlı ortam disiplini.** Ortam değişkenleri, ayrı `DATABASE_URL` / `DIRECT_URL` kullanımı, sağlık kontrolü ve üretim derlemesi, yerel geliştirme ile yayın arasındaki farkı öğretir. Hata sayfaları ve SSL’li demo, ürünün “benim makinemde çalışıyor” sınırını aşmasını sağlar.

**Tasarım sistemi pratiği.** Tailwind ve shadcn/ui ile tutarlı bileşen üretmek, tema yönetimi, yükleme iskeletleri ve boş durumlar, arayüzün sonradan yamalanan bir katman olmadığını gösterir. Y2K görsel dil ise, teknik doğruluğun yanında ürün kimliği kurma pratiği kazandırır.

### 4.3 Açık kaynak açısından kazanımlar

**İncelenebilir bir örnek.** Depo; şema, eşleşme kuralı, kimlik yapılandırması, güvenlik başlıkları ve testler ile birlikte herkese açıktır. Benzer bir öğrenci projesi geliştiren biri, soyut bir mimari diyagram yerine çalışan kodu okuyabilir.

**Yeniden kullanılabilir parçalar.** Girdi doğrulama şemaları, güvenli yönlendirme, hız sınırlama iskeleti, sayfalama imleci ve beceri slug üretimi, başka uygulamalara taşınabilecek kadar ayrık yazılmıştır. Açık kaynak değeri, yalnızca ekran görüntüsünde değil, bu küçük ve net modüllerde de durur.

**Belgelenmiş süreç.** Faz dosyaları, yol haritası, README ve bu makale, projenin neden böyle kurulduğunu anlatır. Açık kaynak bir çalışma, yalnızca kodun paylaşılmasıyla değil, kararların izlenebilir olmasıyla da değer kazanır.

**Topluluk katkısına zemin.** Eşleşme algoritmasının geliştirilmesi, paylaşımlı hız sınırlama deposu, erişilebilirlik iyileştirmeleri veya yeni beceri kategorileri, dış katkıya açık alanlardır. Mevcut yapı, bu katkıların nereye ekleneceğini klasör düzeni ve testlerle gösterir.

**Eğitim materyali niteliği.** SkillSwap, “öğrenciler için öğrenci projesi” döngüsünü güçlendirir: platformun kendisi beceri paylaşımını konu alırken, kaynak kodu da yazılım becerisinin paylaşılmasına hizmet eder. Bu çift yön, projenin amacıyla uyumludur.

### 4.4 Sınırlar ve sonraki adımlar

Dürüst bir kazanım değerlendirmesi, henüz tamamlanmayanları da kaydeder. İlk kapsam belgesinde yer alan puanlama ve yorum sistemi bu sürümde yoktur; güven, şimdilik profil, eşleşme geçmişi ve kontrollü mesajlaşma üzerinden kurulur. Hız sınırlama bellektedir ve çok örnekli üretimde paylaşılmalıdır. Gerçek zamanlı mesajlaşma yerine mevcut sohbet, istek tabanlı güncelleme ile çalışır. Bu sınırlar, ürünün değersiz olduğu anlamına gelmez; B aşamasında teslim edilen çekirdeğin üzerine kurulacak net bir yol haritası sunar.

---

## Sonuç

SkillSwap, beceri öğrenmenin maliyet, dağınıklık ve tek yönlülük sorununa karşılıklı takas modeliyle yanıt verir. Üniversite öğrencileri, öğrenmek isteyenler ve bilgisini paylaşmak isteyenler aynı platformda buluşur. Çözüm; Next.js 14 App Router, TypeScript, Prisma, PostgreSQL/Neon, NextAuth v5 ve Vercel üzerine kurulmuş, güvenlik, performans, kullanıcı deneyimi ve arayüz kalitesi ilkeleriyle şekillendirilmiş bir web uygulamasıdır. Kullanıcı için erişilebilir öğrenme ve kontrollü iletişim; geliştirici ve açık kaynak topluluğu için ise uçtan uca, incelenebilir ve geliştirilebilir bir ürün örneği ortaya çıkar.

Canlı demo: [https://skill-swap-seven-navy.vercel.app](https://skill-swap-seven-navy.vercel.app)
