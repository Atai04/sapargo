# SaparGo — Canlı Yayın, Veritabanı, Domain & Mağaza Kontrol Listesi

Bu rehber, **SaparGo**'nun tüm yazılım modülleri tamamlandıktan sonra **gerçek ödeme alma**, **`sapargo.kg` alan adına geçme** ve **App Store / Google Play'de yayınlama** adımlarını tek yerde toplar.

---

## 1. Supabase Veritabanı Migration Sırası (`SQL Editor`)

Supabase Dashboard → **SQL Editor** ekranında aşağıdaki 6 dosyanın sırayla çalıştırıldığından emin olun:

1. `packages/db/supabase/migrations/20261203000001_initial_schema.sql` — Ana tablolar (profiles, destinations, border_permits, shared_rides, bookings, payouts, RLS, encrypted passport bucket)
2. `packages/db/supabase/migrations/20261203000002_role_grants.sql` — Rol izinleri ve RLS grant'leri
3. `packages/db/supabase/migrations/20261204000003_sprint3_booking_rpcs.sql` — Paylaşımlı 4x4 koltuk kilitleme & sınır izni RPC'leri
4. `packages/db/supabase/migrations/20261204000004_admin_analytics_and_visits.sql` — Admin analiz altyapısı
5. `packages/db/supabase/migrations/20261204000005_admin_authenticated_users_stats.sql` — Gerçek Gmail/Auth kullanıcı & giriş sayacı (`admin_authenticated_users_stats`)
6. `packages/db/supabase/migrations/20261204000006_reviews_and_ratings.sql` — Kullanıcı puanlama ve yorumlar (`reviews`)
7. `packages/db/supabase/migrations/20261205000007_supplier_applications.sql` — 4x4 şoför & yurt kampı tedarikçi başvuruları (`supplier_applications`, RLS korumalı)
8. `packages/db/supabase/migrations/20261210000008_airport_transfers.sql` — Manas Havalimanı (FRU) ön kayıt, otel transferi, araç fotoğrafı/plaka atama & takip RPC (`airport_transfers`)

---

## 2. Özel Alan Adı (`sapargo.kg`) Geçişi

1. Kırgızistan domain kayıt firmasından (`cctld.kg` / yetkili kayıtçı) **`sapargo.kg`** alan adını alın.
2. **Vercel → Project Settings → Domains** kısmına `sapargo.kg` ve `www.sapargo.kg` ekleyin ve verilen DNS kayıtlarını girin:
   - `A` kaydı (`@`) → `76.76.21.21`
   - `CNAME` kaydı (`www`) → `cname.vercel-dns.com`
3. **Vercel Environment Variables:** `NEXT_PUBLIC_SITE_URL` değerini `https://sapargo.kg` olarak güncelleyip yeniden deploy edin.
4. **Supabase → Authentication → URL Configuration:** Site URL'yi `https://sapargo.kg` yapın ve Redirect URLs listesine `https://sapargo.kg/**` ekleyin.
5. **Google Cloud Console → Google Auth Platform → Clients:** Authorized JavaScript Origins içine `https://sapargo.kg` ekleyin ve OAuth Consent Screen'i **Publish App** yapın (Gizlilik Politikası URL'si: `https://sapargo.kg/en/legal`).
6. **Telegram Webhook'u Güncelleme:**
   ```bash
   curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
     -d "url=https://sapargo.kg/api/telegram/webhook"
   ```

---

## 3. App Store (iOS / TestFlight) & Google Play (Android) Yayını

Mobil uygulama (`apps/mobile`) App Store uyumlu **1024×1024 alfa-kanalsız ikon**, **6 dil (`en/ru/tr/ky/ar/ko`)**, **`ITSAppUsesNonExemptEncryption: false`**, gizlilik politikası ve `eas.json` profilleriyle hazırdır.

1. Expo / EAS hesabına giriş yapın ve projeyi bağlayın:
   ```bash
   cd apps/mobile
   npx eas-cli login
   npx eas-cli init
   ```
2. **TestFlight (iOS) veya Android APK Önizleme Derlemesi:**
   ```bash
   # Android telefonlara doğrudan kurulabilir APK:
   npx eas-cli build --platform android --profile preview

   # iOS App Store / TestFlight production build (Apple Developer $99/yıl gerekir):
   npx eas-cli build --platform ios --profile production
   ```
3. **Mağazalara Gönderim:**
   - `apps/mobile/eas.json` içindeki `ascAppId` alanına App Store Connect App ID'nizi yazın.
   - Privacy Policy URL olarak `https://sapargo-kg.vercel.app/en/legal` (veya `https://sapargo.kg/en/legal`) girin.
   - `npx eas-cli submit --platform ios --profile production`
   - `npx eas-cli submit --platform android --profile production`

---

## 4. Canlı Ödeme Geçişi (FreedomPay / Stripe) & İlk Saha Ağı

1. **Ödeme Sağlayıcı:** Kırgızistan IP/OSOO kurulduktan sonra **FreedomPay KG** (veya yurt dışı şirketle **Stripe**) sanal POS sözleşmesini tamamlayın.
   - Vercel env: `PAYMENT_PROVIDER=freedompay` (veya `stripe`) + sağlayıcı API/secret anahtarları.
   - İade / Gizlilik / Fiziksel Hizmet şartları `/en/legal`, `/ru/legal`, `/tr/legal` sayfalarında hazır durumdadır.
2. **İlk 10–15 4x4 Şoför & Yurt Kampı Katılımı:**
   - Bişkek, Karakol, Narın ve Oş'taki şoförlere ve yurt sahiplerine **`https://sapargo-kg.vercel.app/ru/partner`** (veya `/ky/partner`) linkini gönderin.
   - Başvurular anında **`@sapargokg_bot`** üzerinden kurucu Telegram sohbetinize düşer.
