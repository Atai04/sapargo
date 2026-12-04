import { localizeRegion, pickLocalizedField } from "@sapargo/i18n";
import {
  BRAND_COLORS,
  DEFAULT_USD_TO_KGS_RATE,
  ESIM_PLANS,
  FAIR_PRICE_GUIDE,
  LOCAL_SIM_CARRIERS,
  OFFLINE_REGIONAL_PACKS,
  PHRASE_CARDS,
} from "@sapargo/shared";
import React, { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocale } from "@/i18n/LocaleProvider";

type MobileKitTab = "packs" | "prices" | "phrases" | "esim";

export default function OfflineMapKitScreen() {
  const { locale, dict, isRtl, t } = useLocale();
  const rowDir = isRtl ? "row-reverse" : "row";
  const textAlign = isRtl ? "right" : "left";

  const [tab, setTab] = useState<MobileKitTab>("packs");
  const [savedPacks, setSavedPacks] = useState<string[]>(["naryn-kelsuu-sonkul"]);
  const [currency, setCurrency] = useState<"KGS" | "USD">("KGS");

  const savedMb = OFFLINE_REGIONAL_PACKS.filter((p) => savedPacks.includes(p.id)).reduce(
    (sum, p) => sum + p.sizeMb,
    0,
  );

  function togglePack(packId: string) {
    setSavedPacks((prev) =>
      prev.includes(packId) ? prev.filter((id) => id !== packId) : [...prev, packId],
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Banner */}
      <View style={styles.headerCard}>
        <Text style={[styles.badge, { textAlign }]}>{dict.offlineKit.badge}</Text>
        <Text style={[styles.title, { textAlign }]}>{dict.offlineKit.title}</Text>
        <Text style={[styles.savedInfo, { textAlign }]}>
          {t("offlineKit.savedSummary", { count: savedPacks.length, size: savedMb })}
        </Text>
      </View>

      {/* Segmented Sub-Tabs (Horizontal scroll for 6 languages + 4 tabs) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.segmentBar, { flexDirection: rowDir }]}
      >
        {(
          [
            { id: "packs", label: `🗺️ ${dict.offlineKit.tabPacks}` },
            { id: "prices", label: `💰 ${dict.offlineKit.tabPrices}` },
            { id: "phrases", label: `🗣️ ${dict.offlineKit.tabPhrases}` },
            { id: "esim", label: `📶 ${dict.offlineKit.tabEsim}` },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setTab(item.id)}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* TAB 1: Offline Regional Map & GPX Packs */}
      {tab === "packs" &&
        OFFLINE_REGIONAL_PACKS.map((pack) => {
          const isSaved = savedPacks.includes(pack.id);
          return (
            <View key={pack.id} style={styles.card}>
              <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
                <Text style={styles.region}>{localizeRegion(pack.region, locale)}</Text>
                <Text style={styles.sizeTag}>
                  {pack.sizeMb} MB • {t("offlineKit.trailsCount", { count: pack.trailCount })}
                </Text>
              </View>

              <Text style={[styles.cardTitle, { textAlign }]}>
                {pickLocalizedField(pack.titleI18n, locale)}
              </Text>
              <Text style={[styles.cardDesc, { textAlign }]}>
                {pickLocalizedField(pack.descriptionI18n, locale)}
              </Text>

              <View style={[styles.footerRow, { flexDirection: rowDir }]}>
                <Text style={isSaved ? styles.savedLabel : styles.unsavedLabel}>
                  {isSaved ? `✓ ${dict.offlineKit.packSaved}` : dict.common.offlineBadge}
                </Text>
                <Pressable
                  onPress={() => togglePack(pack.id)}
                  style={[styles.actionBtn, isSaved && styles.actionBtnOutline]}
                >
                  <Text style={[styles.actionBtnText, isSaved && styles.actionBtnTextOutline]}>
                    {isSaved ? dict.offlineKit.removePack : dict.offlineKit.downloadPack}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}

      {/* TAB 2: Fair Price Guide */}
      {tab === "prices" && (
        <>
          <View style={[styles.currencyRow, { flexDirection: rowDir }]}>
            {(["KGS", "USD"] as const).map((curr) => (
              <Pressable
                key={curr}
                onPress={() => setCurrency(curr)}
                style={[styles.currBtn, currency === curr && styles.currBtnActive]}
              >
                <Text style={[styles.currText, currency === curr && styles.currTextActive]}>
                  {curr}
                </Text>
              </Pressable>
            ))}
          </View>

          {FAIR_PRICE_GUIDE.map((item) => {
            const [minKgs, maxKgs] = item.fairRangeKgs;
            const range =
              currency === "KGS"
                ? `${minKgs} – ${maxKgs} KGS`
                : `$${Math.round(minKgs / DEFAULT_USD_TO_KGS_RATE)} – $${Math.round(maxKgs / DEFAULT_USD_TO_KGS_RATE)} USD`;

            return (
              <View key={item.id} style={styles.card}>
                <Text style={[styles.cardTitle, { textAlign }]}>
                  {pickLocalizedField(item.titleI18n, locale)}
                </Text>
                <View style={[styles.priceRow, { flexDirection: rowDir }]}>
                  <Text style={styles.fairPrice}>{range}</Text>
                  <Text style={styles.unitText}>
                    {pickLocalizedField(item.unitI18n, locale)}
                  </Text>
                </View>
                <Text style={[styles.tipText, { textAlign }]}>
                  {pickLocalizedField(item.tipI18n, locale)}
                </Text>
              </View>
            );
          })}
        </>
      )}

      {/* TAB 3: Kyrgyz & Russian Offline Phrasebook */}
      {tab === "phrases" && (
        <>
          <Text style={[styles.phraseHint, { textAlign }]}>
            {dict.offlineKit.showToLocal}
          </Text>
          {PHRASE_CARDS.map((card) => (
            <View key={card.id} style={styles.card}>
              <Text style={[styles.phraseMeaning, { textAlign }]}>
                {pickLocalizedField(card.meaningI18n, locale)}
              </Text>

              <View style={styles.langBox}>
                <Text style={styles.langTag}>Кыргызча (KY)</Text>
                <Text style={styles.nativePhrase}>{card.kyrgyz}</Text>
                <Text style={styles.phonetic}>{card.kyrgyzPhonetic}</Text>
              </View>

              <View style={styles.langBox}>
                <Text style={styles.langTagRu}>Русский (RU)</Text>
                <Text style={styles.nativePhrase}>{card.russian}</Text>
                <Text style={styles.phonetic}>{card.russianPhonetic}</Text>
              </View>
            </View>
          ))}
        </>
      )}

      {/* TAB 4: Instant eSIM & Local Kyrgyzstan SIM Cards */}
      {tab === "esim" && (
        <>
          <View style={styles.warningCard}>
            <Text style={[styles.warningText, { textAlign }]}>
              ⚠️ {dict.esim.mountainWarning}
            </Text>
          </View>

          <Text style={[styles.sectionHeader, { textAlign }]}>{dict.esim.instantTitle}</Text>
          {ESIM_PLANS.map((plan) => (
            <View key={plan.id} style={styles.card}>
              <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
                <Text style={styles.region}>{pickLocalizedField(plan.badgeI18n, locale)}</Text>
                <Text style={styles.esimPrice}>${plan.priceUsd}</Text>
              </View>
              <Text style={[styles.cardTitle, { textAlign }]}>{plan.provider}</Text>
              <Text style={[styles.sizeTag, { textAlign, marginTop: 4 }]}>
                {plan.dataLabel} • {plan.validityDays}d
              </Text>
              <Text style={[styles.cardDesc, { textAlign }]}>
                {pickLocalizedField(plan.highlightsI18n, locale)}
              </Text>
              <Pressable
                onPress={() => Linking.openURL(plan.affiliateUrl)}
                style={styles.esimBtn}
              >
                <Text style={styles.esimBtnText}>📶 {dict.esim.getEsim} →</Text>
              </Pressable>
            </View>
          ))}

          <Text style={[styles.sectionHeader, { textAlign, marginTop: 6 }]}>
            {dict.esim.localTitle}
          </Text>
          {LOCAL_SIM_CARRIERS.map((carrier) => (
            <View key={carrier.id} style={styles.card}>
              <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
                <Text style={styles.cardTitle}>{carrier.name}</Text>
                <Text style={styles.fairPriceSmall}>{carrier.fairPriceKgs}</Text>
              </View>
              <Text style={[styles.region, { textAlign, marginTop: 2 }]}>
                {carrier.dataIncluded} • {"★".repeat(carrier.ruralCoverageScore)}
                {"☆".repeat(5 - carrier.ruralCoverageScore)}
              </Text>
              <Text style={[styles.cardDesc, { textAlign }]}>
                {pickLocalizedField(carrier.bestRegionsI18n, locale)}
              </Text>
              <Text style={[styles.tipText, { textAlign }]}>
                {pickLocalizedField(carrier.tipI18n, locale)}
              </Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#060d18",
  },
  content: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  headerCard: {
    backgroundColor: "#0e2238",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(94,234,212,0.22)",
  },
  badge: {
    color: "#5EEAD4",
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 4,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "900",
  },
  savedInfo: {
    color: "#99F6E4",
    fontSize: 12,
    marginTop: 8,
    fontWeight: "700",
  },
  segmentBar: {
    gap: 8,
    paddingVertical: 2,
  },
  segmentBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  segmentBtnActive: {
    backgroundColor: BRAND_COLORS.accent,
    borderColor: BRAND_COLORS.accent,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#CBD5E1",
  },
  segmentTextActive: {
    color: "#FFFFFF",
  },
  sectionHeader: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  warningCard: {
    backgroundColor: "rgba(245,158,11,0.14)",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.35)",
  },
  warningText: {
    color: "#FDE68A",
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#0c1829",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  rowBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
    gap: 8,
  },
  region: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5EEAD4",
  },
  sizeTag: {
    fontSize: 11,
    fontWeight: "600",
    color: "#94A3B8",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  cardDesc: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: "#CBD5E1",
  },
  footerRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
    justifyContent: "space-between",
    alignItems: "center",
  },
  savedLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#34D399",
  },
  unsavedLabel: {
    fontSize: 12,
    color: "#94A3B8",
  },
  actionBtn: {
    backgroundColor: BRAND_COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  actionBtnOutline: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  actionBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  actionBtnTextOutline: {
    color: "#CBD5E1",
  },
  currencyRow: {
    gap: 8,
  },
  currBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  currBtnActive: {
    backgroundColor: BRAND_COLORS.accent,
    borderColor: BRAND_COLORS.accent,
  },
  currText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#CBD5E1",
  },
  currTextActive: {
    color: "#FFFFFF",
  },
  priceRow: {
    alignItems: "baseline",
    justifyContent: "space-between",
    marginTop: 8,
  },
  fairPrice: {
    fontSize: 18,
    fontWeight: "900",
    color: "#34D399",
  },
  fairPriceSmall: {
    fontSize: 12,
    fontWeight: "800",
    color: "#34D399",
  },
  esimPrice: {
    fontSize: 20,
    fontWeight: "900",
    color: "#FDBA74",
  },
  esimBtn: {
    marginTop: 12,
    backgroundColor: "#10B981",
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: "center",
  },
  esimBtnText: {
    color: "#020617",
    fontSize: 12,
    fontWeight: "900",
  },
  unitText: {
    fontSize: 11,
    color: "#94A3B8",
  },
  tipText: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 18,
    color: "#CBD5E1",
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 10,
    borderRadius: 12,
  },
  phraseHint: {
    fontSize: 12,
    fontWeight: "600",
    color: "#5EEAD4",
  },
  phraseMeaning: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FDBA74",
    marginBottom: 10,
  },
  langBox: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 14,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  langTag: {
    fontSize: 10,
    fontWeight: "800",
    color: "#5EEAD4",
  },
  langTagRu: {
    fontSize: 10,
    fontWeight: "800",
    color: "#60A5FA",
  },
  nativePhrase: {
    fontSize: 18,
    fontWeight: "800",
    color: "#FFFFFF",
    marginTop: 2,
  },
  phonetic: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
});
