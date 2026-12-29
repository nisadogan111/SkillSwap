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
- Feature flag: `POINTS_ENABLED`. Kapalıyken puan yazılmaz ve `/points` kapanır; oturum akışı çalışır.
- DB migration (`20261229100000_faz17_18_sessions_points`) ve örnek ledger kayıtları içeren seed (`prisma/seed.mjs`).

## Kabul kriterleri

- [x] Oturum tamamlanınca ledger'a kayıt düşer.
- [x] Bakiye ledger'dan doğru hesaplanır; `User` tablosunda bakiye kolonu yoktur.
- [x] Puan geçmişi kullanıcıya görünür; kullanıcı yalnızca kendi kayıtlarını görür.
- [x] Aynı oturum için mükerrer puan yazılmaz.
- [x] İptal ve no-show kuralları ledger'a ayrı kayıt olarak işlenir.
- [x] Mevcut 1–16 fazdaki akışlar çalışmaya devam eder.

İlkeler: Güvenlik (kendi defteri), Performans (`user_id + created_at` indeksi), UX (bakiye ve geçmiş), Tasarım (özet kartı).
