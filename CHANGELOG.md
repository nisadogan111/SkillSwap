# Changelog

## 2026-12-29

### Faz 18: Puan sıralaması / leaderboard

- `points_ledger` üzerinde `SUM(amount)` ile hesaplanan, yüksekten düşüğe kullanıcı sıralaması eklendi. `User` tablosu değişmedi.
- `/points` sayfasına "En güvenilir / en yüksek puanlı kullanıcılar" listesi eklendi.
- `GET /api/points/leaderboard` uç noktası eklendi.
- `/matches` sayfasındaki kartlarda karşı kullanıcının toplam puanı gösteriliyor.
- Mevcut anti-abuse kuralları korundu. Birim ve e2e testleri eklendi.

### Faz 17-18

- 1-16 korundu, 17-18 eklendi.
- Faz 17: oturum modeli (`type`: online / in_person), online oturumda zorunlu harici toplantı linki (`meeting_link`), planned / completed / cancelled / no_show durumları, oturum planlama ekranı.
- Faz 18: `points_ledger` tablosu, bakiyenin defterden hesaplanması, oturum tamamlanınca +10 puan, iptalde puanın geri alınması, no-show için -5 kesinti, mükerrer puan engeli, puan geçmişi ekranı, aynı çift için tekrarlı puan sınırı.
- Özellik bayrakları: `ONLINE_SESSIONS`, `POINTS_ENABLED`.
- Migration ve seed güncellendi. Mevcut kullanıcı, eşleşme ve mesaj verisi değiştirilmedi.

### Düzeltmeler ve temizlik

- `.gitignore` tamamlandı: `dist`, loglar, geçici dosyalar, arşivler, veritabanı dökümleri ve `__pycache__`.
- Proje kurulumundan kalan ve kullanılmayan `src/app/fonts/GeistVF.woff` yazı tipi kaldırıldı.
- `YOL_HARITASI.md` içindeki Prisma, Zod, Vitest ve Playwright sürümleri `package.json` ile eşitlendi.
- `faz-1.md` maddeleri yol haritasıyla uyumlu olarak tamamlandı işaretlendi; `faz-2.md` içindeki dosya yolu düzeltildi.
- `README.md`: yerel kurulum adımları (`.env`, migration, seed), test komutları, klasör yapısı ve doküman bağlantıları tamamlandı.
- Oturum tarihi için geçerli aralık kontrolü eklendi; eşzamanlı güncellemedeki yanıltıcı hata mesajı düzeltildi.
- Seed, oturumu oluşturulmayan kayıt için puan yazmıyor.
- `ONLINE_SESSIONS` kapalıyken oturum ekranlarındaki açıklamalar online seçenekten söz etmiyor.
