# SaparGo — Teknik Mimari, Ekran Akışları ve Veritabanı Şeması

Bu belge, **SaparGo** kodlamasına başlamadan önce mobil uygulama (Expo), web vitrin & admin paneli (Next.js), veritabanı (Supabase), offline harita, çok dilli altyapı (i18n/RTL) ve Telegram tedarikçi botunun net teknik planını tanımlar.

---

## 1. Marka & Tasarım Sistemi (İlk Kurulum Standardı)

* **Renk Paleti (Doğa + Güven + Modernlik):**
  * **Ana Renk (Primary):** `#0F4C5C` *(Issık-Göl Derin Turkuazı — güven ve premium seyahat hissi)*
  * **Vurgu Rengi (Accent):** `#E36414` *(Gün Batımı / Göçebe Turuncusu — ana CTA butonları: "Koltuk Ayırt", "İzin Başvur")*
  * **İkincil Doğa Rengi:** `#2D6A4F` *(Tanrı Dağları Çam Yeşili — onaylandı rozetleri, açık yollar, offline hazır göstergesi)*
  * **Arka Planlar:** Temiz Kırık Beyaz `#F8FAFC` (Light) ve Gece Modu `#0B132B` (Dark)
* **Çok Dilli Tipografi & RTL Kuralı:**
  * Latin + Kiril (`en`, `ru`, `tr`, `ky`) için `Plus Jakarta Sans` / `Inter`; Arapça (`ar`) için `Noto Sans Arabic`.
  * **Zorunlu Kod Kuralı:** Hem Expo hem Next.js'te `marginLeft/paddingRight` yerine daima mantıksal özellikler (`ms-*`, `me-*`, `ps-*`, `pe-*` / `start`, `end`) kullanılır. Böylece Arapça (RTL) açıldığında tüm arayüz hatasız ayna görüntüsüne döner.

---

## 2. Mobil Uygulama Ekran Haritası (Expo Router)

Alt menüde (Bottom Tab Bar) sade ve anlaşılır **5 ana sekme** bulunur:

```text
├── (tabs)/
│   ├── index       → Keşfet (Explore): Popüler destinasyonlar, yol/mevsim durumu, hızlı kısayollar
│   ├── rides       → 4x4 Paylaş (Shared 4x4): Yaklaşan seferler, koltuk seçimi, "Grup Başlat"
│   ├── map         → Harita (Offline Kit): MapLibre harita, offline paket indirici, fiyat & sesli rehber
│   ├── stays       → İzin & Yurt (Permits & Stays): Sınır İzni sihirbazı + (Faz 2) Yurtlar & Deneyimler
│   └── trips       → Gezilerim (My Trips): Aktif rezervasyonlar, OFFLINE İzin PDF'i, QR bilet, Dil/Ayarlar
```

### Temel Kullanıcı Akışları (Faz 1)

1. **Tek Tıkla Sınır İzni Akışı:**
   `Bölge Seç (Kel-Suu / Engilçek / vb.)` → `Tarih & Kişi Sayısı` → `Pasaport Fotoğrafı Çek/Yükle` → `Güvenli Ödeme` → `Durum Takibi` → `Onaylı PDF Offline İndir (Dağda internetsiz askere göstermek için!)`
2. **Ortak 4x4 Akışı (2 Mod):**
   * **Mevcut Gruba Katıl:** Tarih/rota filtrele → Araçta 2/4 koltuk dolu görünür → Kişi başı fiyat gör → Kapora/tam ödeme yap → Şoför onaylayınca Telegram/telefon ve buluşma noktası açılır.
   * **Yeni Grup Başlat:** İstediğin tarih/rotada sefer yoksa yeni grup aç → Kendi koltuğunu ayır → Uygulama bu seferi diğer turistlere *"2 boş koltuk kaldı!"* diye listeler; grup doldukça kişi başı maliyet düşer.
3. **Offline Seyahat Kiti Akışı:**
   * Kullanıcı Wi-Fi'dayken `"Son-Köl & Naryn Paketi (42 MB)"` indirir.
   * Dağda internet kesilince harita, GPX yürüyüş rotaları, su kaynakları, acil numaralar, adil taksi/at fiyatları ve Kırgızca/Rusça sesli cümle kartları %100 internetsiz çalışır.

---

## 3. Web Vitrin & Admin Paneli (Next.js App Router)

Aynı Next.js projesi iki kritik görevi üstlenir:

### A. SEO & Dönüşüm Vitrini (`/[locale]/...`)
Turistler Kırgızistan'ı planlarken önce Google'da arama yapar. Bu sayfalar ücretsiz (organik) trafik çeker ve doğrudan web'den satış veya mobil uygulamaya yönlendirme yapar:
* `/[locale]/` — Ana sayfa (SaparGo tanıtım + hızlı arama)
* `/[locale]/destinations/[slug]` — Örn: `/en/destinations/kel-suu` *(rehber + sınır izni + 4x4 seferleri tek sayfada)*
* `/[locale]/border-permit` — Doğrudan web'den Sınır İzni başvuru sayfası
* `/[locale]/shared-4x4` — Yaklaşan tüm paylaşımlı 4x4 ilanları

### B. Yönetim Paneli (`/admin/...`)
* `/admin` — Özet metrikler (günlük sipariş, net komisyon, bekleyen onaylar)
* `/admin/permits` — Sınır izni kuyruğu (pasaport inceleme, acenteye iletme, onaylı PDF yükleme)
* `/admin/rides` — 4x4 şoför doğrulama, aktif paylaşımlı seferler, koltuk yönetimi
* `/admin/destinations` — Çok dilli rota/yurt içerik yönetimi + GPX yükleme
* `/admin/payouts` — Ödeme kayıtları ve şoför/yurt MBank hakediş takibi

---

## 4. Veritabanı Şeması (Supabase PostgreSQL)

Faz 1 ve Faz 2'yi destekleyecek temiz, ilişkisel şema. Tüm kullanıcıya dönük metin alanları çok dilli `JSONB` formatındadır (`{"en": "...", "ru": "...", "tr": "...", "ky": "...", "ar": "..."}`).

```sql
-- 1. Kullanıcı Profilleri (Supabase Auth ile bağlı)
profiles (
  id uuid PK -> auth.users,
  role text CHECK (role IN ('tourist', 'driver', 'host', 'admin')),
  full_name text,
  phone text,
  telegram_chat_id text,            -- Şoför/yurt sahipleri için bot bağlantısı
  preferred_locale text DEFAULT 'en',
  preferred_currency text DEFAULT 'USD',
  created_at timestamptz
)

-- 2. Destinasyonlar & Offline Harita Paketleri
destinations (
  id uuid PK,
  slug text UNIQUE,                 -- örn: 'kel-suu', 'son-kul', 'ala-kol'
  name_i18n jsonb NOT NULL,
  summary_i18n jsonb NOT NULL,
  region text,                      -- 'Naryn', 'Issyk-Kul', 'Chuy', 'Osh'
  requires_border_permit boolean DEFAULT false,
  permit_zone_code text,            -- örn: 'NARYN_KELSUU'
  vehicle_requirement text,         -- '4x4_required', 'sedan_ok', 'hiking_only'
  road_status text,                 -- 'open', 'caution', 'closed_snow'
  best_months int[],                -- örn: {6,7,8,9}
  latitude double precision,
  longitude double precision,
  offline_bundle_url text,          -- MBTiles / GPX paketi
  offline_bundle_size_mb numeric,
  fair_prices_json jsonb,           -- Adil fiyat rehberi (taksi, at, yurt)
  cover_image_url text,
  is_published boolean DEFAULT false
)

-- 3. Sınır İzni (Border Permit) Başvuruları
border_permit_requests (
  id uuid PK,
  user_id uuid FK -> profiles,
  zone_code text NOT NULL,          -- 'NARYN_KELSUU', 'KARAKOL_ENGILCHEK' vb.
  entry_date date NOT NULL,
  exit_date date NOT NULL,
  travelers_count int NOT NULL,
  travelers_data jsonb NOT NULL,    -- Ad, uyruk, pasaport no (şifreli alanlar)
  passport_storage_paths text[],    -- Private Supabase bucket yolu (14 gün sonra otomatik silinir)
  status text CHECK (status IN ('draft', 'paid', 'submitted_to_agency', 'approved', 'rejected')),
  approved_pdf_path text,           -- Onaylanan resmi PDF (offline indirilebilir)
  total_amount_usd numeric(10,2),
  agency_cost_usd numeric(10,2),    -- Senin maliyetin (net kâr hesabı için)
  created_at timestamptz
)

-- 4. Doğrulanmış 4x4 Şoförler & Araçlar
drivers (
  id uuid PK,
  profile_id uuid FK -> profiles,
  vehicle_model text,               -- 'Mitsubishi Delica 4x4', 'Toyota Land Cruiser Prado'
  vehicle_plate text,
  seat_capacity int,                -- örn: 4 veya 6
  languages text[],                 -- {'ky', 'ru', 'en'}
  vehicle_photos text[],
  is_verified boolean DEFAULT false,
  rating_avg numeric(2,1) DEFAULT 5.0
)

-- 5. Paylaşımlı 4x4 Seferleri (Shared Rides)
shared_rides (
  id uuid PK,
  destination_id uuid FK -> destinations,
  driver_id uuid FK -> drivers,     -- NULL olabilir (turist grup açtıysa şoför sonra atanır)
  created_by uuid FK -> profiles,
  departure_city text,              -- 'Bishkek', 'Karakol', 'Naryn'
  departure_date date NOT NULL,
  return_date date,
  total_seats int NOT NULL,
  booked_seats int DEFAULT 0,
  total_vehicle_price_usd numeric(10,2),
  price_per_seat_usd numeric(10,2), -- Dinamik veya sabit koltuk fiyatı
  commission_rate numeric(4,2) DEFAULT 0.15,
  status text CHECK (status IN ('open', 'confirmed', 'full', 'in_progress', 'completed', 'cancelled')),
  notes_i18n jsonb
)

-- 6. 4x4 Koltuk Rezervasyonları
ride_bookings (
  id uuid PK,
  ride_id uuid FK -> shared_rides,
  user_id uuid FK -> profiles,
  seats_booked int NOT NULL,
  deposit_paid_usd numeric(10,2),   -- Uygulamada ödenen komisyon/kapora
  remaining_cash_usd numeric(10,2), -- Şoföre ödenecek bakiye (veya 0 ise tam ödeme)
  status text CHECK (status IN ('pending_payment', 'paid', 'driver_confirmed', 'cancelled', 'refunded')),
  contact_unlocked boolean DEFAULT false, -- Ödeme + onay sonrası true olur!
  created_at timestamptz
)

-- 7. (Faz 2) Yurt Kampları & Yerel Deneyimler
stays_and_experiences (
  id uuid PK,
  host_id uuid FK -> profiles,
  destination_id uuid FK -> destinations,
  category text CHECK (category IN ('yurt_camp', 'guesthouse', 'glamping', 'horse_trek', 'eagle_hunt', 'workshop')),
  title_i18n jsonb NOT NULL,
  description_i18n jsonb NOT NULL,
  amenities_json jsonb,             -- {hot_shower, western_toilet, electricity, meals_included}
  price_per_person_usd numeric(10,2),
  photos text[],
  is_verified boolean DEFAULT false
)

-- 8. Ödeme & Hakediş Kayıtları (Provider-Agnostic)
payments (
  id uuid PK,
  user_id uuid FK -> profiles,
  entity_type text,                 -- 'border_permit', 'ride_booking', 'stay_booking', 'pro_kit'
  entity_id uuid NOT NULL,
  provider text,                    -- 'freedompay', 'stripe', 'revenuecat'
  provider_payment_id text,
  amount_usd numeric(10,2),
  platform_fee_usd numeric(10,2),
  status text CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
  created_at timestamptz
)
```

### Güvenlik (Row Level Security - RLS)
* Kullanıcı sadece **kendi** pasaport dosyalarını, sınır izni başvurularını ve rezervasyonlarını görebilir.
* Şoförün telefon numarası, veritabanı seviyesinde (Edge Function / RLS) ancak `ride_bookings.contact_unlocked = true` olduğunda döndürülür.
* Pasaport görselleri `private` bucket'ta saklanır; yalnızca zaman sınırlı (`signed URL`, 5 dk) linklerle yetkili admin tarafından görüntülenir ve onaydan 14 gün sonra zamanlanmış görevle (cron) silinir.

---

## 5. Tedarikçi Telegram Bot Akışı (Saha Sırrımız)

Dağdaki yurt sahibi veya 4x4 şoförünün uygulama kurmasına gerek kalmadan saniyeler içinde onay vermesi için:

1. Turist uygulamadan *"15 Temmuz Bişkek → Son-Köl (2 koltuk)"* rezervasyonu yapar ve öder.
2. Backend (Supabase Edge Function), anlaşmalı şoföre **Telegram Bot** üzerinden Kırgızca/Rusça mesaj atar:
   > **SaparGo Жаңы буйрутма / Новый заказ #402**
   > Маршрут: Бишкек → Соң-Көл (15 Июль)
   > Туристтер: 2 киши | Сиздин акыңыз: 12 000 сом
   > `[✅ Кабыл алуу / Принять]`  `[❌ Баш тартуу / Отклонить]`
3. Şoför `✅` butonuna bastığı anda:
   * Sipariş `driver_confirmed` olur.
   * Turiste anında Push Bildirim gider ve buluşma/şoför bilgileri açılır.
   * Şoför reddederse veya 15 dk yanıt vermezse sistem otomatik olarak sıradaki doğrulanmış şoföre veya Admin'e bildirim gönderir.

---

## 6. Geliştirme Başlangıç Sırası (Sprint Planı)

Kodlamaya geçerken şu 4 net sprint ile ilerleyeceğiz:

* **Sprint 1 — İskelet & Çok Dilli Temel:** Monorepo (`pnpm` + `Turborepo`), Next.js + Expo kurulumu, ortak `i18n` (`en/ru/tr/ky/ar` + RTL), Supabase bağlantısı ve veritabanı migration dosyaları.
* **Sprint 2 — Keşfet & Offline Harita Kiti:** İlk 12 Kırgızistan destinasyonu verisi, MapLibre harita ekranı, offline paket indirme, adil fiyat rehberi ve sesli iletişim kartları.
* **Sprint 3 — Gelir Motoru 1 (Sınır İzni & Ortak 4x4):** Sınır İzni başvuru sihirbazı, Ortak 4x4 listeleme / "Grup Başlat" akışı, Ödeme Adapter entegrasyonu (test/sandbox modu) ve Telegram Bot webhook'u.
* **Sprint 4 — Admin Paneli & SEO Web Yayını:** Admin sipariş/izin/şoför yönetim ekranları, SEO destinasyon sayfaları, son testler ve App Store / Play Store beta (TestFlight / Internal Testing) çıkışı.
