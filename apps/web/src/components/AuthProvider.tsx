"use client";

import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  Building2,
  Compass,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Phone,
  Sparkles,
  User as UserIcon,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";

export type AuthAccountRole = "traveler" | "tour_company";

const ROLE_MODAL_LABELS: Record<
  SupportedLocale,
  {
    chooseTitle: string;
    chooseSubtitle: string;
    travelerTitle: string;
    travelerDesc: string;
    companyTitle: string;
    companyDesc: string;
    changeRole: string;
    selectedTraveler: string;
    selectedCompany: string;
  }
> = {
  tr: {
    chooseTitle: "Nasıl devam etmek istiyorsun?",
    chooseSubtitle: "Önce hesap türünü seç, sonra 10 saniyede giriş yap.",
    travelerTitle: "Gezgin / Turist",
    travelerDesc: "Turlar, oteller, boz üy ve taksi ilanlarını keşfet, kişi sayısını seç.",
    companyTitle: "İşletme Sahibi (Tur / Otel / Boz Üy / Taksi)",
    companyDesc: "İşletme hesabı aç, kendi fiyatınla tur, otel, yurt veya taksi yayınla.",
    changeRole: "Değiştir",
    selectedTraveler: "Gezgin Hesabı",
    selectedCompany: "İşletme Hesabı",
  },
  en: {
    chooseTitle: "How would you like to continue?",
    chooseSubtitle: "Choose your account type first, then sign in in 10 seconds.",
    travelerTitle: "Traveler / Tourist",
    travelerDesc: "Explore tours, hotels, yurt camps & taxis posted by verified locals.",
    companyTitle: "Business Owner (Tour / Hotel / Yurt / Taxi)",
    companyDesc: "Open a business account, set your own prices & publish listings.",
    changeRole: "Change",
    selectedTraveler: "Traveler Account",
    selectedCompany: "Business Account",
  },
  ru: {
    chooseTitle: "Как вы хотите продолжить?",
    chooseSubtitle: "Сначала выберите тип аккаунта, затем войдите за 10 секунд.",
    travelerTitle: "Путешественник / Турист",
    travelerDesc: "Листайте туры, отели, юрты и такси от проверенных компаний.",
    companyTitle: "Бизнес (Тур / Отель / Боз үй / Такси)",
    companyDesc: "Откройте бизнес-аккаунт и публикуйте услуги со своими ценами.",
    changeRole: "Изменить",
    selectedTraveler: "Аккаунт туриста",
    selectedCompany: "Бизнес-аккаунт",
  },
  ky: {
    chooseTitle: "Кантип улантасыз?",
    chooseSubtitle: "Алгач аккаунт түрүн тандап, анан кириңиз.",
    travelerTitle: "Саякатчы / Турист",
    travelerDesc: "Тур, мейманкана, боз үй жана такси жарыяларын тандаңыз.",
    companyTitle: "Ишкер (Тур / Отель / Боз үй / Такси)",
    companyDesc: "Ишкер аккаунтун ачып, өз бааңыз менен кызмат жарыялаңыз.",
    changeRole: "Өзгөртүү",
    selectedTraveler: "Турист аккаунту",
    selectedCompany: "Ишкер аккаунту",
  },
  ar: {
    chooseTitle: "كيف تريد المتابعة؟",
    chooseSubtitle: "اختر نوع الحساب أولاً ثم سجل الدخول في 10 ثوانٍ.",
    travelerTitle: "مسافر / سائح",
    travelerDesc: "تصفح الجولات، الفنادق، الخيام وسيارات الأجرة بأسعار أصحابها.",
    companyTitle: "صاحب عمل (جولات / فندق / خيام / تاكسي)",
    companyDesc: "افتح حساب عمل وانشر خدماتك بأسعارك الخاصة.",
    changeRole: "تغيير",
    selectedTraveler: "حساب مسافر",
    selectedCompany: "حساب عمل",
  },
  ko: {
    chooseTitle: "어떻게 계속하시겠습니까?",
    chooseSubtitle: "먼저 계정 유형을 선택한 후 10초 만에 로그인하세요.",
    travelerTitle: "여행자 / 관광객",
    travelerDesc: "현지 업체가 올린 투어, 호텔, 유르트, 택시를 둘러보고 예약하세요.",
    companyTitle: "비즈니스 (투어 / 호텔 / 유르트 / 택시)",
    companyDesc: "비즈니스 계정을 열고 직접 가격을 설정해 상품을 게시하세요.",
    changeRole: "변경",
    selectedTraveler: "여행자 계정",
    selectedCompany: "비즈니스 계정",
  },
};

interface AuthContextValue {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  openAuthModal: (defaultMode?: "signin" | "signup", defaultRole?: AuthAccountRole) => void;
  closeAuthModal: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
      />
    </svg>
  );
}

export function AuthProvider({
  locale,
  children,
}: {
  locale: SupportedLocale;
  children: React.ReactNode;
}) {
  const dict = getDictionary(locale);
  const roleCopy = ROLE_MODAL_LABELS[locale] ?? ROLE_MODAL_LABELS.en;
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<AuthAccountRole | null>(null);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [authTab, setAuthTab] = useState<"magic" | "email" | "phone">("magic");

  // Email & 6-Digit Email OTP auth fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailOtpCode, setEmailOtpCode] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);

  // Phone SMS OTP fields
  const [phone, setPhone] = useState("+996");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    async function syncUserRole(currentUser: User | null) {
      if (!currentUser || !supabase) {
        setIsAdmin(false);
        return;
      }
      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .maybeSingle();

      if (!error && data?.role === "admin") {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }
    }

    // Surface OAuth callback errors (e.g., Google "access_denied" if app is in Testing mode)
    if (typeof window !== "undefined") {
      const search = new URLSearchParams(window.location.search);
      const oauthErr = search.get("error_description") ?? search.get("error");
      if (oauthErr) {
        setErrorMsg(oauthErr.replace(/\+/g, " "));
        setModalOpen(true);
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      const nextUser = data.session?.user ?? null;
      setUser(nextUser);
      setLoading(false);
      void syncUserRole(nextUser);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setLoading(false);
      void syncUserRole(nextUser);

      if (event === "SIGNED_IN" && nextUser) {
        const w = typeof window !== "undefined" ? window.innerWidth : 1280;
        const deviceType = w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop";
        void supabase
          .rpc("record_user_login", { p_locale: locale, p_device_type: deviceType })
          .then(() => undefined);

        if (typeof window !== "undefined") {
          const pendingRole = window.localStorage.getItem("sapargo_auth_role");
          if (pendingRole === "tour_company") {
            window.localStorage.removeItem("sapargo_auth_role");
            if (!window.location.pathname.includes("/company")) {
              router.push(`/${locale}/company`);
            }
          }
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [locale]);

  async function handleGoogleSignIn() {
    setErrorMsg(null);
    setInfoMsg(null);
    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setErrorMsg("Supabase environment variables are not configured.");
      return;
    }

    setOauthLoading("google");
    try {
      const targetPath = selectedRole === "tour_company" ? `/${locale}/company` : `/${locale}`;
      if (typeof window !== "undefined" && selectedRole) {
        window.localStorage.setItem("sapargo_auth_role", selectedRole);
      }
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}${targetPath}` : targetPath;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) {
        setErrorMsg(error.message);
      }
    } finally {
      setOauthLoading(null);
    }
  }

  function applyEmailDomain(domain: string) {
    const trimmed = email.trim();
    const localPart = trimmed.includes("@") ? trimmed.split("@")[0]! : trimmed;
    setEmail(`${localPart}@${domain}`);
  }

  async function handleMagicLinkSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setErrorMsg("Supabase environment variables are not configured.");
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address (e.g. name@icloud.com or name@yandex.ru).");
      return;
    }

    setSubmitting(true);
    try {
      if (!emailOtpSent) {
        const targetPath = selectedRole === "tour_company" ? `/${locale}/company` : `/${locale}`;
        if (typeof window !== "undefined" && selectedRole) {
          window.localStorage.setItem("sapargo_auth_role", selectedRole);
        }
        const emailRedirectTo =
          typeof window !== "undefined" ? `${window.location.origin}${targetPath}` : targetPath;
        const { error } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: {
            emailRedirectTo,
            shouldCreateUser: true,
            data: { preferred_locale: locale },
          },
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setEmailOtpSent(true);
          setInfoMsg(dict.auth.magicSentHint);
        }
      } else {
        const { error } = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: emailOtpCode.trim(),
          type: "email",
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setModalOpen(false);
          setEmailOtpCode("");
          setEmailOtpSent(false);
          if (selectedRole === "tour_company") {
            router.push(`/${locale}/company`);
          }
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setErrorMsg("Supabase environment variables are not configured.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setModalOpen(false);
          setPassword("");
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              preferred_locale: locale,
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
        } else if (data.session) {
          setModalOpen(false);
          setPassword("");
        } else {
          setInfoMsg(dict.auth.checkEmailHint);
          setMode("signin");
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePhoneSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setErrorMsg("Supabase environment variables are not configured.");
      return;
    }

    const normalizedPhone = phone.replace(/[\s()-]/g, "");
    if (!normalizedPhone.startsWith("+") || normalizedPhone.length < 10) {
      setErrorMsg("Enter a valid international number (e.g. +996700123456)");
      return;
    }

    setSubmitting(true);
    try {
      if (!otpSent) {
        const { error } = await supabase.auth.signInWithOtp({
          phone: normalizedPhone,
          options: {
            data: { preferred_locale: locale },
          },
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setOtpSent(true);
          setInfoMsg(dict.auth.otpSentHint);
        }
      } else {
        const { error } = await supabase.auth.verifyOtp({
          phone: normalizedPhone,
          token: otpCode.trim(),
          type: "sms",
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setModalOpen(false);
          setOtpCode("");
          setOtpSent(false);
          if (selectedRole === "tour_company") {
            router.push(`/${locale}/company`);
          }
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin,
      loading,
      openAuthModal: (defaultMode = "signin", defaultRole?: AuthAccountRole) => {
        setMode(defaultMode);
        setSelectedRole(defaultRole ?? null);
        setErrorMsg(null);
        setInfoMsg(null);
        setOtpSent(false);
        setOtpCode("");
        setEmailOtpSent(false);
        setEmailOtpCode("");
        setModalOpen(true);
      },
      closeAuthModal: () => setModalOpen(false),
      signOut: async () => {
        const supabase = getWebSupabaseClient();
        if (supabase) await supabase.auth.signOut();
      },
    }),
    [user, isAdmin, loading],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="glass-panel max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[28px] p-6 text-start">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white">
                  {!selectedRole
                    ? roleCopy.chooseTitle
                    : mode === "signin"
                      ? dict.auth.signInTitle
                      : dict.auth.signUpTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {!selectedRole ? roleCopy.chooseSubtitle : dict.auth.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!selectedRole ? (
              /* Step 1: Upwork-style 2-Role Account Picker (Traveler vs Tour Company) */
              <div className="mt-5 grid gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("traveler");
                    if (typeof window !== "undefined") {
                      window.localStorage.setItem("sapargo_auth_role", "traveler");
                    }
                  }}
                  className="group flex items-start gap-3.5 rounded-2xl border border-white/15 bg-white/[0.04] p-4 text-start transition hover:border-sky-400/60 hover:bg-sky-500/10"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/30">
                    <Compass className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-white group-hover:text-sky-200">
                      {roleCopy.travelerTitle}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {roleCopy.travelerDesc}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("tour_company");
                    if (typeof window !== "undefined") {
                      window.localStorage.setItem("sapargo_auth_role", "tour_company");
                    }
                  }}
                  className="group flex items-start gap-3.5 rounded-2xl border border-orange-400/35 bg-orange-500/10 p-4 text-start transition hover:border-brand-accent hover:bg-orange-500/20"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500/25 text-orange-300 ring-1 ring-orange-400/40">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-white group-hover:text-orange-200">
                      {roleCopy.companyTitle}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {roleCopy.companyDesc}
                    </p>
                  </div>
                </button>
              </div>
            ) : (
              <>
                {/* Selected Role Pill + Switch Back */}
                <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/12 bg-white/[0.05] px-3.5 py-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                    {selectedRole === "tour_company" ? (
                      <Building2 className="h-4 w-4 text-orange-300" />
                    ) : (
                      <Compass className="h-4 w-4 text-sky-300" />
                    )}
                    {selectedRole === "tour_company"
                      ? roleCopy.selectedCompany
                      : roleCopy.selectedTraveler}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole(null);
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-300 hover:text-white"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    {roleCopy.changeRole}
                  </button>
                </div>

                {/* Quick 1-Tap Google OAuth Button */}
                <div className="mt-4">
                  <button
                    type="button"
                    disabled={oauthLoading !== null}
                    onClick={() => void handleGoogleSignIn()}
                    className="flex w-full items-center justify-center gap-2.5 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-md transition hover:bg-slate-100 disabled:opacity-60"
                  >
                    <GoogleIcon />
                    {oauthLoading === "google" ? "..." : dict.auth.continueWithGoogle}
                  </button>
                </div>

            {/* Divider */}
            <div className="my-4 flex items-center gap-3 text-[11px] text-slate-400">
              <span className="h-px flex-1 bg-white/15" />
              <span>{dict.auth.orDivider}</span>
              <span className="h-px flex-1 bg-white/15" />
            </div>

            {/* Method Switcher: Instant Magic Link (iCloud / Yandex / Mail.ru) | Password | Phone */}
            <div className="grid grid-cols-3 gap-1 rounded-full border border-white/15 bg-white/[0.06] p-1 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("magic");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-full py-2 transition ${
                  authTab === "magic"
                    ? "bg-brand-primary-light text-white shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                <span className="truncate">{dict.auth.tabMagic}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("email");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-full py-2 transition ${
                  authTab === "email"
                    ? "bg-brand-primary-light text-white shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Mail className="h-3 w-3 shrink-0" />
                <span className="truncate">{dict.auth.tabEmail}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("phone");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-full py-2 transition ${
                  authTab === "phone"
                    ? "bg-brand-primary-light text-white shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Phone className="h-3 w-3 shrink-0" />
                <span className="truncate">{dict.auth.tabPhone}</span>
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 rounded-xl border border-red-400/35 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="mt-4 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
                {infoMsg}
              </div>
            )}

            {authTab === "magic" ? (
              <form onSubmit={handleMagicLinkSubmit} className="mt-4 space-y-3">
                <p className="text-[11px] leading-relaxed text-slate-300">
                  {dict.auth.magicSubtitle}
                </p>

                <label className="block text-xs">
                  <span className="mb-1 flex items-center gap-1.5 text-slate-300">
                    <Mail className="h-3.5 w-3.5 text-teal-300" />
                    {dict.auth.email}
                  </span>
                  <input
                    type="email"
                    required
                    disabled={emailOtpSent}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@icloud.com"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-brand-accent disabled:opacity-60"
                  />
                </label>

                {!emailOtpSent && (
                  <div className="flex flex-wrap gap-1.5">
                    {["icloud.com", "yandex.ru", "yandex.com", "mail.ru", "gmail.com"].map(
                      (domain) => (
                        <button
                          key={domain}
                          type="button"
                          onClick={() => applyEmailDomain(domain)}
                          className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-teal-200 transition hover:border-teal-300/50 hover:bg-teal-500/15"
                        >
                          @{domain}
                        </button>
                      ),
                    )}
                  </div>
                )}

                {emailOtpSent && (
                  <label className="block text-xs">
                    <span className="mb-1 flex items-center gap-1.5 text-slate-300">
                      <KeyRound className="h-3.5 w-3.5 text-orange-300" />
                      {dict.auth.emailOtpLabel}
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      maxLength={8}
                      value={emailOtpCode}
                      onChange={(e) => setEmailOtpCode(e.target.value)}
                      placeholder="123456"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-mono text-base tracking-[0.35em] text-white outline-none focus:border-brand-accent"
                    />
                  </label>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-accent py-3 text-sm font-bold text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark disabled:opacity-60"
                >
                  <KeyRound className="h-4 w-4" />
                  {submitting
                    ? "..."
                    : emailOtpSent
                      ? dict.auth.verifyAndSignIn
                      : dict.auth.sendMagicLink}
                </button>

                {emailOtpSent && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setEmailOtpSent(false);
                        setEmailOtpCode("");
                        setErrorMsg(null);
                        setInfoMsg(null);
                      }}
                      className="text-xs font-semibold text-teal-200 hover:underline"
                    >
                      {dict.auth.changeEmail}
                    </button>
                  </div>
                )}
              </form>
            ) : authTab === "email" ? (
              <>
                <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3">
                  {mode === "signup" && (
                    <label className="block text-xs">
                      <span className="mb-1 flex items-center gap-1.5 text-slate-300">
                        <UserIcon className="h-3.5 w-3.5 text-teal-300" />
                        {dict.auth.fullName}
                      </span>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Atai / Aigerim"
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-brand-accent"
                      />
                    </label>
                  )}

                  <label className="block text-xs">
                    <span className="mb-1 flex items-center gap-1.5 text-slate-300">
                      <Mail className="h-3.5 w-3.5 text-teal-300" />
                      {dict.auth.email}
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="traveler@gmail.com"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-brand-accent"
                    />
                  </label>

                  <label className="block text-xs">
                    <span className="mb-1 flex items-center gap-1.5 text-slate-300">
                      <Lock className="h-3.5 w-3.5 text-teal-300" />
                      {dict.auth.password}
                    </span>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-brand-accent"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-accent py-3 text-sm font-bold text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark disabled:opacity-60"
                  >
                    <LogIn className="h-4 w-4" />
                    {submitting
                      ? "..."
                      : mode === "signin"
                        ? dict.auth.signInButton
                        : dict.auth.signUpButton}
                  </button>
                </form>

                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === "signin" ? "signup" : "signin");
                      setErrorMsg(null);
                    }}
                    className="text-xs font-semibold text-teal-200 hover:underline"
                  >
                    {mode === "signin" ? dict.auth.switchToSignUp : dict.auth.switchToSignIn}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handlePhoneSubmit} className="mt-4 space-y-3">
                <label className="block text-xs">
                  <span className="mb-1 flex items-center gap-1.5 text-slate-300">
                    <Phone className="h-3.5 w-3.5 text-teal-300" />
                    {dict.auth.phoneLabel}
                  </span>
                  <input
                    type="tel"
                    required
                    disabled={otpSent}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+996 700 123 456"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-brand-accent disabled:opacity-60"
                  />
                </label>

                {otpSent && (
                  <label className="block text-xs">
                    <span className="mb-1 flex items-center gap-1.5 text-slate-300">
                      <KeyRound className="h-3.5 w-3.5 text-orange-300" />
                      {dict.auth.otpLabel}
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-mono text-base tracking-[0.35em] text-white outline-none focus:border-brand-accent"
                    />
                  </label>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-accent py-3 text-sm font-bold text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark disabled:opacity-60"
                >
                  <Phone className="h-4 w-4" />
                  {submitting
                    ? "..."
                    : otpSent
                      ? dict.auth.verifyAndSignIn
                      : dict.auth.sendSmsCode}
                </button>

                {otpSent && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpCode("");
                        setInfoMsg(null);
                      }}
                      className="text-xs font-semibold text-teal-200 hover:underline"
                    >
                      {dict.auth.changePhone}
                    </button>
                  </div>
                )}
              </form>
            )}
              </>
            )}
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
