# Faz 17 — Online Oturum Desteği

Amaç: Kullanıcıların ders/oturumları online veya yüz yüze planlayabilmesi.

## Kapsam

- Kabul edilmiş eşleşmeler için oturum modeli (`SkillSession`).
- `type` alanı: `online` / `in_person` (varsayılan: `in_person`).
- `meeting_link` alanı: `online` seçilirse zorunludur (harici link: Zoom / Google Meet / Jitsi).
- Oturum durumları: `planned`, `completed`, `cancelled`, `no_show`.
- Oturum planlama ekranında (`/sessions/new`) tür seçimi ve link girişi; liste (`/sessions`) ve detay ekranı.
- Tamamlama, iptal ve no-show kaydı zaman damgasıyla tutulur.
- Gömülü görüntülü görüşme (WebRTC) bu fazda yapılmaz; yalnızca harici link kullanılır.
- Feature flag: `ONLINE_SESSIONS`. Kapalıyken yeni online oturum açılamaz, yüz yüze oturumlar çalışır.
- DB migration yalnızca yeni tablo ve tipler ekler; mevcut veri korunur (`20261229100000_faz17_18_sessions_points`, `20261229110000_faz17_status_planned`).

Not: Değerler projedeki diğer enum'lar gibi büyük harfle saklanır (`ONLINE`, `IN_PERSON`, `PLANNED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`). API küçük harfli değerleri ve `meeting_link` alan adını da kabul eder.

## Kabul kriterleri

- [x] Kullanıcı oturum oluştururken online/yüz yüze seçebilir; tür verilmezse yüz yüze olur.
- [x] Online seçilince link olmadan kayıt yapılamaz (form, API ve veritabanı kısıtı).
- [x] Yalnızca `https` linkler kabul edilir ve link yeni sekmede açılır.
- [x] Oturum tamamlandı/iptal/no-show olarak işaretlenebilir.
- [x] Oturumu yalnızca iki katılımcısı görebilir ve güncelleyebilir.
- [x] `ONLINE_SESSIONS=false` iken online tür gizlenir ve API online isteği reddeder.
- [x] Mevcut 1–16 fazdaki akışlar çalışmaya devam eder.

İlkeler: Güvenlik (https link, katılımcı kontrolü), Performans (indeksler), UX (planlama formu), Tasarım (mevcut kart düzeni).
