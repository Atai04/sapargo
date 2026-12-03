import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://sapargo.kg"),
  title: {
    default: "SaparGo — Kyrgyzstan Offline Maps, Border Permits & Shared 4x4",
    template: "%s | SaparGo",
  },
  description:
    "Explore Kyrgyzstan without signal. Offline mountain maps, one-tap official Border Permits for Kel-Suu & Engilchek, and verified shared 4x4 rides.",
  icons: {
    icon: [
      { url: "/favicon.ico?v=sapargo3", sizes: "any" },
      { url: "/favicon.png?v=sapargo3", type: "image/png", sizes: "64x64" },
      { url: "/images/sapargo-icon.png?v=sapargo3", type: "image/png", sizes: "512x512" },
    ],
    shortcut: ["/favicon.ico?v=sapargo3"],
    apple: [{ url: "/images/sapargo-icon.png?v=sapargo3", sizes: "180x180" }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-[#060d18] font-sans text-slate-50 antialiased">
        {children}
      </body>
    </html>
  );
}
