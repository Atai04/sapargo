"use client";
import {OperationsReport} from "./OperationsReport";
import { ServiceWorkspace } from "./ServiceWorkspace";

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
  Mail,
  MapPin,
  PlaneLanding,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Star,
  Tent,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";
import { AdminAiControlTab } from "./AdminAiControlTab";
import { AdminTourMarketplaceTab } from "./AdminTourMarketplaceTab";
import { SaparGoLogo } from "./SaparGoLogo";

type AdminTab =
  | "overview"
  | "companies"
  | "ai"
  | "analytics"
  | "transfers"
  | "permits"
  | "rides"
  | "partners"
  | "reviews"
  | "destinations"
  | "payouts";

interface AdminAirportTransfer {
  id: string;
  booking_ref: string;
  traveler_name: string;
  contact_phone: string;
  flight_number: string;
  arrival_datetime: string;
  passengers_count: number;
  luggage_count: number;
  hotel_name_address: string;
  vehicle_class: "sedan" | "comfort_minivan" | "vip_4x4";
  estimated_price_usd: number;
  notes: string;
  locale: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  assigned_driver_name: string | null;
  assigned_driver_phone: string | null;
  assigned_car_brand: string | null;
  assigned_car_plate: string | null;
  assigned_car_photo_url: string | null;
  admin_note: string | null;
  created_at: string;
}

interface AdminSupplierApplication {
  id: string;
  role: "driver_4x4" | "yurt_host";
  full_name: string;
  phone: string;
  asset_name: string;
  region: string;
  locale: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

interface AdminReviewRow {
  id: string;
  target_type: "app" | "destination" | "stay" | "driver";
  target_slug: string;
  rating: number;
  comment: string;
  author_name: string;
  locale: string;
  created_at: string;
}

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  role: string;
  preferred_locale: string;
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed: boolean;
  login_count: number;
}

interface AdminUserStats {
  total_users: number;
  gmail_users: number;
  today_signups: number;
  today_active_users: number;
  last_7d_active_users: number;
  total_logins: number;
  by_locale: { locale: string; users: number }[];
  daily_series: { day: string; signups: number; logins: number }[];
  users: AdminUserRow[];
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

  const [userStats, setUserStats] = useState<AdminUserStats | null>(null);
  const [userStatsError, setUserStatsError] = useState<string | null>(null);
  const [gmailOnlyFilter, setGmailOnlyFilter] = useState(false);

  // 100% live Supabase records only — zero hardcoded demo/test data
  const [permits, setPermits] = useState<AdminPermitItem[]>([]);
  const [drivers, setDrivers] = useState<AdminDriverItem[]>([]);
  const [destinations, setDestinations] = useState<DestinationPreview[]>([
    ...initialDestinations,
  ]);
  const [payouts, setPayouts] = useState<AdminPayoutItem[]>([]);
  const [applications, setApplications] = useState<AdminSupplierApplication[]>([]);
  const [applicationsError, setApplicationsError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [transfers, setTransfers] = useState<AdminAirportTransfer[]>([]);
  const [transfersError, setTransfersError] = useState<string | null>(null);
  const [assigningTransfer, setAssigningTransfer] = useState<AdminAirportTransfer | null>(null);
  const [assignDriverName, setAssignDriverName] = useState("");
  const [assignDriverPhone, setAssignDriverPhone] = useState("+996 ");
  const [assignCarBrand, setAssignCarBrand] = useState("");
  const [assignCarPlate, setAssignCarPlate] = useState("01 KG ");
  const [assignCarPhotoUrl, setAssignCarPhotoUrl] = useState("");
  const [assignCarPhotoFile, setAssignCarPhotoFile] = useState<File | null>(null);
  const [assignNote, setAssignNote] = useState(
    "Şoförümüz Manas çıkış kapısında isminizin yazılı olduğu tabela ile sizi karşılayacak.",
  );
  const [savingTransfer, setSavingTransfer] = useState(false);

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
    setUserStats(null);
    setAdminEmail(null);
    setAuthStatus("unauthenticated");
  }

  const refreshLiveDb = useCallback(async () => {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    setRefreshing(true);
    try {
      const [
        permitsRes,
        destRes,
        usersRes,
        appsRes,
        reviewsRes,
        driversRes,
        paymentsRes,
        transfersRes,
      ] = await Promise.all([
          supabase
            .from("border_permit_requests")
            .select(
              "id, zone_code, entry_date, exit_date, travelers_count, travelers_data, status, total_amount_usd, agency_cost_usd, approved_pdf_path",
            )
            .order("created_at", { ascending: false })
            .limit(50),
          supabase.from("destinations").select("slug, road_status"),
          supabase.rpc("get_admin_user_stats"),
          supabase
            .from("supplier_applications")
            .select("id, role, full_name, phone, asset_name, region, locale, status, created_at")
            .order("created_at", { ascending: false })
            .limit(50),
          supabase
            .from("reviews")
            .select("id, target_type, target_slug, rating, comment, author_name, locale, created_at")
            .order("created_at", { ascending: false })
            .limit(50),
          supabase
            .from("drivers")
            .select("id, vehicle_model, vehicle_plate, seat_capacity, languages, is_verified")
            .order("created_at", { ascending: false })
            .limit(50),
          supabase
            .from("payments")
            .select("id, entity_type, entity_id, provider, amount_usd, platform_fee_usd, status")
            .order("created_at", { ascending: false })
            .limit(50),
          supabase
            .from("airport_transfers")
            .select(
              "id, booking_ref, traveler_name, contact_phone, flight_number, arrival_datetime, passengers_count, luggage_count, hotel_name_address, vehicle_class, estimated_price_usd, notes, locale, status, assigned_driver_name, assigned_driver_phone, assigned_car_brand, assigned_car_plate, assigned_car_photo_url, admin_note, created_at",
            )
            .order("arrival_datetime", { ascending: true })
            .limit(50),
        ]);

      if (transfersRes.error) {
        setTransfersError(transfersRes.error.message);
      } else {
        setTransfers((transfersRes.data ?? []) as AdminAirportTransfer[]);
        setTransfersError(null);
      }

      if (appsRes.error) {
        setApplicationsError(appsRes.error.message);
      } else {
        setApplications((appsRes.data ?? []) as AdminSupplierApplication[]);
        setApplicationsError(null);
      }

      if (!reviewsRes.error && reviewsRes.data) {
        setReviews(reviewsRes.data as AdminReviewRow[]);
      }

      if (usersRes.error) {
        setUserStatsError(usersRes.error.message);
      } else if (usersRes.data) {
        setUserStats(usersRes.data as unknown as AdminUserStats);
        setUserStatsError(null);
      }

      if (!permitsRes.error && permitsRes.data) {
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
        setPermits(livePermits);
      }

      if (!driversRes.error && driversRes.data) {
        const liveDrivers: AdminDriverItem[] = driversRes.data.map((row) => ({
          id: row.id,
          name: row.vehicle_model,
          vehicle: row.vehicle_model,
          plate: row.vehicle_plate,
          seats: row.seat_capacity,
          languages: row.languages ?? ["ky", "ru"],
          telegramHandle: "@sapargokg_bot",
          isVerified: row.is_verified,
        }));
        setDrivers(liveDrivers);
      }

      if (!paymentsRes.error && paymentsRes.data) {
        const livePayouts: AdminPayoutItem[] = paymentsRes.data
          .filter((p) => p.entity_type === "border_permit" || p.entity_type === "ride_booking")
          .map((p) => {
            const gross = Number(p.amount_usd ?? 0);
            const fee = Number(p.platform_fee_usd ?? 0);
            return {
              id: p.id,
              orderRef: `SPG-${p.id.slice(0, 6).toUpperCase()}`,
              entityType: p.entity_type as "border_permit" | "ride_booking",
              recipient: `${p.provider.toUpperCase()} • ${p.entity_id.slice(0, 8)}`,
              mbankAccount: "MBank / ELQR",
              grossUsd: gross,
              platformFeeUsd: fee,
              netPayoutUsd: Math.max(0, gross - fee),
              status: p.status === "succeeded" ? "paid_out" : "pending_payout",
            };
          });
        setPayouts(livePayouts);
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

  async function handleUpdateApplicationStatus(
    appId: string,
    nextStatus: "approved" | "rejected",
  ) {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("supplier_applications")
      .update({ status: nextStatus })
      .eq("id", appId);

    if (error) {
      showToast(`Hata: ${error.message}`);
      return;
    }

    setApplications((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status: nextStatus } : a)),
    );
    showToast(
      nextStatus === "approved"
        ? "Tedarikçi başvurusu onaylandı ✅"
        : "Tedarikçi başvurusu reddedildi.",
    );
  }

  async function handleDeleteApplication(appId: string) {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from("supplier_applications").delete().eq("id", appId);
    if (error) {
      showToast(`Silme hatası: ${error.message}`);
      return;
    }
    setApplications((prev) => prev.filter((a) => a.id !== appId));
    showToast("Tedarikçi başvurusu kalıcı olarak silindi.");
  }

  async function handleClearAllApplications() {
    if (applications.length === 0) return;
    if (!window.confirm(`${applications.length} tedarikçi başvurusunun tamamı kalıcı olarak silinsin mi?`)) {
      return;
    }
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    const ids = applications.map((a) => a.id);
    const { error } = await supabase.from("supplier_applications").delete().in("id", ids);
    if (error) {
      showToast(`Sıfırlama hatası: ${error.message}`);
      return;
    }
    setApplications([]);
    showToast("Tüm test başvuruları sıfırlandı (0).");
  }

  async function handleClearAllReviews() {
    if (reviews.length === 0) return;
    if (!window.confirm(`${reviews.length} yorumun tamamı kalıcı olarak silinsin mi?`)) {
      return;
    }
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    const ids = reviews.map((r) => r.id);
    const { error } = await supabase.from("reviews").delete().in("id", ids);
    if (error) {
      showToast(`Sıfırlama hatası: ${error.message}`);
      return;
    }
    setReviews([]);
    showToast("Tüm test yorumları sıfırlandı (0).");
  }

  async function handleDeleteReview(reviewId: string) {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
    if (error) {
      showToast(`Silme hatası: ${error.message}`);
      return;
    }
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    showToast("Yorum kalıcı olarak silindi.");
  }

  function openAssignTransferModal(trf: AdminAirportTransfer) {
    setAssigningTransfer(trf);
    setAssignDriverName(trf.assigned_driver_name ?? "");
    setAssignDriverPhone(trf.assigned_driver_phone ?? "+996 ");
    setAssignCarBrand(trf.assigned_car_brand ?? "");
    setAssignCarPlate(trf.assigned_car_plate ?? "01 KG ");
    setAssignCarPhotoUrl(trf.assigned_car_photo_url ?? "");
    setAssignCarPhotoFile(null);
    setAssignNote(
      trf.admin_note ??
        "Şoförümüz Manas çıkış kapısında isminizin yazılı olduğu tabela ile sizi karşılayacak.",
    );
  }

  async function handleConfirmTransfer(e: React.FormEvent) {
    e.preventDefault();
    if (!assigningTransfer) return;
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    setSavingTransfer(true);

    try {
      let finalPhotoUrl = assignCarPhotoUrl.trim() || null;

      if (assignCarPhotoFile) {
        const ext = assignCarPhotoFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = `${assigningTransfer.booking_ref}-${Date.now()}.${ext}`;
        const uploadRes = await supabase.storage
          .from("transfer-vehicles")
          .upload(path, assignCarPhotoFile, { upsert: true });
        if (!uploadRes.error) {
          const { data: pub } = supabase.storage.from("transfer-vehicles").getPublicUrl(path);
          finalPhotoUrl = pub.publicUrl;
        }
      }

      const updates = {
        status: "confirmed" as const,
        assigned_driver_name: assignDriverName.trim(),
        assigned_driver_phone: assignDriverPhone.trim(),
        assigned_car_brand: assignCarBrand.trim(),
        assigned_car_plate: assignCarPlate.trim().toUpperCase(),
        assigned_car_photo_url: finalPhotoUrl,
        admin_note: assignNote.trim() || null,
      };

      const { error } = await supabase
        .from("airport_transfers")
        .update(updates)
        .eq("id", assigningTransfer.id);

      if (error) {
        showToast(`Kaydetme hatası: ${error.message}`);
        return;
      }

      setTransfers((prev) =>
        prev.map((item) => (item.id === assigningTransfer.id ? { ...item, ...updates } : item)),
      );
      showToast(`${assigningTransfer.booking_ref} onaylandı ✅ Turiste WhatsApp'tan gönderebilirsiniz.`);
      setAssigningTransfer(null);
    } finally {
      setSavingTransfer(false);
    }
  }

  async function handleDeleteTransfer(transferId: string) {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from("airport_transfers").delete().eq("id", transferId);
    if (error) {
      showToast(`Silme hatası: ${error.message}`);
      return;
    }
    setTransfers((prev) => prev.filter((t) => t.id !== transferId));
    showToast("Transfer kaydı silindi.");
  }

  function buildTouristWhatsAppUrl(trf: AdminAirportTransfer): string {
    const siteBase =
      typeof window !== "undefined" ? window.location.origin : "https://sapargo-kg.vercel.app";
    const trackLink = `${siteBase}/${trf.locale || "en"}/airport-transfer?ref=${trf.booking_ref}`;
    const lines = [
      `✅ SaparGo Manas Airport Pickup CONFIRMED (${trf.booking_ref})`,
      `✈️ Flight: ${trf.flight_number} | ${trf.arrival_datetime.slice(0, 16).replace("T", " ")}`,
      `🏨 Hotel: ${trf.hotel_name_address}`,
      `🚗 Car: ${trf.assigned_car_brand ?? "-"}`,
      `🪪 Plate: ${trf.assigned_car_plate ?? "-"}`,
      `👤 Driver: ${trf.assigned_driver_name ?? "-"} (${trf.assigned_driver_phone ?? "-"})`,
      `📸 Car Photo & Live Card: ${trackLink}`,
    ];
    return `https://wa.me/${trf.contact_phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(lines.join("\n"))}`;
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
      label: `Kullanıcılar (${(userStats?.total_users ?? 0).toLocaleString("en-US")})`,
      icon: Users,
    },
    {
      id: "companies",
      label: "Tur Şirketleri & Komisyon",
      icon: Globe,
    },
    {
      id: "ai",
      label: "SaparGo AI & Maliyet",
      icon: Activity,
    },
    {
      id: "transfers",
      label: `Manas FRU (${transfers.filter((t) => t.status === "pending").length})`,
      icon: PlaneLanding,
    },
    { id: "permits", label: `Sınır İzinleri (${pendingPermitsCount})`, icon: FileCheck2 },
    { id: "rides", label: `4x4 & Şoförler (${verifiedDriversCount})`, icon: Car },
    {
      id: "partners",
      label: `Başvurular (${applications.filter((a) => a.status === "pending").length})`,
      icon: Tent,
    },
    { id: "reviews", label: `Yorumlar (${reviews.length})`, icon: Star },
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
              <OperationsReport />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setTab("analytics")}
                  className="glass-panel rounded-3xl p-5 text-start transition hover:-translate-y-0.5 hover:border-teal-300/40"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-400">Giriş Yapan Kullanıcılar</p>
                    <Users className="h-4 w-4 text-teal-300" />
                  </div>
                  <p className="mt-2 text-3xl font-black text-teal-300">
                    {(userStats?.total_users ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    {(userStats?.gmail_users ?? 0).toLocaleString("en-US")} Gmail • Bugün aktif{" "}
                    {(userStats?.today_active_users ?? 0).toLocaleString("en-US")}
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
                    ✅ Gerçek e-posta/Gmail kullanıcı sayacı aktif ({(userStats?.total_users ?? 0).toLocaleString("en-US")} hesap)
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

          {/* TAB 1B: ADMIN-ONLY AUTHENTICATED USERS & LOGINS */}
          {tab === "analytics" && (
            <div className="mt-8 space-y-6">
              {userStatsError && (
                <div className="rounded-2xl border border-amber-400/35 bg-amber-500/15 p-5 text-xs text-amber-100">
                  <p className="font-bold text-amber-200">
                    Gerçek kullanıcı sayacı SQL dosyası henüz Supabase&apos;de çalıştırılmamış:
                  </p>
                  <p className="mt-1 text-amber-100/90">
                    Hata: <code className="font-mono">{userStatsError}</code>
                  </p>
                  <p className="mt-2 text-amber-100/80">
                    Supabase SQL Editor&apos;de{" "}
                    <code className="font-mono text-white">
                      packages/db/supabase/migrations/20261204000005_admin_authenticated_users_stats.sql
                    </code>{" "}
                    dosyasını çalıştırıp Yenile&apos;ye tıklayın.
                  </p>
                </div>
              )}

              {/* 4 Main Authenticated User KPIs */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="glass-panel rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-400">Toplam Hesap</p>
                    <Users className="h-4 w-4 text-teal-300" />
                  </div>
                  <p className="mt-2 text-3xl font-black text-white">
                    {(userStats?.total_users ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-teal-300">
                    Gmail (@gmail.com): {(userStats?.gmail_users ?? 0).toLocaleString("en-US")}
                  </p>
                </div>

                <div className="glass-panel rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-400">Bugün Giriş Yapan</p>
                    <Activity className="h-4 w-4 text-emerald-300" />
                  </div>
                  <p className="mt-2 text-3xl font-black text-emerald-300">
                    {(userStats?.today_active_users ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Bugün yeni kayıt: {(userStats?.today_signups ?? 0).toLocaleString("en-US")}
                  </p>
                </div>

                <div className="glass-panel rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-400">Son 7 Gün Aktif</p>
                    <Eye className="h-4 w-4 text-orange-300" />
                  </div>
                  <p className="mt-2 text-3xl font-black text-orange-300">
                    {(userStats?.last_7d_active_users ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">Giriş yapan farklı kullanıcı</p>
                </div>

                <div className="glass-panel rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-400">Toplam Giriş</p>
                    <Mail className="h-4 w-4 text-sky-300" />
                  </div>
                  <p className="mt-2 text-3xl font-black text-sky-300">
                    {(userStats?.total_logins ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">Sadece doğrulanmış oturumlar</p>
                </div>
              </div>

              {/* 7-Day Real Signups & Logins Chart + Language Breakdown */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="glass-panel rounded-3xl p-6 lg:col-span-8">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                      <BarChart3 className="h-4 w-4 text-teal-300" />
                      Son 7 Gün — Gerçek Kayıt & Girişler
                    </h2>
                    <span className="text-[11px] text-slate-400">Turkuaz: Giriş • Turuncu: Yeni Kayıt</span>
                  </div>

                  <div className="mt-6 grid grid-cols-7 items-end gap-2 sm:gap-4">
                    {(userStats?.daily_series ?? []).map((entry) => {
                      const maxVal = Math.max(
                        1,
                        ...(userStats?.daily_series ?? []).map((d) => Math.max(d.logins, d.signups)),
                      );
                      const loginPct = Math.max(6, Math.round((entry.logins / maxVal) * 100));
                      const signupPct = Math.max(6, Math.round((entry.signups / maxVal) * 100));
                      return (
                        <div key={entry.day} className="flex flex-col items-center gap-2">
                          <span className="text-[11px] font-bold text-white">
                            {entry.logins} / {entry.signups}
                          </span>
                          <div className="flex h-32 w-full items-end justify-center gap-1 rounded-xl bg-white/5 p-1.5">
                            <div
                              style={{ height: `${loginPct}%` }}
                              className="w-1/2 max-w-[16px] rounded-md bg-teal-400 transition-all"
                              title={`${entry.day}: ${entry.logins} giriş`}
                            />
                            <div
                              style={{ height: `${signupPct}%` }}
                              className="w-1/2 max-w-[16px] rounded-md bg-brand-accent transition-all"
                              title={`${entry.day}: ${entry.signups} yeni kayıt`}
                            />
                          </div>
                          <span className="text-[10px] font-medium text-slate-400">
                            {entry.day.slice(5)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="glass-panel rounded-3xl p-6 lg:col-span-4">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                    <Globe className="h-4 w-4 text-teal-300" />
                    Üye Dil Dağılımı
                  </h2>
                  <div className="mt-4 space-y-3">
                    {(userStats?.by_locale ?? []).map((row) => {
                      const total = Math.max(1, userStats?.total_users ?? 1);
                      const pct = Math.round((row.users / total) * 100);
                      return (
                        <div key={row.locale} className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="font-bold uppercase text-white">{row.locale}</span>
                            <span className="text-slate-300">
                              {row.users.toLocaleString("en-US")} ({pct}%)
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
                    {(userStats?.by_locale ?? []).length === 0 && (
                      <p className="text-xs text-slate-400">Henüz kayıtlı kullanıcı yok.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Authenticated Users Table (Gmail / Email accounts) */}
              <div className="glass-panel rounded-3xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                      <Mail className="h-4 w-4 text-emerald-300" />
                      Giriş Yapan / Kayıtlı Kullanıcılar
                    </h2>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Anonim sayfa görüntülemeleri hariçtir — yalnızca gerçek hesap açanlar listelenir.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setGmailOnlyFilter(false)}
                      className={`rounded-full px-3 py-1 font-bold transition ${
                        !gmailOnlyFilter
                          ? "bg-brand-primary-light text-white"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Tümü ({(userStats?.users ?? []).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setGmailOnlyFilter(true)}
                      className={`rounded-full px-3 py-1 font-bold transition ${
                        gmailOnlyFilter
                          ? "bg-brand-accent text-white"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Sadece Gmail ({userStats?.gmail_users ?? 0})
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {(userStats?.users ?? [])
                    .filter((u) =>
                      gmailOnlyFilter ? u.email.toLowerCase().endsWith("@gmail.com") : true,
                    )
                    .map((u) => (
                      <div
                        key={u.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-bold text-white">
                              {u.email}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                u.role === "admin"
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : "bg-white/10 text-slate-300"
                              }`}
                            >
                              {u.role}
                            </span>
                            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-teal-200">
                              {u.preferred_locale}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">
                            {u.full_name ? `${u.full_name} • ` : ""}
                            Kayıt: {new Date(u.created_at).toLocaleString("tr-TR")}
                          </p>
                        </div>

                        <div className="shrink-0 text-start sm:text-end">
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-200">
                            {u.login_count} giriş
                          </span>
                          <p className="mt-1 text-[11px] text-slate-400">
                            Son giriş:{" "}
                            {u.last_sign_in_at
                              ? new Date(u.last_sign_in_at).toLocaleString("tr-TR")
                              : "Henüz yok"}
                          </p>
                        </div>
                      </div>
                    ))}
                  {(userStats?.users ?? []).length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">
                      Henüz kayıtlı kullanıcı bulunamadı.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: MANAS AIRPORT (FRU) TRANSFERS */}
          {tab === "transfers" && (
            <div className="mt-6 space-y-4">
              <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
                <div>
                  <h2 className="text-lg font-black text-white">
                    Manas Havalimanı (FRU) Karşılama &amp; Otel Transferleri ({transfers.length})
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">
                    Turist uçmadan önce saatini ve otelini girer; buradan şoför, plaka ve araç fotoğrafı
                    ekleyip tek tıkla WhatsApp&apos;tan onay gönderebilirsiniz.
                  </p>
                </div>
                <Link
                  href="/tr/airport-transfer"
                  className="rounded-full border border-sky-400/35 bg-sky-500/15 px-4 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
                >
                  Transfer Sayfasını Aç →
                </Link>
              </div>

              {transfersError && (
                <div className="rounded-2xl border border-amber-400/35 bg-amber-500/15 p-4 text-xs text-amber-200">
                  <p className="font-bold">
                    Tablo henüz Supabase&apos;de oluşturulmadı ({transfersError}).
                  </p>
                  <p className="mt-1 text-amber-100/90">
                    Supabase SQL Editor&apos;de{" "}
                    <code>packages/db/supabase/migrations/20261210000008_airport_transfers.sql</code>{" "}
                    dosyasını 1 kez çalıştırıp Yenile&apos;ye basın.
                  </p>
                </div>
              )}

              {!transfersError && transfers.length === 0 && (
                <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-400">
                  Henüz bekleyen Manas Havalimanı transfer talebi yok (0).
                </div>
              )}

              {transfers.map((trf) => (
                <div
                  key={trf.id}
                  className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-black text-sky-300">
                        {trf.booking_ref}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          trf.status === "confirmed"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-amber-500/20 text-amber-200"
                        }`}
                      >
                        {trf.status === "confirmed" ? "Onaylandı ✅" : "Araç Bekliyor"}
                      </span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-slate-200">
                        ✈️ {trf.flight_number} • {trf.arrival_datetime.slice(0, 16).replace("T", " ")}
                      </span>
                      <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-[10px] font-bold text-teal-200">
                        ${trf.estimated_price_usd} ({trf.vehicle_class})
                      </span>
                    </div>

                    <h3 className="text-base font-black text-white">
                      {trf.traveler_name} — {trf.contact_phone}
                    </h3>
                    <p className="text-xs text-slate-300">
                      🏨 <strong>{trf.hotel_name_address}</strong> • {trf.passengers_count} kişi,{" "}
                      {trf.luggage_count} valiz
                    </p>
                    {trf.notes && <p className="text-xs text-slate-400">Not: {trf.notes}</p>}

                    {trf.assigned_car_plate && (
                      <div className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-200">
                        <span>🚗 {trf.assigned_car_brand}</span>
                        <span className="font-mono font-black text-white">
                          [{trf.assigned_car_plate}]
                        </span>
                        <span>• {trf.assigned_driver_name} ({trf.assigned_driver_phone})</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openAssignTransferModal(trf)}
                      className="rounded-full bg-brand-accent px-4 py-2 text-xs font-black text-white hover:bg-brand-accent-dark"
                    >
                      {trf.status === "confirmed" ? "Aracı Düzenle" : "Araç, Plaka & Fotoğraf Ata"}
                    </button>
                    {trf.status === "confirmed" && (
                      <a
                        href={buildTouristWhatsAppUrl(trf)}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-[#19B22E] px-4 py-2 text-xs font-black text-white hover:bg-[#159926]"
                      >
                        Turiste WhatsApp Gönder
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteTransfer(trf.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Sil
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 2: BORDER PERMITS QUEUE */}
          {tab === "permits" && (
            <div className="mt-8 space-y-4">
              {permits.length === 0 && (
                <div className="glass-panel rounded-3xl p-8 text-center text-xs text-slate-400">
                  Henüz canlı sınır izni başvurusu yok (0). Turistler başvuru yaptığında burada anlık görünür.
                </div>
              )}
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

              {drivers.length === 0 && (
                <div className="glass-panel rounded-3xl p-8 text-center text-xs text-slate-400">
                  Henüz doğrulanmış 4x4 şoför kaydı yok (0). Başvurular sekmesinden onaylayabilir veya yukarıdan ekleyebilirsiniz.
                </div>
              )}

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

              {payouts.length === 0 && (
                <div className="glass-panel rounded-3xl p-8 text-center text-xs text-slate-400">
                  Henüz tamamlanmış canlı ödeme veya MBank hakediş kaydı yok (0).
                </div>
              )}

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

          {/* PARTNERS / SUPPLIER APPLICATIONS TAB */}
          {tab === "companies" && <><ServiceWorkspace admin locale="tr" /><AdminTourMarketplaceTab /></>}

          {tab === "ai" && <AdminAiControlTab />}

          {tab === "partners" && (
            <div className="mt-6 space-y-4">
              <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
                <div>
                  <h2 className="text-lg font-black text-white">
                    Tedarikçi Başvuruları (4x4 Şoför &amp; Yurt Kampı)
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">
                    <code className="text-teal-300">/ky/partner</code> ve{" "}
                    <code className="text-teal-300">/ru/partner</code> üzerinden gelen tüm başvurular
                    RLS korumalı <code className="text-teal-300">supplier_applications</code>{" "}
                    tablosunda tutulur.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {applications.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleClearAllApplications()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Tümünü Sıfırla ({applications.length})
                    </button>
                  )}
                  <Link
                    href="/tr/partner"
                    className="rounded-full border border-teal-400/35 bg-teal-500/15 px-4 py-2 text-xs font-bold text-teal-200 hover:bg-teal-500/25"
                  >
                    Başvuru Sayfasını Aç →
                  </Link>
                </div>
              </div>

              {applicationsError && (
                <div className="rounded-2xl border border-amber-400/35 bg-amber-500/15 p-4 text-xs text-amber-200">
                  <p className="font-bold">
                    Tablo henüz Supabase&apos;de oluşturulmadı ({applicationsError}).
                  </p>
                  <p className="mt-1 text-amber-100/90">
                    Supabase SQL Editor&apos;de{" "}
                    <code>packages/db/supabase/migrations/20261205000007_supplier_applications.sql</code>{" "}
                    dosyasını 1 kez çalıştırıp Yenile&apos;ye basın.
                  </p>
                </div>
              )}

              {!applicationsError && applications.length === 0 && (
                <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-400">
                  Henüz bekleyen şoför veya yurt kampı başvurusu yok.
                </div>
              )}

              {applications.map((app) => (
                <div
                  key={app.id}
                  className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-teal-300">
                        {app.role === "driver_4x4" ? "🚙 4x4 Şoför" : "⛺ Yurt Sahibi"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          app.status === "approved"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : app.status === "rejected"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {app.status === "approved"
                          ? "Onaylandı"
                          : app.status === "rejected"
                            ? "Reddedildi"
                            : "İncelemede"}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {app.region} • {app.locale.toUpperCase()}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-black text-white">{app.full_name}</h3>
                    <p className="mt-0.5 text-xs text-slate-300">
                      {app.phone} {app.asset_name ? `• ${app.asset_name}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`https://wa.me/${app.phone.replace(/[^\d]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleUpdateApplicationStatus(app.id, "approved")}
                      className="rounded-full bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      Onayla
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleUpdateApplicationStatus(app.id, "rejected")}
                      className="rounded-full bg-rose-600/80 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-500"
                    >
                      Reddet
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteApplication(app.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Sil
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* REVIEWS MODERATION TAB */}
          {tab === "reviews" && (
            <div className="mt-6 space-y-4">
              <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
                <div>
                  <h2 className="text-lg font-black text-white">
                    Kullanıcı Yorumları &amp; Puan Moderasyonu ({reviews.length})
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">
                    Giriş yapan turistlerin uygulama ve destinasyon yorumlarını buradan izleyebilir,
                    uygunsuz/spam yorumları tek tıkla silebilirsiniz.
                  </p>
                </div>
                {reviews.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearAllReviews()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Tümünü Sıfırla ({reviews.length})
                  </button>
                )}
              </div>

              {reviews.length === 0 ? (
                <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-400">
                  Henüz yayınlanmış turist yorumu yok.
                </div>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="glass-panel flex flex-wrap items-start justify-between gap-4 rounded-2xl p-5"
                  >
                    <div className="max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-black text-amber-400">
                          {"★".repeat(rev.rating)}
                          {"☆".repeat(Math.max(0, 5 - rev.rating))}
                        </span>
                        <span className="font-bold text-white">{rev.author_name}</span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-teal-200">
                          {rev.target_type}: {rev.target_slug}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {rev.locale.toUpperCase()} • {rev.created_at.slice(0, 10)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-200">{rev.comment}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDeleteReview(rev.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Sil
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Assign Airport Transfer Vehicle Modal */}
      {assigningTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  Araç &amp; Şoför Ata ({assigningTransfer.booking_ref})
                </h3>
                <p className="text-xs text-slate-300">
                  ✈️ {assigningTransfer.flight_number} → {assigningTransfer.hotel_name_address}
                </p>
              </div>
              <button type="button" onClick={() => setAssigningTransfer(null)}>
                <X className="h-4 w-4 text-slate-300" />
              </button>
            </div>

            <form onSubmit={handleConfirmTransfer} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Şoför Adı Soyadı"
                  value={assignDriverName}
                  onChange={(e) => setAssignDriverName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none"
                />
                <input
                  type="tel"
                  required
                  placeholder="Şoför Telefon (+996...)"
                  value={assignDriverPhone}
                  onChange={(e) => setAssignDriverPhone(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Araç Marka & Renk (ör. Toyota Camry Beyaz)"
                  value={assignCarBrand}
                  onChange={(e) => setAssignCarBrand(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Plaka (ör. 01 KG 555 ABC)"
                  value={assignCarPlate}
                  onChange={(e) => setAssignCarPlate(e.target.value.toUpperCase())}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-mono font-bold text-white uppercase outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-300">
                  Araç Fotoğrafı Yükle (veya aşağıya link yapıştır)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setAssignCarPhotoFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-slate-200"
                />
                <input
                  type="url"
                  placeholder="Veya araç fotoğraf linki (https://...)"
                  value={assignCarPhotoUrl}
                  onChange={(e) => setAssignCarPhotoUrl(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none"
                />
              </div>

              <textarea
                rows={2}
                placeholder="Karşılama notu (ör. Çıkış kapısında isim tabelasıyla bekleyecek)"
                value={assignNote}
                onChange={(e) => setAssignNote(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-white outline-none"
              />

              <button
                type="submit"
                disabled={savingTransfer}
                className="w-full rounded-full bg-[#19B22E] py-3 font-black text-white hover:bg-[#159926] disabled:opacity-60"
              >
                {savingTransfer ? "Kaydediliyor..." : "Onayla & Araç Bilgilerini Kaydet ✅"}
              </button>
            </form>
          </div>
        </div>
      )}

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
