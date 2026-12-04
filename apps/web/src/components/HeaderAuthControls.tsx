"use client";

import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import { Briefcase, LogIn, LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useAuth } from "./AuthProvider";

interface HeaderAuthControlsProps {
  locale: SupportedLocale;
}

export function HeaderAuthControls({ locale }: HeaderAuthControlsProps) {
  const dict = getDictionary(locale);
  const { user, isAdmin, loading, openAuthModal, signOut } = useAuth();

  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
      {isAdmin && (
        <Link
          href="/admin"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 sm:h-9"
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
          <span className="hidden sm:inline">{dict.nav.admin}</span>
        </Link>
      )}

      <Link
        href={`/${locale}/trips`}
        className="hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.08] px-3 text-xs font-semibold text-slate-100 transition hover:bg-white/15 sm:inline-flex"
      >
        <Briefcase className="h-3.5 w-3.5 shrink-0 text-teal-300" />
        {dict.nav.myTrips}
      </Link>

      {loading ? null : user ? (
        <button
          type="button"
          onClick={() => void signOut()}
          title={user.email ?? dict.nav.signOut}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.08] px-2.5 text-xs font-semibold text-slate-100 transition hover:bg-white/15 sm:h-9"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-[10px] font-black text-slate-950">
            {(user.email?.[0] ?? "S").toUpperCase()}
          </span>
          <LogOut className="h-3.5 w-3.5 text-slate-300" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => openAuthModal("signin")}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-accent px-3.5 text-xs font-bold text-white shadow-sm shadow-brand-accent/30 transition hover:bg-brand-accent-dark sm:h-9"
        >
          <LogIn className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">{dict.nav.signIn}</span>
        </button>
      )}
    </div>
  );
}
