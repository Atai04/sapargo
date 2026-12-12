"use client";

import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import { CheckCircle2, LogIn, MessageSquarePlus, Star } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";

interface ReviewItem {
  id: string;
  author_name: string;
  rating: number;
  comment: string;
  locale: string;
  created_at: string;
}

interface ReviewsSectionProps {
  locale: SupportedLocale;
  targetType: "app" | "destination" | "stay" | "driver";
  targetSlug: string;
  titleOverride?: string;
}

const EMPTY_REVIEW_COPY: Record<SupportedLocale, { badge: string; title: string; desc: string }> = {
  en: {
    badge: "Verified Traveler Reviews",
    title: "Be the first traveler to share your experience.",
    desc: "Every review on SaparGo comes from real travelers — never fabricated ratings.",
  },
  tr: {
    badge: "Doğrulanmış Gezgin Yorumları",
    title: "Deneyimini paylaşan ilk gezgin sen ol.",
    desc: "SaparGo'daki tüm yorumlar gerçek gezginlere aittir — asla sahte puan gösterilmez.",
  },
  ru: {
    badge: "Отзывы реальных путешественников",
    title: "Станьте первым, кто поделится впечатлениями.",
    desc: "На SaparGo публикуются только реальные отзывы без накрученных рейтингов.",
  },
  ky: {
    badge: "Чыныгы саякатчылардын пикирлери",
    title: "Тажрыйбаңыз менен бөлүшкөн биринчи саякатчы болуңуз.",
    desc: "SaparGo'до жасалма баалар жок — бардык пикирлер чыныгы саякатчылардан.",
  },
  ar: {
    badge: "تقييمات المسافرين الحقيقية",
    title: "كن أول مسافر يشارك تجربته.",
    desc: "جميع التقييمات على SaparGo من مسافرين حقيقيين بدون أي تقييمات وهمية.",
  },
  ko: {
    badge: "실제 여행자 후기",
    title: "첫 번째 여행 후기를 남겨주세요.",
    desc: "SaparGo는 가짜 평점을 표시하지 않으며 실제 여행자의 경험만 공유합니다.",
  },
};

export function ReviewsSection({
  locale,
  targetType,
  targetSlug,
  titleOverride,
}: ReviewsSectionProps) {
  const dict = getDictionary(locale);
  const { user, openAuthModal } = useAuth();

  // 100% real Supabase reviews only (zero hardcoded seed/demo reviews)
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [published, setPublished] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from("reviews")
      .select("id, author_name, rating, comment, locale, created_at")
      .eq("target_type", targetType)
      .eq("target_slug", targetSlug)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!error && data) {
      setReviews(data as ReviewItem[]);
    }
  }, [targetType, targetSlug]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || comment.trim().length < 3) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const supabase = getWebSupabaseClient();
      if (!supabase) {
        setErrorMsg("Database connection unavailable.");
        return;
      }

      const authorName =
        (user.user_metadata?.full_name as string | undefined)?.trim() ||
        user.email?.split("@")[0] ||
        "Traveler";

      const { error } = await supabase.from("reviews").insert({
        user_id: user.id,
        target_type: targetType,
        target_slug: targetSlug,
        rating,
        comment: comment.trim(),
        author_name: authorName,
        locale,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      await loadReviews();
      setComment("");
      setPublished(true);
      window.setTimeout(() => setPublished(false), 4000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setSubmitting(false);
    }
  }

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : "—";

  const heading =
    titleOverride ?? (targetType === "app" ? dict.reviews.appTitle : dict.reviews.placeTitle);

  const emptyCopy = EMPTY_REVIEW_COPY[locale] ?? EMPTY_REVIEW_COPY.en;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="glass-panel rounded-[28px] p-5 text-start sm:rounded-[32px] sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            {reviews.length > 0 ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-200">
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                {avgRating} / 5.0 ({reviews.length})
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-200">
                <Star className="h-3.5 w-3.5 text-teal-300" />
                {emptyCopy.badge}
              </div>
            )}
            <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">{heading}</h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">{dict.reviews.subtitle}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Review Form */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 lg:col-span-5">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
              <MessageSquarePlus className="h-4 w-4 text-teal-300" />
              {dict.reviews.writeReview}
            </h3>

            {!user ? (
              <div className="mt-4 space-y-3">
                <p className="text-xs leading-relaxed text-slate-300">
                  {dict.reviews.signInToReview}
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal("signin")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-brand-accent/25 hover:bg-brand-accent-dark"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  {dict.nav.signIn}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
                <div>
                  <span className="mb-1.5 block text-slate-300">{dict.reviews.yourRating}</span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="rounded-lg p-1 transition hover:scale-110"
                        aria-label={`${star} stars`}
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-500"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={3}
                  required
                  minLength={3}
                  maxLength={1000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={dict.reviews.placeholder}
                  className="w-full rounded-xl border border-white/15 bg-black/40 p-3 text-xs text-white outline-none focus:border-brand-accent"
                />

                {errorMsg && <p className="text-red-300">{errorMsg}</p>}
                {published && (
                  <p className="flex items-center gap-1.5 font-semibold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    {dict.reviews.thankYou}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || comment.trim().length < 3}
                  className="w-full rounded-full bg-brand-accent py-2.5 text-xs font-bold text-white shadow-md shadow-brand-accent/25 transition hover:bg-brand-accent-dark disabled:opacity-50"
                >
                  {submitting ? "..." : dict.reviews.submit}
                </button>
              </form>
            )}
          </div>

          {/* Real Reviews List */}
          <div className="space-y-3 lg:col-span-7">
            {reviews.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/30">
                  <Star className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-extrabold text-white">{emptyCopy.title}</p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">
                  {emptyCopy.desc}
                </p>
              </div>
            ) : (
              reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-500/20 text-xs font-black text-teal-200">
                      {(rev.author_name[0] ?? "S").toUpperCase()}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-white">{rev.author_name}</p>
                      <p className="text-[10px] text-emerald-300">{dict.reviews.verifiedUser}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < rev.rating ? "fill-amber-400 text-amber-400" : "text-slate-600"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-200">{rev.comment}</p>
              </div>
            ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
