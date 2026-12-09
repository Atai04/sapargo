# SaparGo — 7 Günlük Canlı Yayın, İlk 15 Tedarikçi & İlk Gelir Planı

Yazılım, güvenlik ve canlı site doğrulaması tamamlandı. Bu plan, **Kırgızistan'da yerelde olmanın avantajını kullanarak 7 gün içinde gerçek ödeme, gerçek şoför/yurt ağı ve ilk turist siparişlerine** ulaşmak için hazırlanmıştır.

---

## Gün 1: `sapargo.kg` Alan Adı & Canlı Altyapı Geçişi
* [ ] **Domain Alımı:** Kırgızistan yetkili kayıtçısından (`cctld.kg` / yetkili partner) **`sapargo.kg`** alan adını al.
* [ ] **Vercel DNS:** Vercel → Project Settings → Domains → `sapargo.kg` (`A: 76.76.21.21`) ve `www.sapargo.kg` (`CNAME: cname.vercel-dns.com`).
* [ ] **Env & OAuth Güncelleme:**
  * Vercel Env: `NEXT_PUBLIC_SITE_URL=https://sapargo.kg`
  * Supabase Auth → Site URL: `https://sapargo.kg` + Redirect URL: `https://sapargo.kg/**`
  * Google Cloud Console → Authorized JS Origin: `https://sapargo.kg` → OAuth Consent Screen: **Publish App**
* [ ] **Telegram Webhook:**
  ```bash
  curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
    -H "Content-Type: application/json" \
    -d '{"url":"https://sapargo.kg/api/telegram/webhook","secret_token":"<TELEGRAM_WEBHOOK_SECRET>"}'
  ```

---

## Gün 2–3: Gerçek Ödeme Aktivasyonu (FreedomPay KG veya Stripe)
* [ ] **Seçenek A — Kırgızistan Yerel (En Hızlı):**
  * Kırgızistan **IP (Жеке ишкер)** veya OSOO ile **FreedomPay KG** sanal POS başvurusu yap (Visa / Mastercard / Elcart / Apple Pay destekli).
  * Sözleşmede iade/gizlilik sayfası olarak `https://sapargo.kg/en/legal` ve `https://sapargo.kg/ru/legal` göster (hazır!).
  * Vercel Env'e ekle: `PAYMENT_PROVIDER=freedompay`, `FREEDOMPAY_MERCHANT_ID`, `FREEDOMPAY_SECRET_KEY`, `FREEDOMPAY_CURRENCY=KGS`, `FREEDOMPAY_TESTING_MODE=false`.
* [ ] **Seçenek B — Uluslararası (Stripe):**
  * Yurt dışı şirketin varsa Vercel Env'e ekle: `PAYMENT_PROVIDER=stripe`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
  * Stripe Dashboard Webhook URL: `https://sapargo.kg/api/payments/webhook?provider=stripe` (`checkout.session.completed`, `charge.refunded`).
* [ ] **100 Som / $1 Canlı Ödeme Testi:** Kendi kartınla 1 gerçek ödeme yap → `/admin` + `@sapargokg_bot` bildiriminin ve Supabase `payments` kaydının `succeeded` olduğunu doğrula.

---

## Gün 3–5: İlk 10–15 Doğrulanmış 4x4 Şoför & Yurt Kampı (Saha)
Hedef bölgeler: **Bişkek (4x4), Karakol (Altyn-Arashan / Ala-Köl / Kayak), Narın (Kel-Suu / Son-Köl), Bokonbayevo (Kartal Avı / Yurt)**.

* [ ] **Mesajları Gönder:** `SUPPLIER_OUTREACH_KIT.md` içindeki hazır KY/RU davet metinlerini şu kanallardan paylaş:
  * **Lalafo.kg** ve **Diesel.elcat.kg** içindeki "Delica / Prado / 4x4 аренда с водителем" ilanları
  * **Instagram** (`#kelsuu`, `#sonkul`, `#karakoltur`, `#yurtcampkyrgyzstan`) — direkt DM ile yurt kamplarına ulaş
  * **Bişkek / Karakol şoför WhatsApp & Telegram grupları**
* [ ] **Kayıt Akışı:** Tedarikçi `https://sapargo.kg/ru/partner` (veya `/ky/partner`) formunu doldurur → Başvuru anında `@sapargokg_bot` ve `/admin` (Partners sekmesi) içine düşer.
* [ ] **Doğrulama:** Ehliyet/ruhsat + 3 gerçek araç/yurt fotoğrafı + `@sapargokg_bot` `/start` Chat ID + MBank/ELQR numarasını al, `/admin` üzerinden onayla.
* [ ] **1 Güvenilir Sınır İzni Acentesi (Bişkek):** Kişi başı toptan maliyet (genelde \$20–\$25) ve teslim süresi (5–7 iş günü) için el sıkış → SaparGo fiyatı \$45–\$55 (kişi başı **\$20–\$30 net kâr**).

---

## Gün 5–6: Kurulabilir Mobil Uygulama (Android APK & iOS TestFlight)
1. Ücretsiz [expo.dev](https://expo.dev) hesabı aç (varsa giriş yap).
2. Terminalde sırayla çalıştır:
   ```bash
   cd apps/mobile
   npx eas-cli login
   npx eas-cli init
   ```
3. **Android telefonlara doğrudan kurulabilir APK üret:**
   ```bash
   pnpm --filter @sapargo/mobile run build:apk
   ```
   *(Çıkan QR/link ile kendi telefonuna ve test kullanıcılarına 1 dakikada kurabilirsin.)*
4. **Apple Developer (\$99/yıl) aktif olduğunda iOS TestFlight / App Store çıkışı:**
   * `apps/mobile/eas.json` içine `ascAppId` değerini yaz ve çalıştır:
     ```bash
     pnpm --filter @sapargo/mobile run build:ios
     ```

---

## Gün 7: Sıfır Reklam Bütçesiyle İlk Turist Trafiği & İlk Siparişler
* [ ] **Hostel Ortaklığı *(Kırgızistan'daki En Güçlü Kanal)*:** Bişkek ve Karakol'daki 5–8 popüler yabancı turist hosteline (ör. Apple Hostel, Koisha, Duet Hostel vb.) resepsiyon için şık bir **SaparGo QR kodlu masa kartı** bırak (*"Need a shared 4x4 or Kel-Suu Border Permit? Scan here"*). Hostelin getirdiği her rezervasyondan **%5 komisyon** ver!
* [ ] **Organik Topluluk Paylaşımları (Fayda Odaklı):**
  * Reddit: `r/Kyrgyzstan`, `r/solotravel`, `r/CentralAsia` — *"2027 Kel-Suu Border Permit & Offline GPX Map Guide"* gibi gerçek faydalı gönderi paylaş.
  * Facebook: *Backpacking Kyrgyzstan*, *Central Asia Travel*, *Silk Road Travelers*.
* [ ] **Haftalık KPI Takibi (`/admin`):**
  * Hafta 1 hedefi: 10+ doğrulanmış tedarikçi, 3+ gerçek sınır izni / 4x4 talebi, 1+ tamamlanmış canlı kart ödemesi.
