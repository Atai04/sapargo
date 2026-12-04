import { fetchDestinationsWithFallback } from "@sapargo/db";
import { localizeRegion, pickLocalizedField } from "@sapargo/i18n";
import {
  BRAND_COLORS,
  FEATURED_DESTINATIONS,
  build2GisUrl,
  type DestinationPreview,
} from "@sapargo/shared";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocale } from "@/i18n/LocaleProvider";
import { getMobileSupabaseClient } from "@/lib/supabase";

export default function ExploreScreen() {
  const router = useRouter();
  const { locale, dict, isRtl, t } = useLocale();
  const rowDir = isRtl ? "row-reverse" : "row";
  const textAlign = isRtl ? "right" : "left";

  const [destinations, setDestinations] = useState<readonly DestinationPreview[]>(
    FEATURED_DESTINATIONS,
  );
  const [dataSource, setDataSource] = useState<"supabase" | "fallback">("fallback");
  const [regionFilter, setRegionFilter] = useState<string>("ALL");

  useEffect(() => {
    let active = true;
    fetchDestinationsWithFallback(getMobileSupabaseClient()).then((res) => {
      if (!active) return;
      setDestinations(res.destinations);
      setDataSource(res.source);
    });
    return () => {
      active = false;
    };
  }, []);

  const regions = ["ALL", ...Array.from(new Set(destinations.map((d) => d.region)))];
  const filtered =
    regionFilter === "ALL"
      ? destinations
      : destinations.filter((d) => d.region === regionFilter);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Card */}
      <View style={styles.heroCard}>
        <View style={[styles.badgeRow, { flexDirection: rowDir }]}>
          <Text style={styles.badge}>{dict.hero.badge}</Text>
          <Text style={styles.liveChip}>
            {dataSource === "supabase" ? "● LIVE" : "● OFFLINE"}
          </Text>
        </View>
        <Text style={[styles.heroTitle, { textAlign }]}>{dict.hero.title}</Text>
        <Text style={[styles.heroSubtitle, { textAlign }]}>{dict.hero.subtitle}</Text>

        {/* Quick Phase 2 & 3 Action Shortcuts */}
        <View style={[styles.quickActions, { flexDirection: rowDir }]}>
          <Pressable
            onPress={() => router.push("/(tabs)/trips")}
            style={styles.quickBtnPrimary}
          >
            <Text style={styles.quickBtnPrimaryText}>✨ {dict.nav.planner}</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/(tabs)/stays")}
            style={styles.quickBtnSecondary}
          >
            <Text style={styles.quickBtnSecondaryText}>⛺ {dict.nav.stays}</Text>
          </Pressable>
        </View>
      </View>

      {/* Region Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.filterRow, { flexDirection: rowDir }]}
      >
        {regions.map((region) => {
          const active = regionFilter === region;
          return (
            <Pressable
              key={region}
              onPress={() => setRegionFilter(region)}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                {region === "ALL"
                  ? `${dict.explorer.viewAll} (${destinations.length})`
                  : localizeRegion(region, locale)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={[styles.sectionTitle, { textAlign }]}>
        {dict.destinations.sectionTitle}
      </Text>

      {filtered.map((dest) => (
        <View key={dest.slug} style={styles.card}>
          <View style={[styles.cardHeader, { flexDirection: rowDir }]}>
            <Text style={styles.regionText}>
              {localizeRegion(dest.region, locale)} • {dest.elevationMeters} m
            </Text>
            <View
              style={[
                styles.pill,
                dest.roadStatus === "open" ? styles.pillGreen : styles.pillAmber,
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  dest.roadStatus === "open" ? styles.pillTextGreen : styles.pillTextAmber,
                ]}
              >
                {dict.destinations.roadStatus[dest.roadStatus]}
              </Text>
            </View>
          </View>

          <Text style={[styles.cardTitle, { textAlign }]}>
            {pickLocalizedField(dest.nameI18n, locale)}
          </Text>
          <Text style={[styles.cardTagline, { textAlign }]}>
            {pickLocalizedField(dest.taglineI18n, locale)}
          </Text>
          <Text style={[styles.cardSummary, { textAlign }]}>
            {pickLocalizedField(dest.summaryI18n, locale)}
          </Text>

          <View style={[styles.cardFooter, { flexDirection: rowDir }]}>
            <Text style={styles.metaText}>
              {dict.destinations.vehicle[dest.vehicleRequirement]} •{" "}
              {t("destinations.offlineSize", { size: dest.offlineBundleSizeMb })}
            </Text>
            <Pressable
              onPress={() => void Linking.openURL(build2GisUrl(dest.latitude, dest.longitude))}
              style={styles.dgisBtn}
            >
              <Text style={styles.dgisBtnText}>📍 {dict.staysPage.open2Gis}</Text>
            </Pressable>
          </View>

          {dest.requiresBorderPermit ? (
            <View
              style={[
                styles.permitBanner,
                { alignSelf: isRtl ? "flex-end" : "flex-start" },
              ]}
            >
              <Text style={styles.permitBannerText}>{dict.destinations.requiresPermit}</Text>
            </View>
          ) : null}
        </View>
      ))}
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
  heroCard: {
    backgroundColor: "#0F4C5C",
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  badgeRow: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  badge: {
    color: "#CCFBF1",
    fontSize: 11,
    fontWeight: "700",
    flex: 1,
  },
  liveChip: {
    color: "#6EE7B7",
    fontSize: 10,
    fontWeight: "800",
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    lineHeight: 28,
  },
  heroSubtitle: {
    color: "#E2E8F0",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  quickActions: {
    gap: 8,
    marginTop: 14,
  },
  quickBtnPrimary: {
    flex: 1,
    backgroundColor: BRAND_COLORS.accent,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignItems: "center",
  },
  quickBtnPrimaryText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  quickBtnSecondary: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignItems: "center",
  },
  quickBtnSecondaryText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  filterRow: {
    gap: 8,
    paddingVertical: 4,
  },
  filterChip: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  filterChipActive: {
    backgroundColor: BRAND_COLORS.accent,
    borderColor: BRAND_COLORS.accent,
  },
  filterChipText: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "700",
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    marginTop: 4,
  },
  card: {
    backgroundColor: "#0c1829",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  cardHeader: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  regionText: {
    color: "#5EEAD4",
    fontSize: 11,
    fontWeight: "700",
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pillGreen: {
    backgroundColor: "rgba(16,185,129,0.2)",
  },
  pillAmber: {
    backgroundColor: "rgba(245,158,11,0.2)",
  },
  pillText: {
    fontSize: 10,
    fontWeight: "800",
  },
  pillTextGreen: {
    color: "#6EE7B7",
  },
  pillTextAmber: {
    color: "#FCD34D",
  },
  cardTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
  },
  cardTagline: {
    color: "#FDBA74",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  cardSummary: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  metaText: {
    color: "#94A3B8",
    fontSize: 11,
    flex: 1,
  },
  dgisBtn: {
    backgroundColor: "#10B981",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dgisBtnText: {
    color: "#020617",
    fontSize: 11,
    fontWeight: "900",
  },
  permitBanner: {
    marginTop: 10,
    backgroundColor: "rgba(227,100,20,0.2)",
    borderColor: "rgba(251,146,60,0.4)",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  permitBannerText: {
    color: "#FDBA74",
    fontSize: 11,
    fontWeight: "700",
  },
});
