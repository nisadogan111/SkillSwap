# Changelog

## 2026-12-29

- 1-16 korundu, 17-18 eklendi.
- Faz 17: oturum modeli (`type`: online / in_person), online oturumda zorunlu harici toplantı linki (`meeting_link`), planned / completed / cancelled / no_show durumları, oturum planlama ekranı.
- Faz 18: `points_ledger` tablosu, bakiyenin defterden hesaplanması, oturum tamamlanınca +10 puan, iptalde puanın geri alınması, no-show için -5 kesinti, mükerrer puan engeli, puan geçmişi ekranı, aynı çift için tekrarlı puan sınırı.
- Özellik bayrakları: `ONLINE_SESSIONS`, `POINTS_ENABLED`.
- Migration ve seed güncellendi. Mevcut kullanıcı, eşleşme ve mesaj verisi değiştirilmedi.
