# Faz 18 — Puan / Ledger Sistemi

Amaç: Tamamlanan oturumlara göre kullanıcıya puan kazandırmak ve geçmişi tutmak.

## Kapsam

- Ayrı `points_ledger` tablosu: `id`, `user_id`, `amount`, `reason`, `ref_id`, `created_at`.
- Bakiye kullanıcı (`User`) tablosuna gömülmez; ledger kayıtlarının toplamından hesaplanır.
- Oturum tamamlanınca her iki katılımcıya sabit `+10` puan yazılır.
- İptal kuralı: planlanmış oturumun iptali puanı değiştirmez. Tamamlanmış oturum iptal edilirse yazılan puan `-10` ters kayıtla geri alınır.
- No-show kuralı: gelmeyen taraftan `5` puan kesilir (`-5`).
- Mükerrer puan engeli: durum geçişi tek seferliktir ve `(user_id, reason, ref_id)` veritabanında tekildir.
- Aynı iki kullanıcı 7 günde en fazla 2 oturumdan tamamlanma puanı alabilir.
- Puan geçmişi ve güncel bakiye ekranı (`/points`).
- Puan sıralaması / leaderboard: kullanıcılar toplam puana göre yüksekten düşüğe sıralanır.
  - Toplam, `points_ledger` üzerinde `SUM(amount)` ile hesaplanır; `User` tablosuna bakiye alanı eklenmez.
  - `/points` sayfasında "En güvenilir / en yüksek puanlı kullanıcılar" listesi (ilk 10; kullanıcı adı + toplam puan).
  - Yalnızca pozitif bakiyeli kullanıcılar listelenir; eşit puanlılar aynı sırayı paylaşır.
  - API: `GET /api/points/leaderboard?limit=10` (giriş gerekir, en fazla 50, hız sınırlı). Yalnızca sıra, kullanıcı kimliği, ad ve toplam puan döner; ledger kayıtları paylaşılmaz.
  - `/matches` sayfasındaki eşleşme kartlarında karşı kullanıcının toplam puanı gösterilir. Eşleşme algoritması ve liste sırası değişmez.
  - Sıralama salt okunurdur; mükerrer puan engeli ve aynı çift için 7 günde 2 oturum sınırı aynen geçerlidir.
- Feature flag: `POINTS_ENABLED`. Kapalıyken puan yazılmaz, `/points` ile sıralama kapanır ve eşleşme kartlarında puan gösterilmez; oturum akışı çalışır.
- DB migration (`20261229100000_faz17_18_sessions_points`) ve örnek ledger kayıtları içeren seed (`prisma/seed.mjs`).

## Kabul kriterleri

- [x] Oturum tamamlanınca ledger'a kayıt düşer.
- [x] Bakiye ledger'dan doğru hesaplanır; `User` tablosunda bakiye kolonu yoktur.
- [x] Puan geçmişi kullanıcıya görünür; kullanıcı yalnızca kendi kayıtlarını görür.
- [x] Aynı oturum için mükerrer puan yazılmaz.
- [x] Puan sıralaması ledger toplamına göre yüksekten düşüğe listelenir; eşleşme kartlarında kullanıcı puanı görünür.
- [x] İptal ve no-show kuralları ledger'a ayrı kayıt olarak işlenir.
- [x] Mevcut 1–16 fazdaki akışlar çalışmaya devam eder.

İlkeler: Güvenlik (kendi defteri), Performans (`user_id + created_at` indeksi), UX (bakiye ve geçmiş), Tasarım (özet kartı).
