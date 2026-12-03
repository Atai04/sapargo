import { pickLocalizedField } from "@sapargo/i18n";
import {
  BRAND_COLORS,
  DEFAULT_USD_TO_KGS_RATE,
  FAIR_PRICE_GUIDE,
  OFFLINE_REGIONAL_PACKS,
  PHRASE_CARDS,
} from "@sapargo/shared";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocale } from "@/i18n/LocaleProvider";

type MobileKitTab = "packs" | "prices" | "phrases";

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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Banner */}
      <View style={styles.headerCard}>
        <Text style={[styles.badge, { textAlign }]}>{dict.offlineKit.badge}</Text>
        <Text style={[styles.title, { textAlign }]}>{dict.offlineKit.title}</Text>
        <Text style={[styles.savedInfo, { textAlign }]}>
          {t("offlineKit.savedSummary", { count: savedPacks.length, size: savedMb })}
        </Text>
      </View>

      {/* Segmented Sub-Tabs */}
      <View style={[styles.segmentBar, { flexDirection: rowDir }]}>
        {(
          [
            { id: "packs", label: dict.offlineKit.tabPacks },
            { id: "prices", label: dict.offlineKit.tabPrices },
            { id: "phrases", label: dict.offlineKit.tabPhrases },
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
      </View>

      {/* TAB 1: Offline Regional Map & GPX Packs */}
      {tab === "packs" &&
        OFFLINE_REGIONAL_PACKS.map((pack) => {
          const isSaved = savedPacks.includes(pack.id);
          return (
            <View key={pack.id} style={styles.card}>
              <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
                <Text style={styles.region}>{pack.region}</Text>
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
                  {isSaved ? dict.offlineKit.packSaved : dict.common.offlineBadge}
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BRAND_COLORS.backgroundLight,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  headerCard: {
    backgroundColor: BRAND_COLORS.primary,
    borderRadius: 20,
    padding: 18,
  },
  badge: {
    color: "#A7F3D0",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 4,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
  },
  savedInfo: {
    color: "#CCFBF1",
    fontSize: 12,
    marginTop: 8,
    fontWeight: "600",
  },
  segmentBar: {
    backgroundColor: "#E2E8F0",
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
  },
  segmentBtnActive: {
    backgroundColor: BRAND_COLORS.surfaceLight,
  },
  segmentText: {
    fontSize: 11,
    fontWeight: "700",
    color: BRAND_COLORS.textSecondaryLight,
  },
  segmentTextActive: {
    color: BRAND_COLORS.primary,
  },
  card: {
    backgroundColor: BRAND_COLORS.surfaceLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: BRAND_COLORS.borderLight,
  },
  rowBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  region: {
    fontSize: 12,
    fontWeight: "700",
    color: BRAND_COLORS.primary,
  },
  sizeTag: {
    fontSize: 11,
    fontWeight: "600",
    color: BRAND_COLORS.textSecondaryLight,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: BRAND_COLORS.textPrimaryLight,
  },
  cardDesc: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: BRAND_COLORS.textSecondaryLight,
  },
  footerRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    justifyContent: "space-between",
    alignItems: "center",
  },
  savedLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: BRAND_COLORS.secondary,
  },
  unsavedLabel: {
    fontSize: 12,
    color: BRAND_COLORS.textSecondaryLight,
  },
  actionBtn: {
    backgroundColor: BRAND_COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  actionBtnOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: BRAND_COLORS.borderLight,
  },
  actionBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  actionBtnTextOutline: {
    color: BRAND_COLORS.textSecondaryLight,
  },
  currencyRow: {
    gap: 8,
  },
  currBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: BRAND_COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: BRAND_COLORS.borderLight,
  },
  currBtnActive: {
    backgroundColor: BRAND_COLORS.accent,
    borderColor: BRAND_COLORS.accent,
  },
  currText: {
    fontSize: 12,
    fontWeight: "700",
    color: BRAND_COLORS.textPrimaryLight,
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
    fontWeight: "800",
    color: BRAND_COLORS.secondary,
  },
  unitText: {
    fontSize: 11,
    color: BRAND_COLORS.textSecondaryLight,
  },
  tipText: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 18,
    color: BRAND_COLORS.textSecondaryLight,
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 10,
  },
  phraseHint: {
    fontSize: 12,
    fontWeight: "600",
    color: BRAND_COLORS.primary,
  },
  phraseMeaning: {
    fontSize: 14,
    fontWeight: "700",
    color: BRAND_COLORS.accent,
    marginBottom: 10,
  },
  langBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  langTag: {
    fontSize: 10,
    fontWeight: "700",
    color: BRAND_COLORS.primary,
  },
  langTagRu: {
    fontSize: 10,
    fontWeight: "700",
    color: BRAND_COLORS.info,
  },
  nativePhrase: {
    fontSize: 18,
    fontWeight: "800",
    color: BRAND_COLORS.textPrimaryLight,
    marginTop: 2,
  },
  phonetic: {
    fontSize: 12,
    color: BRAND_COLORS.textSecondaryLight,
    marginTop: 2,
  },
});
