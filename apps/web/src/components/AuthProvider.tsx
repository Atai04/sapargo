"use client";

import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import type { User } from "@supabase/supabase-js";
import { KeyRound, Lock, LogIn, Mail, Phone, User as UserIcon, X } from "lucide-react";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";

interface AuthContextValue {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  openAuthModal: (defaultMode?: "signin" | "signup") => void;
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

function AppleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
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
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [authTab, setAuthTab] = useState<"email" | "phone">("email");

  // Email auth fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Phone SMS OTP fields
  const [phone, setPhone] = useState("+996");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "apple" | null>(null);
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
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [locale]);

  async function handleOAuthSignIn(provider: "google" | "apple") {
    setErrorMsg(null);
    setInfoMsg(null);
    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setErrorMsg("Supabase environment variables are not configured.");
      return;
    }

    setOauthLoading(provider);
    try {
      const redirectTo =
        typeof window !== "undefined" ? window.location.href : `/${locale}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      });
      if (error) {
        setErrorMsg(error.message);
      }
    } finally {
      setOauthLoading(null);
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
      openAuthModal: (defaultMode = "signin") => {
        setMode(defaultMode);
        setErrorMsg(null);
        setInfoMsg(null);
        setOtpSent(false);
        setOtpCode("");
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
                  {mode === "signin" ? dict.auth.signInTitle : dict.auth.signUpTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {dict.auth.subtitle}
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

            {/* Quick 1-Tap OAuth Buttons: Google & Apple / iCloud */}
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                disabled={oauthLoading !== null}
                onClick={() => void handleOAuthSignIn("google")}
                className="flex w-full items-center justify-center gap-2.5 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-md transition hover:bg-slate-100 disabled:opacity-60"
              >
                <GoogleIcon />
                {oauthLoading === "google" ? "..." : dict.auth.continueWithGoogle}
              </button>

              <button
                type="button"
                disabled={oauthLoading !== null}
                onClick={() => void handleOAuthSignIn("apple")}
                className="flex w-full items-center justify-center gap-2.5 rounded-full border border-white/25 bg-black px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-neutral-900 disabled:opacity-60"
              >
                <AppleIcon />
                {oauthLoading === "apple" ? "..." : dict.auth.continueWithApple}
              </button>
            </div>

            {/* Divider */}
            <div className="my-4 flex items-center gap-3 text-[11px] text-slate-400">
              <span className="h-px flex-1 bg-white/15" />
              <span>{dict.auth.orDivider}</span>
              <span className="h-px flex-1 bg-white/15" />
            </div>

            {/* Method Switcher: Email vs Phone (SMS OTP) */}
            <div className="grid grid-cols-2 gap-1 rounded-full border border-white/15 bg-white/[0.06] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("email");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 transition ${
                  authTab === "email"
                    ? "bg-brand-primary-light text-white shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                {dict.auth.tabEmail}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("phone");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 transition ${
                  authTab === "phone"
                    ? "bg-brand-primary-light text-white shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Phone className="h-3.5 w-3.5" />
                {dict.auth.tabPhone}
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

            {authTab === "email" ? (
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
