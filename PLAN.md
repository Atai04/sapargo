# SaparGo — Kırgızistan Turizm Süper Uygulaması Proje Planı

> **Marka Adı:** **SaparGo** *(Kırgızca "Sapar" = Yolculuk / Türkçe "Sefer" / Arapça "Safar" + Global "Go")*  
> **Durum:** Faz 1, Faz 2 & Faz 3 Yazılım Modülleri %100 Tamamlandı (`https://sapargo-kg.vercel.app` + Expo iOS Mobil Uygulama)  
> **Konum Avantajı:** Kurucu ekip Kırgızistan'da yerelde (saha, şoför, yurt ve acente anlaşmaları doğrudan yapılabilecek)

---

## 1. Vizyon ve İş Modeli

Kırgızistan'a gelen turistlerin yaşadığı **en büyük 3 gerçek problemi** tek bir çok dilli uygulamada çözen, yüksek dönüşümlü bir seyahat platformu:

1. **Çekim (Kullanıcı Kazanımı):** Çevrimdışı (Offline) haritalar, trekking rotaları, adil fiyat rehberi ve yerel sesli çeviri kartları.
2. **İlk Gelir & Güven:** Tek tıkla online **Sınır İzni (Border Permit)** başvurusu.
3. **Ana Gelir Motoru:** **Ortak 4x4 Araç Paylaşımı / Şoför Pazaryeri** + **Yurt Kampları & Otantik Yerel Deneyimler** rezervasyonu.

### Satış Hunisi (Üç Modül Nasıl Birbirini Besler?)

```
[1. Offline Harita & Rehber] → Turist ülkeye gelmeden indirir (SEO + Sosyal Medya)
            ↓
[2. Tek Tıkla Sınır İzni]   → Haritada Kel-Suu / Engilçek'e bakınca 2 dk'da başvurur
            ↓
[3. Ortak 4x4 & Yurt Kampı] → Aynı rotaya giden araçta koltuk + göl kenarı yurt ayırtır
```

### Gelir Kaynakları
* **Ortak 4x4 & Özel Araç Rezervasyonu:** %15 – %20 komisyon *(kapora olarak önden tahsil)*
* **Yurt Kampı & Deneyim (At Turu, Kartal Avı vb.):** %12 – %18 komisyon
* **Sınır İzni (Border Permit) Aracılığı:** Kişi başı \$15 – \$25 net servis ücreti
* **Offline Pro Seyahat Kiti:** Tek seferlik \$9.99 (veya sezonluk paket)
* **Ek Gelir (Affiliate):** eSIM satışı, seyahat sigortası, ekipman kiralama

---

## 2. Çok Dilli Mimari (i18n & RTL Stratejisi)

Uygulama en başından itibaren **çok dilli (multilingual)** ve **RTL (sağdan sola)** uyumlu olarak tasarlanacaktır. Sonradan dil ve RTL eklemek yüksek maliyetli olduğundan ilk günden altyapıya gömülecektir.

| Öncelik | Dil | Kod | Hedef Kitle / Kullanım Amacı |
| :--- | :--- | :--- | :--- |
| **Faz 1 (Lansman)** | İngilizce | `en` | Avrupa, ABD, Kore, Hindistan ve tüm global turistler (varsayılan dil) |
| **Faz 1 (Lansman)** | Rusça | `ru` | BDT turistleri + Kırgızistan içi tedarikçi iletişimi |
| **Faz 1 (Lansman)** | Türkçe | `tr` | Türkiye turist pazarı + kolay içerik/operasyon yönetimi |
| **Faz 1 (Lansman)** | Kırgızca | `ky` | Yerel şoför/yurt sahipleri ve yerel güvenilirlik |
| **Faz 2 (Büyüme)** | Arapça *(RTL)* | `ar` | Yüksek bütçeli Körfez (BAE, Suudi, Katar, Kuveyt) aile turistleri |
| **Faz 2 (Büyüme)** | Korece | `ko` | Kırgızistan'da hızla büyüyen Doğu Asya trekking turistleri |

### Teknik Çeviri Kuralı
* **Statik arayüz metinleri:** JSON/ARB dil dosyaları (`en.json`, `ru.json`, `tr.json`, `ky.json`, `ar.json`).
* **Dinamik veriler (rotalar, yurtlar, turlar):** Veritabanında JSONB çok dilli alanlar (`{"en": "...", "ru": "...", "tr": "...", "ky": "...", "ar": "..."}`).
* **Otomatik + İnsan Kontrollü Çeviri:** Admin panelinden tek dilde girilen bir yurt veya rota, AI ile diğer dillere taslak çevrilir ve hızlıca onaylanır.

---

## 3. Kullanıcı Rolleri

1. **Turist (Mobil Uygulama + SEO Web Sitesi)**
   * Ücretsiz/Pro offline harita ve rota indirme
   * Sınır izni başvurusu ve PDF indirme
   * Ortak 4x4 grubuna katılma veya yeni grup açma ("2 kişiyiz, 2 kişi arıyoruz")
   * Yurt kampı, at turu, rehber ve kombo paket rezervasyonu
   * Uluslararası kart / Apple Pay / Google Pay ile güvenli ödeme

2. **Yerel Tedarikçi (4x4 Şoför, Yurt Sahibi, Rehber, İzin Acentesi)**
   * **Kritik Kural:** Dağdaki yurt sahipleri ve şoförler karmaşık web panelleri kullanmaz.
   * Bu nedenle Faz 1 ve Faz 2'de tedarikçi arayüzü **Telegram / WhatsApp Botu** (Kırgızca & Rusça) olarak çalışır:
     > *"Yeni Rezervasyon: 15 Temmuz, Kel-Suu, 2 Kişi, Ödeme: 8.000 Som — [Onayla] [Reddet]"*
   * Faz 3'te isteğe bağlı basit tedarikçi mobil ekranı eklenir.

3. **Yönetici / Admin (Web Paneli)**
   * Sınır izni başvurularını görme, acenteye aktarma, çıkan PDF'i tek tıkla turistin hesabına yükleme
   * 4x4 seferlerini, boş koltukları ve şoför eşleşmelerini yönetme
   * Yurt/deneyim ekleme, doğrulama rozeti verme ve çok dilli içerik yönetimi
   * Ödeme, komisyon ve yerel hakediş (MBank/ELQR) takibi

---

## 4. Aşamalı Geliştirme Yol Haritası (Sezon Odaklı)

Kırgızistan'da ana turizm sezonu **Mayıs – Eylül** arasındadır. Bu takvim, yüksek sezona eksiksiz ve test edilmiş bir ürünle girmek için kurgulanmıştır.

### Faz 0: Hazırlık, Kararlar ve Saha Temeli *(2 Hafta)*
* [x] Uygulama adı, logo, renk paleti ve ilk canlı yayın (`sapargo-kg.vercel.app` — özel domain `sapargo.kg` sırada)
* [x] Teknik yığının (Tech Stack) ve ödeme altyapısının kesinleştirilmesi
* [ ] Hukuki/finansal yapı (Kırgızistan'da IP/OSOO, ödeme sağlayıcı başvurusu)
* [ ] **Saha Anlaşmaları (İlk Çekirdek Ağ):**
  * Bişkek'te 1–2 güvenilir **Sınır İzni** acentesi (fiyat + teslim süresi anlaşması)
  * Bişkek ve Karakol'da **10–15 doğrulanmış 4x4 şoförü** (Delica / Prado / Sequoia / UAZ)
  * Pilot bölgelerde **10–15 kaliteli yurt kampı** ile ön görüşme
* [x] Proje reposu, veritabanı şeması ve çok dilli + RTL temel iskeletin kurulması

### Faz 1: Çekirdek MVP — İlk Kullanıcı ve İlk Gelir *(5–6 Hafta)*
*Amaç: En az operasyon yüküyle hızla yayına çıkıp gerçek turistlerden ilk ödemeleri almak.*

* **Modül A — Offline Seyahat Kiti & Harita:**
  * İlk **12 popüler rota** (Kel-Suu, Son-Köl, Ala-Köl, Altyn-Arashan, Taş Rabat, Skazka Kanyonu, Ala-Arça, Arslanbob, Jeti-Ögüz, Çunkurçak, Issık-Göl, Köl-Tör)
  * Offline indirilebilir vektör harita & GPX yürüyüş rotaları (kamp yerleri, su kaynakları, 4x4 yol uyarıları)
  * "Adil Fiyat Rehberi" (Bişkek havalimanı taksi, marshrutka, at kiralama ortalama som fiyatları)
  * Offline sesli/yazılı Kırgızca & Rusça temel iletişim kartları
* **Modül B — Çift Seçenekli Şeffaf Sınır İzni (Border Permit):**
  * **Seçenek 1 — Resmi Portaldan Kendin Başvur (Ücretsiz Rehber):** Kırgızistan'ın resmi devlet/e-hizmet sınır izni portalının doğrudan linki + adım adım nasıl alınacağına dair açık rehber *(turistte maksimum güven oluşturur)*
  * **Seçenek 2 — SaparGo Concierge / Plus ile Biz Halledelim:** Zamanı olmayan veya süreçle uğraşmak istemeyenler (ve **Plus** üyeler) için 2 dakikada pasaport yükleme (şifreli saklama), online ödeme ve durum takibi (`Başvuruldu` → `İşlemde` → `Onaylandı / PDF İndir`)
* **Modül C — Ortak 4x4 & Araç Paylaşımı (Ride-Share):**
  * Popüler güzergâhlarda hazır seferler ve kalan koltuk sayısı
  * **"Grup Başlat" özelliği:** Turist tarih ve rota seçer, kendi koltuğu için kapora öder; diğer turistler aynı araca katılınca kişi başı fiyat düşer
  * Doğrulanmış şoför profili (araç modeli, fotoğrafı, konuştuğu diller)
  * Şoföre Telegram/WhatsApp üzerinden otomatik Rusça/Kırgızca rezervasyon bildirimi
* **Modül D — SEO Odaklı Web Sitesi + Admin Paneli:**
  * Turistlerin Google'da *"Kyrgyzstan border permit"*, *"shared 4x4 Son-Kul"*, *"Kel-Suu tour"* aramalarında doğrudan seni bulması için hızlı web sayfaları + mobil uygulamaya yönlendirme

### Faz 2: Yurt Kampları, Deneyimler, Canlı Destek ve Güven Sistemi *(4–6 Hafta)*
*Amaç: Turist başına harcamayı (sepet tutarını) 2–3 katına çıkarmak ve turistlerin her konuda yanında olan tam güven platformuna dönüşmek.*

* **Modül E — Yurt Kampları & Köy Evleri (CBT) + Canlı Harita / 2GIS:** *(Canlıda ✅)*
  * İlk aşamada en yüksek talep gören 3 bölge: **Son-Köl, Kel-Suu, Issık-Göl Güney (Bokonbayevo / Karakol)**
  * Doğrulanmış yurt kampları (gerçek fotoğraflar, yemek dahil/hariç, tuvalet/sıcak su/soba/elektrik bilgileri dürüstçe listeli)
  * Canlı yakınlaştırılabilir **Uydu / Dağ Topo / Sokak Haritası** + her yurt ve rotada tek tık **`2GIS'te Aç`** (`2gis.kg`) yol tarifi
  * Telegram Botu (`@sapargokg_bot`) ile anlık müsaitlik onayı
* **Modül F — Yerel Deneyimler:** *(Canlıda ✅)*
  * At turları (1 günlük / çok günlük + yerel rehber)
  * Kartal avı gösterisi (Bokonbayevo), geleneksel keçe (Şırdak) atölyesi, yerel ailede akşam yemeği
* **Modül G — Kombo Paketler (En Yüksek Kâr):** *(Canlıda ✅)*
  * Örn: *"3 Günlük Kel-Suu Paketi = Sınır İzni + Paylaşımlı 4x4 + 2 Gece Yurt + Yemekler"*
* **Modül H — 24/7 AI Canlı Destek, Yorum/Puanlama & Genişleme:** *(Canlıda ✅)*
  * **Sınır İzni Çift Seçenek & Plus Rehberi:** Resmi başvuru linki + adım adım kendi kendine alma rehberi + SaparGo Plus / Concierge hızlı başvuru seçeneği
  * **24/7 Canlı Destek & SaparGo AI Seyahat Asistanı (Chatbot):**
    * Her sayfada 7/24 erişilebilir çok dilli AI sohbet asistanı (yol durumu, sınır izni, adil fiyat, 4x4, yurt seçimi, acil durum 112)
    * **İnsana Aktarım (Escalation):** Turist doğrudan ekibimizle görüşmek istediğinde tek tıkla **WhatsApp** numarasına veya **Telegram** hattına (`@sapargokg_bot`) bağlanma
  * **Kullanıcı Yorumları ve Puanlama Sistemi (Reviews & Ratings):**
    * Giriş yapan kullanıcıların hem **SaparGo uygulamasını**, hem **gittikleri yerleri (Kel-Suu, Son-Köl vb.)**, hem de **yurt kampları ve 4x4 şoförlerini** 1–5 yıldızla puanlayıp yorum yazabilmesi (Supabase `reviews` tablosu + RLS + Admin moderasyon)
  * **Korece (`ko`)** dil desteği *(Arapça RTL tamamlandı ✅)*
  * Uygulama içi **eSIM** satışı (affiliate/API)

### Faz 3: Ölçeklenme, Kış Sezonu ve Orta Asya Genişlemesi *(Sezon Sonrası)*
* **Kış Turizmi Modülü (Aralık – Mart):** Karakol Kayak Merkezi transferleri, kaplıcalar, Bişkek–Çunkurçak–Ala-Arça kış turları *(geliri 12 aya yaymak için)*
* **Yapay Zeka Rota Planlayıcı:** *"7 günüm var, bütçem \$600, doğa ve yurt istiyorum"* → otomatik gün gün rota + tek tıkla sepet
* **Tedarikçi Mobil Ekranı:** Şoför ve yurt sahiplerinin kendi takvimlerini ve kazançlarını görmesi
* **Bölgesel Genişleme:** Kazakistan (Almatı, Kolsay, Çarın) ve Tacikistan (Pamir Otoyolu paylaşımlı 4x4 — devasa talep var!)

---

## 5. Kesinleşen Teknoloji Mimarisi (Monorepo)

Hem **iOS/Android mobil uygulama** hem de **SEO Web Vitrin + Admin Paneli** tek bir TypeScript monorepo (`pnpm` + `Turborepo`) içinde geliştirilecektir. Böylece veri tipleri, iş kuralları ve çok dilli çeviriler (`i18n`) mobil ve web arasında %100 ortak kullanılır.

```text
sapargo/
├── apps/
│   ├── mobile/          # Expo (React Native) — iOS & Android
│   └── web/             # Next.js (App Router) — SEO Vitrin + Admin Paneli
└── packages/
    ├── shared/          # Ortak TypeScript tipleri, Zod doğrulama, fiyat/komisyon mantığı
    ├── i18n/            # Ortak çok dilli sözlükler (en, ru, tr, ky, ar, ko) + RTL yardımcıları
    └── db/              # Supabase şema, migration ve ödeme adaptör katmanı
```

| Katman | Kesinleşen Teknoloji | Neden Bu Seçim? |
| :--- | :--- | :--- |
| **Mobil Uygulama** | **Expo (React Native + TypeScript)** | Tek kod tabanıyla iOS + Android, güçlü offline depolama (SQLite/MMKV), yerleşik RTL/i18n |
| **Web (SEO + Admin)** | **Next.js (App Router) + Tailwind CSS** | Google aramalarından organik turist çekmek + aynı projede hızlı Admin Paneli |
| **Backend & Veritabanı** | **Supabase (PostgreSQL + Auth + Storage)** | Satır bazlı güvenlik (RLS), pasaportlar için private şifreli depolama, Edge Functions |
| **Harita & Offline** | **MapLibre GL + OpenStreetMap / MBTiles** | Mapbox gibi yüksek fatura çıkarmaz; dağlarda internet olmadan tam çalışır |
| **Tedarikçi Bildirimi** | **Telegram Bot API** (+ WhatsApp Business) | Kırgızistan'da her şoför ve yurt sahibinin telefonunda var; maliyeti sıfıra yakın |
| **Ödeme Altyapısı** | **Adapter Mimarisi + Çift Kanal (Aşağıda detaylandırıldı)** | Güvenlik, App Store uyumluluğu ve düşük komisyon |

### Ödeme Güvenliği ve App Store / Play Store Uyumluluğu *(Kritik Mimari)*
Kod tarafında sağlayıcıdan bağımsız bir **Payment Adapter** kurulacaktır. İki farklı ödeme türü yasal/platform kurallarına göre ayrılır:
1. **Fiziksel Seyahat Hizmetleri (Sınır İzni, Ortak 4x4, Yurt, Tur):**
   * Apple ve Google, fiziksel hizmetlerde %30 mağaza komisyonu **almaz**. Doğrudan PCI-DSS lisanslı kart/Apple Pay/Google Pay altyapısı kullanılır.
   * **Seçenek A (Kırgızistan Yerel Şirket / IP-OSOO):** **FreedomPay (eski PayBox)** veya **DemirBank / MBank** uluslararası sanal POS — Kırgızistan'da lisanslı, yabancı Visa/Mastercard destekli, doğrudan yerel hesaba aktarım.
   * **Seçenek B (Yurt Dışı Şirket varsa):** **Stripe** — Global güven standardı, yerleşik dolandırıcılık (Radar) koruması ve anında Apple Pay/Google Pay.
   * *Güvenlik Kuralı:* Kart bilgileri **asla** kendi sunucularımızda tutulmaz; ödeme tamamen sağlayıcının 3D Secure / tokenize ekranında tamamlanır.
2. **Dijital İçerik (Offline Pro Harita & Rehber Paketi):**
   * Apple/Google kuralları gereği uygulama içi dijital ürünlerde **RevenueCat (In-App Purchase)** kullanılır; böylece App Store incelemesinde ret riski sıfırlanır.

---

## 6. Kritik İş Kuralları ve Risk Önlemleri

Ortadan yanlış gitmemek için en baştan uygulanması gereken 5 altın kural:

1. **Aracıyı Devreden Çıkarma (Disintermediation) Önlemi:**
   * Şoför ve yurt sahibi telefon numarası, ancak turist **komisyon/kapora ödemesini uygulamada yaptıktan sonra** açılır. Kalan tutar ister uygulamadan ister nakit ödensin, senin komisyonun garanti altındadır.
2. **Pasaport Verisi Güvenliği (KVKK / GDPR):**
   * Sınır izni için yüklenen pasaport fotoğrafları herkese açık olmayan (private) ve şifreli alanda saklanır; izin onaylandıktan 14 gün sonra otomatik silinir.
3. **Hava Durumu & Yol Kapanması Esnekliği:**
   * Son-Köl ve Kel-Suu yüksek rakımlı olduğu için ani kar/yağmurda yol kapanabilir. Uygulamada net bir "hava durumu erteleme/alternatif rota/iade" politikası baştan yazılır.
4. **Saha Kalite Kontrolü:**
   * Her şoförün araç ruhsatı, ehliyeti ve gerçek araç fotoğrafı doğrulanmadan yayına alınmaz. Her yurt kampı için tuvalet/sıcak su/ısıtma bilgisi dürüstçe yazılır (kötü sürpriz = 1 yıldız yorum).
5. **Kapsam Kayması (Scope Creep) Yasağı:**
   * Faz 1 tamamlanıp gerçek turistlerden ilk siparişler alınmadan Faz 2 özelliklerine geçilmez.

---

## 7. Karar Durumu & Sıradaki Adımlar

* [x] **Platform Önceliği:** Mobil (iOS/Android) + Web Vitrin & Admin birlikte
* [x] **Teknoloji Yığını:** Expo (React Native) + Next.js + Supabase (Monorepo)
* [x] **Ödeme Stratejisi:** Sağlayıcıdan bağımsız güvenli Adapter (Fiziksel hizmetler: FreedomPay / Stripe 3DS; Dijital Pro Kit: RevenueCat IAP)
* [x] **Uygulama Adı:** **SaparGo**
* [x] **Mimari & Ekran Akışları:** [ARCHITECTURE.md](./ARCHITECTURE.md) içinde oluşturuldu
* [x] **Faz 1 MVP Kodlama & Canlı Aktivasyon:** Tamamlandı — `https://sapargo-kg.vercel.app`, 5 dil + RTL, 12 rota (24 gerçek fotoğraf), ElevenLabs `eleven_v3` 20 stüdyo MP3 sesli kart, rol kilitli Admin + gerçek Gmail kullanıcı sayacı, canlı Telegram Bot (`@sapargokg_bot`)
* [x] **Faz 2 Modül E, F, G + Canlı Harita & 2GIS:** Tamamlandı — Yurt Kampları (CBT), Yerel Deneyimler, Kombo Paketler, ücretsiz Uydu/Topo/Sokak canlı harita ve her noktada tek tık `2GIS'te Aç`
* [x] **Faz 2 Modül H (%100 Tamamlandı):** Sınır İzni çift seçenek (resmi link + Plus rehberi + SaparGo Concierge), 24/7 AI Seyahat Asistanı + WhatsApp (`+996 709 391 777`) canlı destek, Uygulama & Rota Yorum/Puanlama Sistemi, **6. dil Korece (`ko`)** ve **eSIM / Kırgızistan SIM Rehberi**
* [x] **Faz 3 — Yapay Zeka Rota Planlayıcı & Kış Turizmi Modülü (Canlıda ✅):** Gün gün AI Kırgızistan rota + bütçe planlayıcı (`/[locale]/planner`) ve Aralık–Mart Kış Kayak & Kaplıca modülü — Karakol Kayak Merkezi, Çunkurçak, Ak-Suu kaplıcaları & Ala-Arça kış turları (`/[locale]/winter`)
* [x] **Faz 3 — Expo Mobil Uygulama, Tedarikçi Ekranı & Orta Asya Genişlemesi (Tamamlandı ✅):** Expo iOS/Android mobil uygulaması (`apps/mobile` — karanlık alp teması, 6 dil + RTL, Yurtlar, Kış, Pamir/Kazakistan, 2GIS, eSIM, AI Planlayıcı, iPhone Simulator doğrulandı), mobil öncelikli **Tedarikçi Portalı** (`/[locale]/partner` — 4x4 şoför & yurt sahipleri için sipariş onay, 14 günlük takvim, MBank/ELQR Som hakedişi ve Telegram başvuru) ve **Orta Asya Genişlemesi** (`/[locale]/central-asia` — Kazakistan Almatı/Kolsay/Çarın + Tacikistan Oş→Pamir Otoyolu M41 paylaşımlı 4x4)
* [ ] **Operasyonel / Saha Adımları (Sırada):** Özel domain (`sapargo.kg`), Kırgızistan IP/OSOO + FreedomPay/Stripe canlı ödeme geçişi, Bişkek/Karakol ilk 10–15 4x4 şoför & yurt kampı sözleşmeleri ve App Store / Google Play EAS yayını
