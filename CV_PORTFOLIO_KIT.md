# SaparGo — CV, LinkedIn & Teknik Mülakat Hazırlık Kiti

Bu dosya, **SaparGo** projesinde gerçekte kurduğumuz mimariyi **CV'ne, LinkedIn profiline ve iş mülakatlarına** net, dürüst ve etkileyici biçimde aktarabilmen için hazırlandı.

---

## 1. CV İçin Hazır Proje Özeti (İngilizce — ATS Uyumlu)

**SaparGo — Full-Stack Tourism Super App (Web, Admin & iOS/Android)**  
*Live:* `https://sapargo-kg.vercel.app` | *GitHub:* `https://github.com/Atai04/sapargo`  
*Stack:* TypeScript, Next.js 15 (App Router), React 19, React Native (Expo SDK 53), Tailwind CSS, Supabase (PostgreSQL, RLS, Auth, Storage), Zod, Turborepo, Vercel

- Architected a **pnpm + Turborepo TypeScript monorepo** sharing domain logic, Zod schemas, and **6-language i18n + Arabic RTL** dictionaries across Next.js 15 web (152 SSG/SSR routes) and Expo React Native mobile apps.
- Designed **PostgreSQL relational schemas and Row-Level Security (RLS) policies** in Supabase, including Role-Based Access Control (RBAC) for `/admin`, encrypted private passport storage, atomic SQL RPCs, supplier onboarding workflows, and verified user reviews.
- Built a **provider-agnostic Payment Adapter layer** (Strategy Pattern) with cryptographic webhook verification for **FreedomPay KG (MD5 `pg_sig`)** and **Stripe Checkout (HMAC-SHA256 `Stripe-Signature`)**, keeping sensitive server-only crypto isolated from client bundles.
- Integrated **Google OAuth 2.0 (PKCE)** and **Passwordless Email Magic Link / OTP** authentication, plus a live bilingual **Telegram Bot (`@sapargokg_bot`)** webhook for real-time 4x4 driver and yurt host order dispatch.
- Implemented interactive **Leaflet maps** (OpenTopoMap / Esri Satellite / 2GIS deep links), an **AI Trip Planner** engine, GPX 1.1 offline trail generation, and **ElevenLabs v3** localized audio phrase cards, verified by **19 automated unit tests**.

---

## 2. CV İçin Hazır Proje Özeti (Türkçe)

**SaparGo — Çok Dilli Kırgızistan & Orta Asya Turizm Süper Uygulaması (Web + Mobil)**  
*Canlı:* `https://sapargo-kg.vercel.app` | *GitHub:* `https://github.com/Atai04/sapargo`

- **TypeScript Monorepo (pnpm + Turborepo)** mimarisiyle **Next.js 15** web/admin uygulaması (152 statik/dinamik sayfa) ve **React Native (Expo SDK 53)** iOS/Android mobil uygulamasını ortak iş mantığı ve **6 dil + Arapça RTL** sözlükleriyle geliştirdim.
- **Supabase (PostgreSQL)** üzerinde satır bazlı güvenlik (**Row-Level Security / RLS**), rol tabanlı admin erişimi (**RBAC**), şifreli özel pasaport depolama, tedarikçi başvuru yönetimi ve yorum moderasyonu altyapısını kurdum.
- **FreedomPay KG (MD5 imza)** ve **Stripe Checkout (HMAC-SHA256 webhook doğrulama)** destekli sağlayıcıdan bağımsız **Ödeme Adaptörü (Strategy Pattern)** ve **Zod** doğrulamalı **REST API** uç noktaları yazdım.
- **Google OAuth 2.0 (PKCE)**, şifresiz e-posta girişi (iCloud/Yandex), canlı **Telegram Bot Webhook (`@sapargokg_bot`)**, etkileşimli **Leaflet / 2GIS** haritaları, **AI Rota Planlayıcı** ve **ElevenLabs v3** sesli çeviri kartlarını entegre ederek **19 otomatik birim testi** ile doğruladım.

---

## 3. CV "Beceriler / Skills" Bölümüne Yazabileceğin Terimler

- **Diller:** TypeScript, JavaScript (ES2023), SQL (PostgreSQL), HTML5, CSS3
- **Frontend & Mobil:** Next.js 15 (App Router, SSG/SSR, Middleware), React 19, React Native, Expo (Expo Router, EAS Build), Tailwind CSS, Leaflet Maps, i18n & RTL
- **Backend & Veritabanı:** Supabase, PostgreSQL, Row-Level Security (RLS), SQL RPCs, REST API Design, Zod Validation, OAuth 2.0 (PKCE), Passwordless OTP
- **Entegrasyonlar & Ödeme:** Stripe Checkout & Webhooks (HMAC-SHA256), FreedomPay KG (MD5), Telegram Bot API, ElevenLabs TTS API
- **Mimari & Araçlar:** Monorepo (pnpm Workspaces, Turborepo), Git & GitHub, Vercel CI/CD, Unit Testing (`node:test`)

---

## 4. Kullandığımız Teknolojilerin Kısa Sözlüğü (Ne İşe Yarar?)

| Teknoloji / Terim | Ne İşe Yarar? (Mülakatta 1 Cümlelik Cevap) |
| :--- | :--- |
| **TypeScript** | JavaScript'e tip güvenliği ekler; hataları kullanıcıya gitmeden derleme anında yakalar. |
| **Monorepo (pnpm + Turborepo)** | Web (`apps/web`), mobil (`apps/mobile`) ve ortak kodları (`packages/*`) tek repoda yönetir; fiyat/çeviri kodu iki kez yazılmaz. |
| **Next.js 15 (App Router)** | React tabanlı web çatısı; SEO için 152 sayfayı statik/sunucu tarafında hızlı üretir ve `/api/*` backend uç noktalarını barındırır. |
| **React Native & Expo** | Tek TypeScript kod tabanıyla hem iOS hem Android yerel mobil uygulama geliştirmeyi sağlar. |
| **Supabase (PostgreSQL)** | Açık kaynak ilişkisel veritabanı (PostgreSQL) + kimlik doğrulama (Auth) + şifreli dosya depolama (Storage) sunan backend platformudur. |
| **Row-Level Security (RLS)** | Veritabanı satır seviyesinde güvenlik kuralıdır; örneğin bir turist sadece kendi pasaportunu görür, admin ise tüm başvuruları yönetir. |
| **OAuth 2.0 + PKCE** | Google hesabıyla şifre paylaşmadan güvenli giriş protokolü; `PKCE` tarayıcı tabanlı uygulamalarda kod çalınmasını engeller. |
| **Zod** | API'ye gelen verilerin formatını (e-posta, telefon, sayı aralığı) sunucuda çalışma anında doğrulayan şema kütüphanesidir. |
| **Payment Adapter (Strategy Pattern)** | Ödeme sağlayıcısını (Sandbox / FreedomPay / Stripe) tek ortak arayüz arkasına gizler; sağlayıcı değişince iş mantığı değişmez. |
| **Webhook (Telegram & Ödeme)** | Harici servisin (Telegram veya banka) olay olduğunda sunucumuza anında HTTP `POST` bildirimi göndermesidir; kriptografik imzayla doğrulanır. |
| **i18n & RTL** | Çok dilli yapı (6 dil) ve Arapça gibi sağdan sola okunan dillerde arayüzün otomatik yön değiştirmesi (`dir="rtl"`). |
| **CI/CD (GitHub → Vercel)** | GitHub'a kod push edildiğinde projenin otomatik derlenip canlı siteye kesintisiz yayınlanmasıdır. |
