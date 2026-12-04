"use client";

import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import type { User } from "@supabase/supabase-js";
import { Lock, LogIn, Mail, User as UserIcon, X } from "lucide-react";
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

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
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
  }, []);

  async function handleSubmit(e: React.FormEvent) {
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

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin,
      loading,
      openAuthModal: (defaultMode = "signin") => {
        setMode(defaultMode);
        setErrorMsg(null);
        setInfoMsg(null);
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
          <div className="glass-panel w-full max-w-md rounded-[28px] p-6 text-start">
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

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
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
                  placeholder="traveler@example.com"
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
                  placeholder="••••••"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-brand-accent"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-accent py-3 text-xs font-bold text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                {submitting
                  ? "..."
                  : mode === "signin"
                    ? dict.auth.signInButton
                    : dict.auth.signUpButton}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setErrorMsg(null);
              }}
              className="mt-4 w-full text-center text-xs font-semibold text-teal-300 hover:underline"
            >
              {mode === "signin" ? dict.auth.switchToSignUp : dict.auth.switchToSignIn}
            </button>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
