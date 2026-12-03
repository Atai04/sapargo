"use client";

import {
  BORDER_PERMIT_ZONES,
  DEFAULT_USD_TO_KGS_RATE,
  type DestinationPreview,
  type RoadStatus,
} from "@sapargo/shared";
import {
  Activity,
  BarChart3,
  Car,
  CheckCircle2,
  CreditCard,
  Database,
  Download,
  Eye,
  FileCheck2,
  Globe,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Monitor,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Upload,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";
import { SaparGoLogo } from "./SaparGoLogo";

type AdminTab = "overview" | "analytics" | "permits" | "rides" | "destinations" | "payouts";

interface AdminVisitStats {
  total_visits: number;
  unique_visitors: number;
  today_visits: number;
  today_unique: number;
  last_24h_visits: number;
  last_7d_visits: number;
  registered_users: number;
  by_locale: { locale: string; visits: number }[];
  by_device: { device: "mobile" | "tablet" | "desktop"; visits: number }[];
  top_pages: { path: string; visits: number }[];
  daily_series: { day: string; visits: number; unique_visitors: number }[];
  recent_visits: {
    id: string;
    path: string;
    locale: string;
    device_type: "mobile" | "tablet" | "desktop";
    referrer: string | null;
    created_at: string;
  }[];
}

interface AdminConsoleProps {
  initialTab: AdminTab;
  supabaseReady: boolean;
  initialDestinations: readonly DestinationPreview[];
}

interface AdminPermitItem {
  id: string;
  reference: string;
  travelerName: string;
  zoneCode: string;
  dates: string;
  travelersCount: number;
  status: "draft" | "paid" | "submitted_to_agency" | "approved" | "rejected";
  totalUsd: number;
  agencyCostUsd: number;
  pdfName: string | null;
  isLive: boolean;
}

interface AdminDriverItem {
  id: string;
  name: string;
  vehicle: string;
  plate: string;
  seats: number;
  languages: string[];
  telegramHandle: string;
  isVerified: boolean;
}

interface AdminPayoutItem {
  id: string;
  orderRef: string;
  entityType: "border_permit" | "ride_booking";
  recipient: string;
  mbankAccount: string;
  grossUsd: number;
  platformFeeUsd: number;
  netPayoutUsd: number;
  status: "pending_payout" | "paid_out";
}

const DEMO_PERMITS: AdminPermitItem[] = [
  {
    id: "demo-p-1",
    reference: "SPG-NAR-8421",
    travelerName: "Elena Kowalski (PL)",
    zoneCode: "NARYN_KELSUU",
    dates: "2026-07-15 → 2026-07-19",
    travelersCount: 2,
    status: "paid",
    totalUsd: 90,
    agencyCostUsd: 50,
    pdfName: null,
    isLive: false,
  },
  {
    id: "demo-p-2",
    reference: "SPG-KAR-3190",
    travelerName: "Tariq Al-Mansoor (AE)",
    zoneCode: "KARAKOL_ENGILCHEK",
    dates: "2026-07-22 → 2026-07-28",
    travelersCount: 3,
    status: "submitted_to_agency",
    totalUsd: 150,
    agencyCostUsd: 90,
    pdfName: null,
    isLive: false,
  },
  {
    id: "demo-p-3",
    reference: "SPG-NAR-7712",
    travelerName: "Emre Yılmaz (TR)",
    zoneCode: "NARYN_KELSUU",
    dates: "2026-08-03 → 2026-08-06",
    travelersCount: 2,
    status: "approved",
    totalUsd: 90,
    agencyCostUsd: 50,
    pdfName: "permit-kel-suu-7712.pdf",
    isLive: false,
  },
];

const INITIAL_DRIVERS: AdminDriverItem[] = [
  {
    id: "drv-1",
    name: "Nurlan Bakytov",
    vehicle: "Mitsubishi Delica 4x4",
    plate: "01 KG 482 ABC",
    seats: 6,
    languages: ["ky", "ru", "en"],
    telegramHandle: "@nurlan_4x4kg",
    isVerified: true,
  },
  {
    id: "drv-2",
    name: "Azamat Osmonov",
    vehicle: "Toyota Land Cruiser Prado",
    plate: "09 KG 719 KRL",
    seats: 4,
    languages: ["ky", "ru"],
    telegramHandle: "@azamat_karakol",
    isVerified: true,
  },
  {
    id: "drv-3",
    name: "Ruslan Toktobaev",
    vehicle: "UAZ 452 Expedition 4x4",
    plate: "04 KG 205 NRN",
    seats: 6,
    languages: ["ky", "ru"],
    telegramHandle: "@ruslan_naryn4x4",
    isVerified: false,
  },
];

const INITIAL_PAYOUTS: AdminPayoutItem[] = [
  {
    id: "pay-1",
    orderRef: "SPG-4X4-402",
    entityType: "ride_booking",
    recipient: "Nurlan Bakytov (Delica 4x4)",
    mbankAccount: "+996 555 404 900 (MBank)",
    grossUsd: 260,
    platformFeeUsd: 39,
    netPayoutUsd: 221,
    status: "pending_payout",
  },
  {
    id: "pay-2",
    orderRef: "SPG-NAR-8421",
    entityType: "border_permit",
    recipient: "Bishkek Permit Agency Partner",
    mbankAccount: "ELQR / DemirBank #4412",
    grossUsd: 90,
    platformFeeUsd: 40,
    netPayoutUsd: 50,
    status: "pending_payout",
  },
  {
    id: "pay-3",
    orderRef: "SPG-NAR-7712",
    entityType: "border_permit",
    recipient: "Bishkek Permit Agency Partner",
    mbankAccount: "ELQR / DemirBank #4412",
    grossUsd: 90,
    platformFeeUsd: 40,
    netPayoutUsd: 50,
    status: "paid_out",
  },
];

export function AdminConsole({
  initialTab,
  supabaseReady,
  initialDestinations,
}: AdminConsoleProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [authStatus, setAuthStatus] = useState<
    "checking" | "unauthenticated" | "forbidden" | "authorized"
  >("checking");
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [visitStats, setVisitStats] = useState<AdminVisitStats | null>(null);
  const [visitStatsError, setVisitStatsError] = useState<string | null>(null);

  const [permits, setPermits] = useState<AdminPermitItem[]>(DEMO_PERMITS);
  const [drivers, setDrivers] = useState<AdminDriverItem[]>(INITIAL_DRIVERS);
  const [destinations, setDestinations] = useState<DestinationPreview[]>([
    ...initialDestinations,
  ]);
  const [payouts, setPayouts] = useState<AdminPayoutItem[]>(INITIAL_PAYOUTS);

  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [newDriverName, setNewDriverName] = useState("");
  const [newDriverVehicle, setNewDriverVehicle] = useState("Mitsubishi Delica 4x4");
  const [newDriverPlate, setNewDriverPlate] = useState("01 KG ");
  const [newDriverTg, setNewDriverTg] = useState("@");

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }

  const verifyAdminSession = useCallback(async () => {
    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setAuthStatus("unauthenticated");
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) {
      setAdminEmail(null);
      setAuthStatus("unauthenticated");
      return;
    }

    setAdminEmail(user.email ?? null);
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (!error && profile?.role === "admin") {
      setAuthStatus("authorized");
    } else {
      setAuthStatus("forbidden");
    }
  }, []);

  useEffect(() => {
    void verifyAdminSession();
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void verifyAdminSession();
    });
    return () => subscription.unsubscribe();
  }, [verifyAdminSession]);

  async function handleAdminSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setLoginError("Supabase ortam değişkenleri tanımlı değil.");
      return;
    }
    setLoginBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (error) {
        setLoginError(error.message);
      } else {
        setLoginPassword("");
        await verifyAdminSession();
      }
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleAdminSignOut() {
    const supabase = getWebSupabaseClient();
    if (supabase) await supabase.auth.signOut();
    setVisitStats(null);
    setAdminEmail(null);
    setAuthStatus("unauthenticated");
  }

  const refreshLiveDb = useCallback(async () => {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    setRefreshing(true);
    try {
      const [permitsRes, destRes, visitsRes] = await Promise.all([
        supabase
          .from("border_permit_requests")
          .select(
            "id, zone_code, entry_date, exit_date, travelers_count, travelers_data, status, total_amount_usd, agency_cost_usd, approved_pdf_path",
          )
          .order("created_at", { ascending: false })
          .limit(20),
        supabase.from("destinations").select("slug, road_status"),
        supabase.rpc("get_admin_visit_stats"),
      ]);

      if (visitsRes.error) {
        setVisitStatsError(visitsRes.error.message);
      } else if (visitsRes.data) {
        setVisitStats(visitsRes.data as unknown as AdminVisitStats);
        setVisitStatsError(null);
      }

      if (permitsRes.data && permitsRes.data.length > 0) {
        const livePermits: AdminPermitItem[] = permitsRes.data.map((row) => {
          const travelers = Array.isArray(row.travelers_data)
            ? (row.travelers_data as { fullName?: string; nationality?: string }[])
            : [];
          const lead = travelers[0];
          return {
            id: row.id,
            reference: `SPG-${row.zone_code.slice(0, 3)}-${row.id.slice(0, 4).toUpperCase()}`,
            travelerName: lead?.fullName
              ? `${lead.fullName}${lead.nationality ? ` (${lead.nationality})` : ""}`
              : "Supabase Traveler",
            zoneCode: row.zone_code,
            dates: `${row.entry_date} → ${row.exit_date}`,
            travelersCount: row.travelers_count,
            status: row.status,
            totalUsd: Number(row.total_amount_usd ?? 0),
            agencyCostUsd: Number(row.agency_cost_usd ?? 0),
            pdfName: row.approved_pdf_path,
            isLive: true,
          };
        });
        setPermits([...livePermits, ...DEMO_PERMITS]);
      }

      if (destRes.data && destRes.data.length > 0) {
        const statusMap = new Map(destRes.data.map((d) => [d.slug, d.road_status]));
        setDestinations((prev) =>
          prev.map((d) => {
            const liveStatus = statusMap.get(d.slug) as RoadStatus | undefined;
            return liveStatus ? { ...d, roadStatus: liveStatus } : d;
          }),
        );
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (authStatus === "authorized") {
      void refreshLiveDb();
    }
  }, [authStatus, refreshLiveDb]);

  async function updatePermitStatus(
    permit: AdminPermitItem,
    nextStatus: AdminPermitItem["status"],
    pdfFile?: File,
  ) {
    const supabase = getWebSupabaseClient();
    let pdfLabel = permit.pdfName;

    if (pdfFile) {
      pdfLabel = pdfFile.name;
      if (supabase && permit.isLive) {
        await supabase.storage
          .from("permits-pdf")
          .upload(`approved/${permit.id}/${pdfFile.name}`, pdfFile, { upsert: true });
      }
    }

    if (supabase && permit.isLive) {
      await supabase
        .from("border_permit_requests")
        .update({
          status: nextStatus,
          approved_pdf_path: pdfLabel,
          approved_at: nextStatus === "approved" ? new Date().toISOString() : null,
        })
        .eq("id", permit.id);
    }

    setPermits((prev) =>
      prev.map((item) =>
        item.id === permit.id
          ? { ...item, status: nextStatus, pdfName: pdfLabel }
          : item,
      ),
    );
    showToast(`${permit.reference} → ${nextStatus}`);
  }

  async function handleRoadStatusChange(slug: string, nextStatus: RoadStatus) {
    setDestinations((prev) =>
      prev.map((d) => (d.slug === slug ? { ...d, roadStatus: nextStatus } : d)),
    );
    const supabase = getWebSupabaseClient();
    if (supabase) {
      await supabase
        .from("destinations")
        .update({ road_status: nextStatus })
        .eq("slug", slug);
    }
    showToast(`${slug} yol durumu güncellendi: ${nextStatus}`);
  }

  async function handlePingDriverTelegram(driver: AdminDriverItem) {
    const res = await fetch("/api/telegram/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingId: `admin-ping-${driver.id}`,
        orderNumber: "TEST",
        routeLabel: "Бишкек → Соң-Көл",
        departureDate: "2026-07-20",
        seatsBooked: 2,
        driverPayoutKgs: 12000,
      }),
    });
    if (res.ok) {
      showToast(`${driver.name} (${driver.telegramHandle}) için Telegram sipariş kartı tetiklendi!`);
    }
  }

  function handleAddDriver(e: React.FormEvent) {
    e.preventDefault();
    const created: AdminDriverItem = {
      id: `drv-${Date.now()}`,
      name: newDriverName.trim(),
      vehicle: newDriverVehicle.trim(),
      plate: newDriverPlate.trim(),
      seats: 4,
      languages: ["ky", "ru"],
      telegramHandle: newDriverTg.trim() || "@driver_kg",
      isVerified: true,
    };
    setDrivers((prev) => [created, ...prev]);
    setNewDriverName("");
    setNewDriverPlate("01 KG ");
    setNewDriverTg("@");
    setShowAddDriver(false);
    showToast(`${created.name} doğrulandı ve filoya eklendi!`);
  }

  function handleExportPayoutsCsv() {
    const header = "OrderRef,Type,Recipient,MBank_ELQR,GrossUSD,PlatformFeeUSD,NetPayoutUSD,NetPayoutKGS,Status";
    const rows = payouts.map(
      (p) =>
        `${p.orderRef},${p.entityType},"${p.recipient}","${p.mbankAccount}",${p.grossUsd},${p.platformFeeUsd},${p.netPayoutUsd},${Math.round(p.netPayoutUsd * DEFAULT_USD_TO_KGS_RATE)},${p.status}`,
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sapargo-payouts-mbank.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("MBank / ELQR hakediş CSV dosyası indirildi.");
  }

  const pendingPermitsCount = permits.filter(
    (p) => p.status === "paid" || p.status === "submitted_to_agency",
  ).length;
  const verifiedDriversCount = drivers.filter((d) => d.isVerified).length;
  const totalCommissionUsd = payouts.reduce((sum, p) => sum + p.platformFeeUsd, 0);

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Genel Bakış", icon: LayoutDashboard },
    {
      id: "analytics",
      label: `Ziyaretçiler (${(visitStats?.total_visits ?? 0).toLocaleString("en-US")})`,
      icon: BarChart3,
    },
    { id: "permits", label: `Sınır İzinleri (${pendingPermitsCount})`, icon: FileCheck2 },
    { id: "rides", label: `4x4 & Şoförler (${verifiedDriversCount})`, icon: Car },
    { id: "destinations", label: `Destinasyonlar (${destinations.length})`, icon: MapPin },
    { id: "payouts", label: "Hakediş (MBank / ELQR)", icon: CreditCard },
  ];

  // Strict Admin Gate: Checking session
  if (authStatus === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060d18] p-6">
        <div className="glass-panel flex flex-col items-center gap-3 rounded-3xl p-8 text-center">
          <SaparGoLogo size="sm" subtitle="Yönetim Paneli" />
          <RefreshCw className="mt-2 h-6 w-6 animate-spin text-teal-300" />
          <p className="text-xs font-semibold text-slate-300">Admin yetkisi kontrol ediliyor...</p>
        </div>
      </div>
    );
  }

  // Strict Admin Gate: Login Form
  if (authStatus === "unauthenticated") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060d18] p-4 sm:p-6">
        <div className="glass-panel w-full max-w-md rounded-[28px] p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <SaparGoLogo size="sm" subtitle="Yönetici Girişi" />
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300">
              <Lock className="h-3 w-3" />
              Sadece Admin
            </span>
          </div>

          <h1 className="mt-6 text-xl font-black text-white">SaparGo Operasyon Merkezi</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Ziyaretçi istatistikleri, sınır izni başvuruları ve 4x4 operasyonlarını görmek için
            yönetici hesabınızla giriş yapın.
          </p>

          {loginError && (
            <div className="mt-4 rounded-xl border border-red-400/35 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminSignIn} className="mt-5 space-y-3.5 text-xs">
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-300">Yönetici E-posta</span>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@sapargo.kg"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none focus:border-brand-accent"
              />
            </label>

            <label className="block">
              <span className="mb-1 block font-semibold text-slate-300">Şifre</span>
              <input
                type="password"
                required
                minLength={6}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none focus:border-brand-accent"
              />
            </label>

            <button
              type="submit"
              disabled={loginBusy}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-accent py-3 text-sm font-bold text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {loginBusy ? "Giriş yapılıyor..." : "Yönetici Girişi Yap"}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
            <Link href="/tr" className="font-semibold text-slate-300 hover:text-white">
              ← Ana Siteye Dön
            </Link>
            <span className="text-[11px] text-slate-400">RLS korumalı erişim</span>
          </div>
        </div>
      </div>
    );
  }

  // Strict Admin Gate: Logged in but NOT role='admin'
  if (authStatus === "forbidden") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060d18] p-4 sm:p-6">
        <div className="glass-panel w-full max-w-lg rounded-[28px] p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-400/35 bg-orange-500/15 px-3.5 py-1.5 text-xs font-bold text-orange-200">
            <ShieldAlert className="h-4 w-4" />
            Erişim Kısıtlı — Sadece Admin
          </div>

          <h1 className="mt-4 text-2xl font-black text-white">Bu hesap yönetici yetkisine sahip değil</h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Şu an <span className="font-bold text-white">{adminEmail}</span> ile giriş yaptınız.
            Bu panel ve ziyaretçi istatistikleri yalnızca <code className="text-teal-300">role = &apos;admin&apos;</code>{" "}
            hesabına açıktır.
          </p>

          <div className="mt-4 rounded-2xl border border-white/10 bg-black/50 p-4 text-[11px] text-slate-200">
            <p className="font-bold text-teal-300">Kendi hesabını admin yapmak için Supabase SQL Editor&apos;de 1 kez çalıştır:</p>
            <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-emerald-300">
{`UPDATE public.profiles
SET role = 'admin'
WHERE id = (SELECT id FROM auth.users WHERE email = '${adminEmail ?? "senin@email.com"}');`}
            </pre>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void verifyAdminSession()}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-accent-dark"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Yetkiyi Tekrar Kontrol Et
            </button>
            <button
              type="button"
              onClick={() => void handleAdminSignOut()}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Çıkış Yap
            </button>
            <Link
              href="/tr"
              className="ms-auto text-xs font-semibold text-slate-300 hover:text-white"
            >
              Vitrine Dön →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="border-b border-white/10 bg-[#040912] md:w-64 md:shrink-0 md:border-b-0 md:border-e">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <SaparGoLogo size="sm" subtitle="Operations Console" />
          <Link
            href="/tr"
            className="rounded-full border border-white/15 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10 md:hidden"
          >
            Vitrine Dön
          </Link>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto p-3 md:flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition md:w-full md:text-sm ${
                  active
                    ? "bg-brand-accent text-white shadow-md shadow-brand-accent/25"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden border-t border-white/10 p-4 md:block">
          <Link
            href="/tr"
            className="block rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-center text-xs font-bold text-slate-200 transition hover:bg-white/15"
          >
            ← Vitrine Dön (/tr)
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-6xl">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-white sm:text-3xl">
                SaparGo Operasyon Merkezi
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Sprint 4 • Sınır İzni Kuyruğu, 4x4 Filosu, 12 Rota & MBank/ELQR Hakediş
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {adminEmail && (
                <span className="glass-pill hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-teal-200 sm:inline-flex">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                  {adminEmail}
                </span>
              )}
              <button
                type="button"
                onClick={() => void refreshLiveDb()}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/20"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                Yenile
              </button>
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  supabaseReady
                    ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                    : "border border-amber-400/30 bg-amber-500/15 text-amber-200"
                }`}
              >
                <Database className="h-3.5 w-3.5" />
                {supabaseReady ? "Supabase Connected" : "Local Demo Mode"}
              </span>
              <button
                type="button"
                onClick={() => void handleAdminSignOut()}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                Çıkış
              </button>
            </div>
          </div>

          {toast && (
            <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-xs font-bold text-emerald-200">
              <span>✓ {toast}</span>
              <button type="button" onClick={() => setToast(null)}>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {tab === "overview" && (
            <div className="mt-8 space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setTab("analytics")}
                  className="glass-panel rounded-3xl p-5 text-start transition hover:-translate-y-0.5 hover:border-teal-300/40"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-400">Site Giriş Sayısı</p>
                    <Eye className="h-4 w-4 text-teal-300" />
                  </div>
                  <p className="mt-2 text-3xl font-black text-teal-300">
                    {(visitStats?.total_visits ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    {(visitStats?.unique_visitors ?? 0).toLocaleString("en-US")} tekil kişi • Bugün{" "}
                    {(visitStats?.today_visits ?? 0).toLocaleString("en-US")}
                  </p>
                </button>

                <div className="glass-panel rounded-3xl p-5">
                  <p className="text-xs font-semibold text-slate-400">Bekleyen Sınır İzni</p>
                  <p className="mt-2 text-3xl font-black text-orange-300">
                    {pendingPermitsCount}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">Acente + PDF onayı</p>
                </div>

                <div className="glass-panel rounded-3xl p-5">
                  <p className="text-xs font-semibold text-slate-400">Doğrulanmış Şoför</p>
                  <p className="mt-2 text-3xl font-black text-emerald-300">
                    {verifiedDriversCount} / {drivers.length}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">Telegram Bot bağlı</p>
                </div>

                <div className="glass-panel rounded-3xl p-5">
                  <p className="text-xs font-semibold text-slate-400">Net Komisyon (MTD)</p>
                  <p className="mt-2 text-3xl font-black text-white">
                    ${totalCommissionUsd}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-300">
                    ~{Math.round(totalCommissionUsd * DEFAULT_USD_TO_KGS_RATE).toLocaleString("en-US")}{" "}
                    KGS
                  </p>
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-6">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <ShieldCheck className="h-4 w-4 text-emerald-300" />
                  Güvenlik & Lansman Kontrol Listesi
                </h2>
                <div className="mt-4 grid gap-3 text-xs text-slate-300 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                    ✅ Admin paneli sadece <code className="text-teal-300">role=&apos;admin&apos;</code> hesabına kilitli
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                    ✅ Ziyaretçi sayacı aktif ({(visitStats?.registered_users ?? 0).toLocaleString("en-US")} kayıtlı üye)
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                    ✅ Pasaportlar private bucket + 14 gün otomatik silme hazır
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                    ✅ SEO `sitemap.xml` (80+ URL) + `robots.txt` + hreflang aktif
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1B: ADMIN-ONLY VISITOR ANALYTICS */}
          {tab === "analytics" && (
            <div className="mt-8 space-y-6">
              {visitStatsError && (
                <div className="rounded-2xl border border-amber-400/35 bg-amber-500/15 p-5 text-xs text-amber-100">
                  <p className="font-bold text-amber-200">
                    Ziyaretçi sayacı SQL migration henüz Supabase&apos;de çalıştırılmamış olabilir:
                  </p>
                  <p className="mt-1 text-amber-100/90">
                    Hata: <code className="font-mono">{visitStatsError}</code>
                  </p>
                  <p className="mt-2 text-amber-100/80">
                    Supabase SQL Editor&apos;de{" "}
                    <code className="font-mono text-white">
                      packages/db/supabase/migrations/20261204000004_admin_analytics_and_visits.sql
                    </code>{" "}
                    dosyasını çalıştırıp Yenile&apos;ye tıklayın.
                  </p>
                </div>
              )}

              {/* 4 Main Traffic KPIs */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="glass-panel rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-400">Toplam Giriş</p>
                    <Eye className="h-4 w-4 text-teal-300" />
                  </div>
                  <p className="mt-2 text-3xl font-black text-white">
                    {(visitStats?.total_visits ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-teal-300">
                    Son 7 gün: {(visitStats?.last_7d_visits ?? 0).toLocaleString("en-US")}
                  </p>
                </div>

                <div className="glass-panel rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-400">Tekil Ziyaretçi</p>
                    <Users className="h-4 w-4 text-emerald-300" />
                  </div>
                  <p className="mt-2 text-3xl font-black text-emerald-300">
                    {(visitStats?.unique_visitors ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">Farklı tarayıcı / cihaz</p>
                </div>

                <div className="glass-panel rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-400">Bugünkü Giriş</p>
                    <Activity className="h-4 w-4 text-orange-300" />
                  </div>
                  <p className="mt-2 text-3xl font-black text-orange-300">
                    {(visitStats?.today_visits ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    {(visitStats?.today_unique ?? 0).toLocaleString("en-US")} tekil kişi • Son 24s:{" "}
                    {(visitStats?.last_24h_visits ?? 0).toLocaleString("en-US")}
                  </p>
                </div>

                <div className="glass-panel rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-400">Kayıtlı Kullanıcı</p>
                    <ShieldCheck className="h-4 w-4 text-sky-300" />
                  </div>
                  <p className="mt-2 text-3xl font-black text-sky-300">
                    {(visitStats?.registered_users ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">SaparGo hesap açanlar</p>
                </div>
              </div>

              {/* 7-Day Bar Chart */}
              <div className="glass-panel rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                    <BarChart3 className="h-4 w-4 text-teal-300" />
                    Son 7 Günlük Giriş Grafiği
                  </h2>
                  <span className="text-[11px] text-slate-400">Giriş / Tekil kişi</span>
                </div>

                <div className="mt-6 grid grid-cols-7 items-end gap-2 sm:gap-4">
                  {(visitStats?.daily_series ?? []).map((entry) => {
                    const maxVisits = Math.max(
                      1,
                      ...(visitStats?.daily_series ?? []).map((d) => d.visits),
                    );
                    const heightPct = Math.max(6, Math.round((entry.visits / maxVisits) * 100));
                    return (
                      <div key={entry.day} className="flex flex-col items-center gap-2">
                        <span className="text-[11px] font-bold text-white">
                          {entry.visits}
                        </span>
                        <div className="flex h-32 w-full items-end justify-center rounded-xl bg-white/5 p-1.5">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className="w-full max-w-[34px] rounded-lg bg-gradient-to-t from-brand-primary-light to-teal-300 transition-all"
                            title={`${entry.day}: ${entry.visits} giriş, ${entry.unique_visitors} tekil`}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-slate-400">
                          {entry.day.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                  {(visitStats?.daily_series ?? []).length === 0 && (
                    <p className="col-span-7 py-8 text-center text-xs text-slate-400">
                      Henüz günlük veri yok — siteye giriş yapıldıkça burada otomatik oluşur.
                    </p>
                  )}
                </div>
              </div>

              {/* Language & Device Breakdown */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="glass-panel rounded-3xl p-6">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                    <Globe className="h-4 w-4 text-teal-300" />
                    Dil Tercihine Göre Girişler
                  </h2>
                  <div className="mt-4 space-y-3">
                    {(visitStats?.by_locale ?? []).map((row) => {
                      const total = Math.max(1, visitStats?.total_visits ?? 1);
                      const pct = Math.round((row.visits / total) * 100);
                      return (
                        <div key={row.locale} className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="font-bold uppercase text-white">{row.locale}</span>
                            <span className="text-slate-300">
                              {row.visits.toLocaleString("en-US")} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-white/10">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full rounded-full bg-brand-accent"
                            />
                          </div>
                        </div>
                      );
                    })}
                    {(visitStats?.by_locale ?? []).length === 0 && (
                      <p className="text-xs text-slate-400">Henüz ziyaret verisi yok.</p>
                    )}
                  </div>
                </div>

                <div className="glass-panel rounded-3xl p-6">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                    <Smartphone className="h-4 w-4 text-emerald-300" />
                    Cihaz Dağılımı (Mobil / Tablet / Masaüstü)
                  </h2>
                  <div className="mt-4 space-y-3">
                    {(visitStats?.by_device ?? []).map((row) => {
                      const total = Math.max(1, visitStats?.total_visits ?? 1);
                      const pct = Math.round((row.visits / total) * 100);
                      const DeviceIcon =
                        row.device === "mobile"
                          ? Smartphone
                          : row.device === "tablet"
                            ? Tablet
                            : Monitor;
                      const label =
                        row.device === "mobile"
                          ? "Telefon"
                          : row.device === "tablet"
                            ? "Tablet"
                            : "Bilgisayar";
                      return (
                        <div key={row.device} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 font-bold text-white">
                              <DeviceIcon className="h-3.5 w-3.5 text-teal-300" />
                              {label}
                            </span>
                            <span className="text-slate-300">
                              {row.visits.toLocaleString("en-US")} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-white/10">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full rounded-full bg-emerald-400"
                            />
                          </div>
                        </div>
                      );
                    })}
                    {(visitStats?.by_device ?? []).length === 0 && (
                      <p className="text-xs text-slate-400">Henüz ziyaret verisi yok.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Top Pages & Recent Visits */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="glass-panel rounded-3xl p-6">
                  <h2 className="text-sm font-bold text-white">En Çok Ziyaret Edilen Sayfalar</h2>
                  <div className="mt-4 space-y-2 text-xs">
                    {(visitStats?.top_pages ?? []).map((p) => (
                      <div
                        key={p.path}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5"
                      >
                        <span className="truncate font-mono text-slate-200">{p.path}</span>
                        <span className="ms-2 shrink-0 rounded-full bg-teal-500/20 px-2.5 py-0.5 font-bold text-teal-200">
                          {p.visits.toLocaleString("en-US")}
                        </span>
                      </div>
                    ))}
                    {(visitStats?.top_pages ?? []).length === 0 && (
                      <p className="text-slate-400">Henüz sayfa verisi yok.</p>
                    )}
                  </div>
                </div>

                <div className="glass-panel rounded-3xl p-6">
                  <h2 className="text-sm font-bold text-white">Son 15 Giriş Akışı</h2>
                  <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pe-1 text-xs">
                    {(visitStats?.recent_visits ?? []).map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-mono text-[11px] font-semibold text-white">
                            {v.path}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {new Date(v.created_at).toLocaleString("tr-TR")}
                            {v.referrer ? ` • ${v.referrer}` : ""}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-teal-200">
                            {v.locale}
                          </span>
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
                            {v.device_type}
                          </span>
                        </div>
                      </div>
                    ))}
                    {(visitStats?.recent_visits ?? []).length === 0 && (
                      <p className="text-slate-400">Henüz giriş kaydı yok.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BORDER PERMITS QUEUE */}
          {tab === "permits" && (
            <div className="mt-8 space-y-4">
              {permits.map((permit) => {
                const zone = BORDER_PERMIT_ZONES.find((z) => z.code === permit.zoneCode);
                const netProfit = permit.totalUsd - permit.agencyCostUsd;

                return (
                  <div
                    key={permit.id}
                    className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5 lg:flex-row lg:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-black text-white">
                          {permit.reference}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            permit.status === "approved"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : permit.status === "rejected"
                                ? "bg-red-500/20 text-red-300"
                                : "bg-orange-500/20 text-orange-300"
                          }`}
                        >
                          {permit.status}
                        </span>
                        {permit.isLive && (
                          <span className="rounded-full bg-teal-500/20 px-2 py-0.5 text-[10px] font-bold text-teal-200">
                            LIVE DB
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-slate-100">
                        {permit.travelerName} — {zone?.nameI18n.tr ?? permit.zoneCode}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {permit.dates} • {permit.travelersCount} kişi • Toplam ${permit.totalUsd}{" "}
                        (Net kâr: <strong className="text-emerald-300">${netProfit}</strong>)
                      </p>
                      {permit.pdfName && (
                        <p className="mt-1 text-xs font-semibold text-teal-300">
                          📄 Onaylı PDF: {permit.pdfName}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {permit.status === "paid" && (
                        <button
                          type="button"
                          onClick={() => void updatePermitStatus(permit, "submitted_to_agency")}
                          className="rounded-full border border-sky-400/40 bg-sky-500/20 px-4 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/30"
                        >
                          Acenteye İlet
                        </button>
                      )}

                      {permit.status !== "approved" && (
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500">
                          <Upload className="h-3.5 w-3.5" />
                          PDF Yükle & Onayla
                          <input
                            type="file"
                            accept="application/pdf"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              void updatePermitStatus(permit, "approved", file);
                            }}
                          />
                        </label>
                      )}

                      {permit.status !== "approved" && permit.status !== "rejected" && (
                        <button
                          type="button"
                          onClick={() => void updatePermitStatus(permit, "rejected")}
                          className="rounded-full border border-red-400/35 bg-red-500/15 px-3.5 py-2 text-xs font-bold text-red-200 hover:bg-red-500/25"
                        >
                          Reddet
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: 4x4 DRIVERS & TELEGRAM */}
          {tab === "rides" && (
            <div className="mt-8 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">
                  4x4 Şoför Filosu (Bişkek / Karakol / Narın)
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddDriver(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-accent-dark"
                >
                  <Plus className="h-4 w-4" />
                  Yeni Şoför Ekle
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {drivers.map((drv) => (
                  <div
                    key={drv.id}
                    className="glass-panel flex flex-col justify-between rounded-3xl p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-teal-300">{drv.plate}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            drv.isVerified
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-amber-500/20 text-amber-200"
                          }`}
                        >
                          {drv.isVerified ? "Doğrulandı ✓" : "Onay Bekliyor"}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-extrabold text-white">{drv.name}</h3>
                      <p className="text-xs text-slate-300">{drv.vehicle}</p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {drv.seats} koltuk • Diller: {drv.languages.join(", ").toUpperCase()} •{" "}
                        {drv.telegramHandle}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setDrivers((prev) =>
                            prev.map((d) =>
                              d.id === drv.id ? { ...d, isVerified: !d.isVerified } : d,
                            ),
                          );
                          showToast(`${drv.name} doğrulama durumu güncellendi.`);
                        }}
                        className="flex-1 rounded-full border border-white/15 bg-white/10 py-2 text-[11px] font-bold text-white hover:bg-white/20"
                      >
                        {drv.isVerified ? "Askıya Al" : "Doğrula ✓"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handlePingDriverTelegram(drv)}
                        className="inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-3 py-2 text-[11px] font-bold text-sky-200 ring-1 ring-sky-400/35 hover:bg-sky-500/35"
                      >
                        <Send className="h-3 w-3" />
                        Telegram
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: 12 DESTINATIONS & LIVE ROAD STATUS */}
          {tab === "destinations" && (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {destinations.map((dest) => (
                <div
                  key={dest.slug}
                  className="glass-panel overflow-hidden rounded-3xl"
                >
                  <div className="relative h-32">
                    {dest.heroImage ? (
                      <img
                        src={dest.heroImage}
                        alt={dest.nameI18n.tr ?? dest.nameI18n.en}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className={`h-full w-full bg-gradient-to-br ${dest.accentGradient}`} />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060d18] via-transparent to-black/30" />
                    <div className="absolute bottom-2.5 start-3">
                      <p className="text-[10px] font-bold uppercase text-teal-300">
                        {dest.region} • {dest.elevationMeters} m
                      </p>
                      <p className="text-sm font-extrabold text-white">
                        {dest.nameI18n.tr ?? dest.nameI18n.en}
                      </p>
                    </div>
                  </div>

                  <div className="p-4">
                    <p className="mb-2 text-[11px] font-semibold text-slate-400">
                      Canlı Yol Durumu (Web + Mobil anlık güncellenir):
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "open", label: "Açık" },
                          { id: "caution", label: "4x4" },
                          { id: "closed_snow", label: "Kapalı" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => void handleRoadStatusChange(dest.slug, opt.id)}
                          className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                            dest.roadStatus === opt.id
                              ? opt.id === "open"
                                ? "bg-emerald-600 text-white"
                                : opt.id === "caution"
                                  ? "bg-amber-600 text-white"
                                  : "bg-red-600 text-white"
                              : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/15"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 5: MBANK / ELQR PAYOUTS */}
          {tab === "payouts" && (
            <div className="mt-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">
                  Ödeme Defteri & MBank / ELQR Hakedişleri
                </h2>
                <button
                  type="button"
                  onClick={handleExportPayoutsCsv}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV Dışa Aktar
                </button>
              </div>

              {payouts.map((p) => (
                <div
                  key={p.id}
                  className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-black text-white">
                        {p.orderRef}
                      </span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-teal-200">
                        {p.entityType}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-100">{p.recipient}</p>
                    <p className="text-xs text-slate-400">{p.mbankAccount}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="text-end text-xs">
                      <p className="text-slate-400">
                        Brüt: ${p.grossUsd} • Komisyon:{" "}
                        <strong className="text-emerald-300">${p.platformFeeUsd}</strong>
                      </p>
                      <p className="mt-0.5 text-sm font-black text-white">
                        Hakediş: ${p.netPayoutUsd} (
                        {Math.round(p.netPayoutUsd * DEFAULT_USD_TO_KGS_RATE).toLocaleString(
                          "en-US",
                        )}{" "}
                        KGS)
                      </p>
                    </div>

                    {p.status === "paid_out" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Ödendi
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setPayouts((prev) =>
                            prev.map((item) =>
                              item.id === p.id ? { ...item, status: "paid_out" } : item,
                            ),
                          );
                          showToast(`${p.orderRef} MBank/ELQR hakedişi ödendi olarak işaretlendi.`);
                        }}
                        className="rounded-full bg-brand-accent px-4 py-2 text-xs font-bold text-white hover:bg-brand-accent-dark"
                      >
                        MBank Ödendi İşaretle
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Driver Modal */}
      {showAddDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-md rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white">Yeni 4x4 Şoförü Ekle</h3>
              <button type="button" onClick={() => setShowAddDriver(false)}>
                <X className="h-4 w-4 text-slate-300" />
              </button>
            </div>
            <form onSubmit={handleAddDriver} className="mt-4 space-y-3 text-xs">
              <input
                type="text"
                required
                placeholder="Şoför Adı Soyadı"
                value={newDriverName}
                onChange={(e) => setNewDriverName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none"
              />
              <input
                type="text"
                required
                placeholder="Araç Modeli (ör. Mitsubishi Delica 4x4)"
                value={newDriverVehicle}
                onChange={(e) => setNewDriverVehicle(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none"
              />
              <input
                type="text"
                required
                placeholder="Plaka (ör. 01 KG 555 AAA)"
                value={newDriverPlate}
                onChange={(e) => setNewDriverPlate(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none"
              />
              <input
                type="text"
                placeholder="Telegram (@kullanici)"
                value={newDriverTg}
                onChange={(e) => setNewDriverTg(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-brand-accent py-3 font-bold text-white hover:bg-brand-accent-dark"
              >
                Doğrula ve Kaydet
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
