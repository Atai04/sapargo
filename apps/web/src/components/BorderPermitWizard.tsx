"use client";

import {
  getDictionary,
  localizeRegion,
  pickLocalizedField,
  type SupportedLocale,
} from "@sapargo/i18n";
import {
  BORDER_PERMIT_ZONES,
  BorderPermitRequestCreateSchema,
  calculateBorderPermitQuote,
  type BorderPermitZoneCode,
} from "@sapargo/shared";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileCheck2,
  Lock,
  LogIn,
  MessageCircle,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";
import { BorderPermitGuideCard } from "./BorderPermitGuideCard";

interface BorderPermitWizardProps {
  locale: SupportedLocale;
}

interface SubmittedPermit {
  id: string;
  reference: string;
  zoneName: string;
  travelersCount: number;
  entryDate: string;
  exitDate: string;
  totalUsd: number;
  savedToDb: boolean;
  uploadedFileName: string | null;
  providerPaymentId: string;
}

export function BorderPermitWizard({ locale }: BorderPermitWizardProps) {
  const dict = getDictionary(locale);
  const { user, openAuthModal } = useAuth();

  const [permitMode, setPermitMode] = useState<"concierge" | "diy">("concierge");
  const [selectedCode, setSelectedCode] = useState<BorderPermitZoneCode>("NARYN_KELSUU");
  const [travelersCount, setTravelersCount] = useState(2);
  const [entryDate, setEntryDate] = useState("2026-07-15");
  const [exitDate, setExitDate] = useState("2026-07-22");
  const [fullName, setFullName] = useState("");
  const [nationality, setNationality] = useState("Turkey");
  const [passportNo, setPassportNo] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("1994-05-12");
  const [passportFile, setPassportFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedPermit | null>(null);

  const selectedZone =
    BORDER_PERMIT_ZONES.find((z) => z.code === selectedCode) ?? BORDER_PERMIT_ZONES[0]!;

  const quote = calculateBorderPermitQuote({
    travelersCount,
    agencyCostPerTravelerUsd: selectedZone.agencyCostUsd,
    serviceFeePerTravelerUsd: selectedZone.serviceFeeUsd,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const validation = BorderPermitRequestCreateSchema.safeParse({
      zoneCode: selectedCode,
      entryDate,
      exitDate,
      travelers: [
        {
          fullName: fullName.trim(),
          nationality: nationality.trim(),
          passportNumber: passportNo.trim(),
          dateOfBirth,
        },
      ],
      passportStoragePaths: [],
    });

    if (!validation.success) {
      setErrorMsg(validation.error.issues[0]?.message ?? "Please check form inputs.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getWebSupabaseClient();
      let permitId: string = crypto.randomUUID();
      let savedToDb = false;
      const uploadedPaths: string[] = [];

      // 1. If authenticated with live Supabase, upload passport to private bucket & insert DB record
      if (supabase && user) {
        if (passportFile) {
          const safeExt = passportFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
          const storagePath = `${user.id}/${permitId}/passport.${safeExt}`;
          const uploadRes = await supabase.storage
            .from("passports")
            .upload(storagePath, passportFile, { upsert: true });

          if (!uploadRes.error) {
            uploadedPaths.push(storagePath);
          }
        }

        const insertRes = await supabase
          .from("border_permit_requests")
          .insert({
            id: permitId,
            user_id: user.id,
            zone_code: selectedCode,
            entry_date: entryDate,
            exit_date: exitDate,
            travelers_count: travelersCount,
            travelers_data: [
              {
                fullName: fullName.trim(),
                nationality: nationality.trim(),
                passportNumber: passportNo.trim(),
                dateOfBirth,
              },
            ],
            passport_storage_paths: uploadedPaths,
            status: "draft",
            total_amount_usd: quote.totalAmountUsd,
            agency_cost_usd: quote.totalAgencyCostUsd,
          })
          .select("id")
          .single();

        if (insertRes.error) {
          throw new Error(insertRes.error.message);
        }
        permitId = insertRes.data.id;
        savedToDb = true;
      }

      // 2. Create checkout session via server-side Payment Adapter API
      const checkoutRes = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: permitId,
          userId: user?.id ?? "guest-sandbox",
          entityType: "border_permit",
          amountUsd: quote.totalAmountUsd,
          platformFeeUsd: quote.netServiceFeeUsd,
          description: `${selectedZone.nameI18n.en} (${travelersCount} travelers)`,
          locale,
          customerEmail: user?.email ?? undefined,
        }),
      });

      const checkoutData = (await checkoutRes.json()) as {
        ok?: boolean;
        session?: {
          provider: "sandbox" | "freedompay" | "stripe" | "revenuecat";
          providerPaymentId: string;
          checkoutUrl: string;
        };
        error?: string;
      };

      if (!checkoutRes.ok || !checkoutData.session) {
        throw new Error(checkoutData.error ?? "Payment checkout failed");
      }

      // Live gateway (FreedomPay KG / Stripe): redirect straight to hosted PCI-DSS checkout
      if (checkoutData.session.provider !== "sandbox" && checkoutData.session.checkoutUrl) {
        window.location.href = checkoutData.session.checkoutUrl;
        return;
      }

      // 3. Sandbox mode only: confirm payment in DB via secure RPC
      if (supabase && user && savedToDb) {
        await supabase.rpc("confirm_sandbox_payment", {
          p_entity_type: "border_permit",
          p_entity_id: permitId,
          p_provider_payment_id: checkoutData.session.providerPaymentId,
          p_amount_usd: quote.totalAmountUsd,
          p_platform_fee_usd: quote.netServiceFeeUsd,
        });
      }

      setSubmitted({
        id: permitId,
        reference: `SPG-${selectedZone.code.slice(0, 3)}-${permitId.slice(0, 4).toUpperCase()}`,
        zoneName: pickLocalizedField(selectedZone.nameI18n, locale),
        travelersCount,
        entryDate,
        exitDate,
        totalUsd: quote.totalAmountUsd,
        savedToDb,
        uploadedFileName: passportFile?.name ?? null,
        providerPaymentId: checkoutData.session.providerPaymentId,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not submit permit request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden pt-32 pb-20 lg:pt-28">
      <img
        src="/images/destinations/kel-suu-hero.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 blur-2xl"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060d18]/80 via-[#060d18]/85 to-[#060d18]" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 text-start sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold text-orange-300">
            <FileCheck2 className="h-3.5 w-3.5" />
            {dict.nav.borderPermit}
          </div>

          {!user && (
            <button
              type="button"
              onClick={() => openAuthModal("signup")}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full border-teal-300/35 px-4 py-1.5 text-xs font-bold text-teal-200 transition hover:bg-white/20"
            >
              <LogIn className="h-3.5 w-3.5" />
              {dict.auth.signInTitle}
            </button>
          )}
        </div>

        <h1 className="mt-4 text-3xl font-black text-white sm:text-5xl">
          {dict.permit.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {dict.permit.subtitle}
        </p>

        {/* Always-Visible Transparent Official Portal Links + Required Documents Guide */}
        <div className="mt-6">
          <BorderPermitGuideCard
            locale={locale}
            zoneHint={selectedCode}
            hideInternalPermitLink
          />
        </div>

        {/* Dual Option Mode Switcher: SaparGo Concierge vs. Official DIY Portal + Plus Guide */}
        <div className="mt-6 inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border border-white/15 bg-white/[0.06] p-1.5 backdrop-blur-xl sm:rounded-full">
          <button
            type="button"
            onClick={() => setPermitMode("concierge")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              permitMode === "concierge"
                ? "bg-brand-accent text-white shadow-md shadow-brand-accent/30"
                : "text-slate-200 hover:bg-white/10"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {dict.permitDual.modeConcierge}
          </button>
          <button
            type="button"
            onClick={() => setPermitMode("diy")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              permitMode === "diy"
                ? "bg-teal-500 text-slate-950 shadow-md shadow-teal-500/30"
                : "text-slate-200 hover:bg-white/10"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            {dict.permitDual.modeDiy}
          </button>
        </div>

        {permitMode === "diy" ? (
          <div className="mt-8 space-y-6">
            <div className="glass-panel rounded-[28px] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  {dict.permitDual.plusBadge}
                </span>
                <div className="flex flex-wrap gap-2">
                  <a
                    href="https://portal.tunduk.kg"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 shadow-md transition hover:bg-emerald-400"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {dict.permitDual.officialPortalBtn}
                  </a>
                  <a
                    href="https://www.evisa.e-gov.kg"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-teal-300" />
                    {dict.permitDual.evisaPortalBtn}
                  </a>
                </div>
              </div>

              <h2 className="mt-4 text-2xl font-black text-white">
                {dict.permitDual.diyTitle}
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
                {dict.permitDual.diySubtitle}
              </p>

              <div className="mt-6 grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <h3 className="text-sm font-extrabold text-teal-200">
                    {dict.permitDual.step1Title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {dict.permitDual.step1Desc}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <h3 className="text-sm font-extrabold text-orange-200">
                    {dict.permitDual.step2Title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {dict.permitDual.step2Desc}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <h3 className="text-sm font-extrabold text-emerald-200">
                    {dict.permitDual.step3Title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {dict.permitDual.step3Desc}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-orange-400/30 bg-orange-500/10 p-5 sm:flex-row sm:items-center">
                <p className="text-xs leading-relaxed text-orange-100">
                  {dict.permitDual.plusTip}
                </p>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPermitMode("concierge")}
                    className="rounded-full bg-brand-accent px-4 py-2 text-xs font-bold text-white hover:bg-brand-accent-dark"
                  >
                    {dict.permitDual.modeConcierge}
                  </button>
                  <a
                    href={`https://wa.me/${process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/[^\d]/g, "") || "996709391777"}?text=${encodeURIComponent("SaparGo Border Permit Help")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
        ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Left: Clickable Border Zones */}
          <div className="space-y-3 lg:col-span-6">
            <h2 className="text-xs font-bold uppercase tracking-wider text-teal-200">
              1. {dict.permit.selectZone}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {BORDER_PERMIT_ZONES.map((zone) => {
                const isSelected = zone.code === selectedCode;
                const unitQuote = calculateBorderPermitQuote({
                  travelersCount: 1,
                  agencyCostPerTravelerUsd: zone.agencyCostUsd,
                  serviceFeePerTravelerUsd: zone.serviceFeeUsd,
                });

                return (
                  <button
                    key={zone.code}
                    type="button"
                    onClick={() => {
                      setSelectedCode(zone.code);
                      setSubmitted(null);
                    }}
                    className={`glass-panel flex flex-col justify-between rounded-3xl p-5 text-start transition-all ${
                      isSelected
                        ? "border-brand-accent ring-2 ring-brand-accent/60 bg-white/15 -translate-y-0.5"
                        : "hover:-translate-y-0.5 hover:border-white/30"
                    }`}
                  >
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                        {localizeRegion(zone.region, locale)} •{" "}
                        {pickLocalizedField(zone.processingDaysI18n, locale)}
                      </span>
                      <h3 className="mt-2 text-lg font-bold text-white">
                        {pickLocalizedField(zone.nameI18n, locale)}
                      </h3>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3">
                      <span className="text-xl font-black text-white">
                        ${unitQuote.pricePerTravelerUsd}
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          isSelected
                            ? "bg-brand-accent text-white"
                            : "bg-white/10 text-slate-200"
                        }`}
                      >
                        {isSelected ? "✓" : dict.hero.ctaPermit}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {!user && (
              <div className="rounded-2xl border border-teal-400/25 bg-teal-500/10 p-4 text-xs text-teal-100">
                <p>{dict.auth.signInRequired}</p>
              </div>
            )}
          </div>

          {/* Right: Multi-field Interactive Application & Encrypted Passport Upload */}
          <div className="glass-panel rounded-[28px] p-6 lg:col-span-6">
            {submitted ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    {dict.permit.status.paid}
                  </span>
                  {submitted.savedToDb && (
                    <span className="rounded-full border border-teal-300/30 bg-teal-500/15 px-3 py-1 text-[11px] font-bold text-teal-200">
                      {dict.sprint3.savedToDb}
                    </span>
                  )}
                </div>

                <h3 className="text-2xl font-black text-white">{submitted.reference}</h3>
                <p className="text-sm text-slate-300">{submitted.zoneName}</p>

                <div className="space-y-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-200">
                  <div className="flex justify-between">
                    <span className="text-slate-400">
                      {dict.sprint3.entryDate} / {dict.sprint3.exitDate}
                    </span>
                    <span className="font-bold">
                      {submitted.entryDate} → {submitted.exitDate}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{dict.sprint3.travelers}</span>
                    <span className="font-bold">{submitted.travelersCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Payment Ref</span>
                    <span className="font-mono text-[11px] text-teal-200">
                      {submitted.providerPaymentId}
                    </span>
                  </div>
                  {submitted.uploadedFileName && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Encrypted Passport</span>
                      <span className="font-bold text-emerald-300">
                        {submitted.uploadedFileName}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-white/10 pt-2 text-sm">
                    <span className="text-slate-300">Total Paid (Sandbox)</span>
                    <span className="font-black text-emerald-300">${submitted.totalUsd}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    href={`/${locale}/trips`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-brand-accent py-3 text-xs font-bold text-white shadow-lg shadow-brand-accent/30 hover:bg-brand-accent-dark"
                  >
                    {dict.sprint3.viewInMyTrips}
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSubmitted(null)}
                    className="rounded-full border border-white/20 bg-white/10 px-5 py-3 text-xs font-bold text-white transition hover:bg-white/20"
                  >
                    + New
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="border-b border-white/10 pb-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-orange-300">
                    2. {selectedZone.region}
                  </p>
                  <h3 className="mt-1 text-lg font-extrabold text-white">
                    {pickLocalizedField(selectedZone.nameI18n, locale)}
                  </h3>
                </div>

                {errorMsg && (
                  <div className="rounded-xl border border-red-400/35 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200">
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs">
                    <span className="mb-1 flex items-center gap-1 text-slate-300">
                      <Calendar className="h-3.5 w-3.5 text-teal-300" /> {dict.sprint3.entryDate}
                    </span>
                    <input
                      type="date"
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none focus:border-brand-accent"
                    />
                  </label>

                  <label className="block text-xs">
                    <span className="mb-1 flex items-center gap-1 text-slate-300">
                      <Calendar className="h-3.5 w-3.5 text-teal-300" /> {dict.sprint3.exitDate}
                    </span>
                    <input
                      type="date"
                      value={exitDate}
                      onChange={(e) => setExitDate(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none focus:border-brand-accent"
                    />
                  </label>
                </div>

                <div>
                  <span className="mb-1.5 flex items-center gap-1 text-xs text-slate-300">
                    <Users className="h-3.5 w-3.5 text-teal-300" /> {dict.sprint3.travelers}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setTravelersCount(n)}
                        className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                          travelersCount === n
                            ? "bg-brand-accent text-white"
                            : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs">
                    <span className="mb-1 block text-slate-300">{dict.auth.fullName}</span>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="John Doe"
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-brand-accent"
                    />
                  </label>

                  <label className="block text-xs">
                    <span className="mb-1 block text-slate-300">{dict.sprint3.nationality}</span>
                    <input
                      type="text"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2.5 text-xs text-white outline-none focus:border-brand-accent"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs">
                    <span className="mb-1 block text-slate-300">{dict.sprint3.passportNumber}</span>
                    <input
                      type="text"
                      value={passportNo}
                      onChange={(e) => setPassportNo(e.target.value)}
                      placeholder="AB1234567"
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-brand-accent"
                    />
                  </label>

                  <label className="block text-xs">
                    <span className="mb-1 block text-slate-300">{dict.sprint3.dateOfBirth}</span>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none focus:border-brand-accent"
                    />
                  </label>
                </div>

                {/* Private Passport Photo Upload */}
                <label className="block cursor-pointer rounded-2xl border border-dashed border-white/20 bg-white/[0.03] p-4 transition hover:border-teal-300/50 hover:bg-white/[0.06]">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-200">
                      <Upload className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-white">
                        {passportFile ? passportFile.name : dict.sprint3.passportUploadLabel}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {dict.sprint3.passportUploadHint}
                      </p>
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => setPassportFile(e.target.files?.[0] ?? null)}
                    className="sr-only"
                  />
                </label>

                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <div>
                    <p className="text-[11px] text-slate-400">
                      ${quote.pricePerTravelerUsd} × {travelersCount}
                    </p>
                    <p className="text-xl font-black text-white">${quote.totalAmountUsd}</p>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-full bg-brand-accent px-5 py-3 text-xs font-bold text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark disabled:opacity-60"
                  >
                    <CreditCard className="h-4 w-4" />
                    {submitting ? "..." : dict.sprint3.paySandboxButton}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
        )}

        <div className="mt-8 flex items-center gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-xs text-emerald-200 backdrop-blur-xl">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            KVKK / GDPR: Private Supabase storage (`passports` bucket) with 14-day automatic
            purge after permit approval.
          </span>
        </div>
      </div>
    </div>
  );
}
