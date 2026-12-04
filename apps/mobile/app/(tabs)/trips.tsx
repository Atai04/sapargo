import { LOCALE_METADATA, SUPPORTED_LOCALES, pickLocalizedField } from "@sapargo/i18n";
import {
  BRAND_COLORS,
  build2GisUrl,
  generateKyrgyzstanTripPlan,
  type TripSeason,
} from "@sapargo/shared";
import React, { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocale } from "@/i18n/LocaleProvider";
import { hasMobileSupabaseEnv } from "@/lib/supabase";

const WHATSAPP_NUMBER = "996709391777";

export default function PlannerAndSettingsScreen() {
  const { locale, setLocale, dict, dir, isRtl } = useLocale();
  const textAlign = isRtl ? "right" : "left";
  const rowDir = isRtl ? "row-reverse" : "row";

  const [days, setDays] = useState(5);
  const [budget, setBudget] = useState(600);
  const [season, setSeason] = useState<TripSeason>("summer");

  const plan = useMemo(
    () =>
      generateKyrgyzstanTripPlan({
        days,
        budgetPerPersonUsd: budget,
        travelers: 2,
        season,
        interests: season === "winter" ? ["winter_ski"] : ["yurts", "lakes", "4x4_adventure"],
        startCity: "Bishkek",
      }),
    [days, budget, season],
  );

  function openWhatsAppPlan() {
    const summary = plan.days
      .map((d) => `Day ${d.dayNumber}: ${pickLocalizedField(d.destination.nameI18n, locale)}`)
      .join(" -> ");
    void Linking.openURL(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
        `SaparGo AI Plan (${days}d, ~$${plan.totalPerPersonUsd}/pp, ${season}): ${summary}`,
      )}`,
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* AI Trip Planner Card */}
      <View style={styles.heroCard}>
        <Text style={[styles.badge, { textAlign }]}>✨ {dict.plannerPage.badge}</Text>
        <Text style={[styles.title, { textAlign }]}>{dict.plannerPage.title}</Text>

        {/* Days */}
        <Text style={[styles.label, { textAlign }]}>{dict.plannerPage.daysLabel}</Text>
        <View style={[styles.chipRow, { flexDirection: rowDir }]}>
          {[3, 5, 7, 10].map((d) => (
            <Pressable
              key={d}
              onPress={() => setDays(d)}
              style={[styles.chip, days === d && styles.chipActive]}
            >
              <Text style={styles.chipText}>{d}d</Text>
            </Pressable>
          ))}
        </View>

        {/* Budget */}
        <Text style={[styles.label, { textAlign }]}>{dict.plannerPage.budgetLabel}</Text>
        <View style={[styles.chipRow, { flexDirection: rowDir }]}>
          {[350, 600, 900, 1400].map((b) => (
            <Pressable
              key={b}
              onPress={() => setBudget(b)}
              style={[styles.chip, budget === b && styles.chipActiveGreen]}
            >
              <Text style={styles.chipText}>${b}</Text>
            </Pressable>
          ))}
        </View>

        {/* Season */}
        <Text style={[styles.label, { textAlign }]}>{dict.plannerPage.seasonLabel}</Text>
        <View style={[styles.chipRow, { flexDirection: rowDir }]}>
          {(["summer", "shoulder", "winter"] as const).map((s) => (
            <Pressable
              key={s}
              onPress={() => setSeason(s)}
              style={[styles.chip, season === s && styles.chipActive]}
            >
              <Text style={styles.chipText}>{dict.plannerPage.seasons[s]}</Text>
            </Pressable>
          ))}
        </View>

        {/* Total Summary */}
        <View style={styles.summaryBox}>
          <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
            <Text style={styles.summaryLabel}>{dict.plannerPage.totalPerPerson}</Text>
            <Text style={styles.summaryPrice}>${plan.totalPerPersonUsd}</Text>
          </View>
          <Text style={[styles.summarySub, { textAlign }]}>
            {dict.plannerPage.totalGroup} (2): ${plan.totalGroupUsd} (~{plan.totalGroupKgs} KGS)
          </Text>
          {plan.requiresBorderPermit && (
            <Text style={[styles.permitAlert, { textAlign }]}>
              🛂 {dict.plannerPage.permitAlertTitle}
            </Text>
          )}
        </View>

        <Pressable onPress={openWhatsAppPlan} style={styles.waBtn}>
          <Text style={styles.waBtnText}>💬 {dict.plannerPage.sendWhatsApp}</Text>
        </Pressable>
      </View>

      {/* Generated Day-by-Day Route */}
      {plan.days.map((day) => (
        <View key={`${day.dayNumber}-${day.destination.slug}`} style={styles.card}>
          <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
            <Text style={styles.dayBadge}>
              {dict.plannerPage.dayPrefix} {day.dayNumber}
            </Text>
            <Text style={styles.dayCost}>~${day.estimatedDayCostUsd}</Text>
          </View>
          <Text style={[styles.dayTitle, { textAlign }]}>
            {pickLocalizedField(day.destination.nameI18n, locale)}
          </Text>
          <Text style={[styles.dayDesc, { textAlign }]}>
            {pickLocalizedField(day.highlightI18n, locale)}
          </Text>
          <Pressable
            onPress={() =>
              void Linking.openURL(
                build2GisUrl(day.destination.latitude, day.destination.longitude),
              )
            }
            style={[styles.dgisBtn, { alignSelf: isRtl ? "flex-end" : "flex-start" }]}
          >
            <Text style={styles.dgisText}>📍 {dict.staysPage.open2Gis}</Text>
          </Pressable>
        </View>
      ))}

      {/* 6-Language Switcher + 24/7 Support */}
      <View style={styles.card}>
        <View style={[styles.rowBetween, { flexDirection: rowDir, marginBottom: 10 }]}>
          <Text style={styles.sectionTitle}>{dict.trips.settingsTitle}</Text>
          <Text style={styles.dirBadge}>DIR: {dir.toUpperCase()}</Text>
        </View>

        <View style={[styles.langGrid, { flexDirection: rowDir }]}>
          {SUPPORTED_LOCALES.map((code) => {
            const meta = LOCALE_METADATA[code];
            const active = code === locale;
            return (
              <Pressable
                key={code}
                onPress={() => setLocale(code)}
                style={[styles.langBtn, active && styles.langBtnActive]}
              >
                <Text style={[styles.langBtnText, active && styles.langBtnTextActive]}>
                  {meta.flag} {meta.nativeName}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() =>
            void Linking.openURL(
              `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("SaparGo 24/7 Support")}`,
            )
          }
          style={[styles.waBtn, { marginTop: 14 }]}
        >
          <Text style={styles.waBtnText}>💬 {dict.support.whatsappCta}</Text>
        </Pressable>

        <Pressable
          onPress={() =>
            void Linking.openURL(`https://sapargo-kg.vercel.app/${locale}/legal`)
          }
          style={{ marginTop: 10, alignItems: "center", paddingVertical: 6 }}
        >
          <Text style={{ color: "#94A3B8", fontSize: 12, fontWeight: "700" }}>
            🛡️ {dict.legalPage.linkLabel} →
          </Text>
        </Pressable>

        <Text style={[styles.envStatus, { textAlign }]}>
          Supabase: {hasMobileSupabaseEnv() ? "Connected ✅" : "Offline Demo Mode"}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060d18" },
  content: { padding: 16, gap: 12, paddingBottom: 36 },
  heroCard: {
    backgroundColor: "#0c1d30",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(251,146,60,0.35)",
  },
  badge: { color: "#FDBA74", fontSize: 11, fontWeight: "800" },
  title: { color: "#FFFFFF", fontSize: 20, fontWeight: "900", marginTop: 4 },
  label: { color: "#CBD5E1", fontSize: 12, fontWeight: "700", marginTop: 12, marginBottom: 6 },
  chipRow: { flexWrap: "wrap", gap: 8 },
  chip: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: { backgroundColor: BRAND_COLORS.accent },
  chipActiveGreen: { backgroundColor: "#10B981" },
  chipText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  summaryBox: {
    marginTop: 14,
    backgroundColor: "rgba(0,0,0,0.35)",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  rowBetween: { justifyContent: "space-between", alignItems: "center" },
  summaryLabel: { color: "#CBD5E1", fontSize: 13, fontWeight: "700" },
  summaryPrice: { color: "#5EEAD4", fontSize: 22, fontWeight: "900" },
  summarySub: { color: "#94A3B8", fontSize: 11, marginTop: 3 },
  permitAlert: { color: "#FDBA74", fontSize: 11, fontWeight: "700", marginTop: 6 },
  waBtn: {
    marginTop: 12,
    backgroundColor: "#10B981",
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  waBtnText: { color: "#020617", fontSize: 12, fontWeight: "900" },
  card: {
    backgroundColor: "#0c1829",
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  dayBadge: { color: "#5EEAD4", fontSize: 11, fontWeight: "800" },
  dayCost: { color: "#6EE7B7", fontSize: 12, fontWeight: "800" },
  dayTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800", marginTop: 4 },
  dayDesc: { color: "#CBD5E1", fontSize: 12, lineHeight: 18, marginTop: 4 },
  dgisBtn: {
    marginTop: 10,
    backgroundColor: "#10B981",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dgisText: { color: "#020617", fontSize: 11, fontWeight: "900" },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: "#5EEAD4" },
  dirBadge: {
    fontSize: 10,
    fontWeight: "800",
    color: "#6EE7B7",
    backgroundColor: "rgba(16,185,129,0.2)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  langGrid: { flexWrap: "wrap", gap: 8 },
  langBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  langBtnActive: { backgroundColor: BRAND_COLORS.accent, borderColor: BRAND_COLORS.accent },
  langBtnText: { fontSize: 12, fontWeight: "700", color: "#E2E8F0" },
  langBtnTextActive: { color: "#FFFFFF" },
  envStatus: { marginTop: 12, fontSize: 11, color: "#94A3B8" },
});
