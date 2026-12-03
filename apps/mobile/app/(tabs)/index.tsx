import { fetchDestinationsWithFallback } from "@sapargo/db";
import { pickLocalizedField } from "@sapargo/i18n";
import {
  BRAND_COLORS,
  FEATURED_DESTINATIONS,
  type DestinationPreview,
} from "@sapargo/shared";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocale } from "@/i18n/LocaleProvider";
import { getMobileSupabaseClient } from "@/lib/supabase";

export default function ExploreScreen() {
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
      <View style={styles.heroCard}>
        <View style={[styles.badgeRow, { flexDirection: rowDir }]}>
          <Text style={styles.badge}>{dict.hero.badge}</Text>
          <Text style={styles.liveChip}>
            {dataSource === "supabase" ? "● LIVE DB" : "● OFFLINE"}
          </Text>
        </View>
        <Text style={[styles.heroTitle, { textAlign }]}>{dict.hero.title}</Text>
        <Text style={[styles.heroSubtitle, { textAlign }]}>{dict.hero.subtitle}</Text>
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
              <Text
                style={[styles.filterChipText, active && styles.filterChipTextActive]}
              >
                {region === "ALL" ? `${dict.explorer.viewAll} (${destinations.length})` : region}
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
              {dest.region} • {dest.elevationMeters} m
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
                  dest.roadStatus === "open"
                    ? styles.pillTextGreen
                    : styles.pillTextAmber,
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
              {dict.destinations.vehicle[dest.vehicleRequirement]} • {dest.waypoints.length} GPX pts
            </Text>
            <Text style={styles.offlineText}>
              {t("destinations.offlineSize", { size: dest.offlineBundleSizeMb })}
            </Text>
          </View>

          {dest.requiresBorderPermit ? (
            <View
              style={[
                styles.permitBanner,
                { alignSelf: isRtl ? "flex-end" : "flex-start" },
              ]}
            >
              <Text style={styles.permitBannerText}>
                {dict.destinations.requiresPermit}
              </Text>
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
    backgroundColor: BRAND_COLORS.backgroundLight,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  heroCard: {
    backgroundColor: BRAND_COLORS.primary,
    borderRadius: 20,
    padding: 20,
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
    fontWeight: "600",
    flex: 1,
  },
  liveChip: {
    color: "#6EE7B7",
    fontSize: 10,
    fontWeight: "800",
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 28,
  },
  heroSubtitle: {
    color: "#E2E8F0",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 4,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: BRAND_COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: BRAND_COLORS.borderLight,
  },
  filterChipActive: {
    backgroundColor: BRAND_COLORS.primary,
    borderColor: BRAND_COLORS.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: BRAND_COLORS.textSecondaryLight,
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: BRAND_COLORS.textPrimaryLight,
    marginTop: 2,
  },
  card: {
    backgroundColor: BRAND_COLORS.surfaceLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: BRAND_COLORS.borderLight,
  },
  cardHeader: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  regionText: {
    fontSize: 12,
    fontWeight: "700",
    color: BRAND_COLORS.primary,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillGreen: {
    backgroundColor: "#ECFDF5",
  },
  pillAmber: {
    backgroundColor: "#FFFBEB",
  },
  pillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  pillTextGreen: {
    color: BRAND_COLORS.secondary,
  },
  pillTextAmber: {
    color: BRAND_COLORS.warning,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: BRAND_COLORS.textPrimaryLight,
  },
  cardTagline: {
    fontSize: 12,
    fontWeight: "600",
    color: BRAND_COLORS.accent,
    marginTop: 2,
  },
  cardSummary: {
    fontSize: 13,
    lineHeight: 19,
    color: BRAND_COLORS.textSecondaryLight,
    marginTop: 6,
  },
  cardFooter: {
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  metaText: {
    fontSize: 11,
    color: BRAND_COLORS.textSecondaryLight,
  },
  offlineText: {
    fontSize: 12,
    fontWeight: "700",
    color: BRAND_COLORS.primary,
  },
  permitBanner: {
    marginTop: 10,
    backgroundColor: "#FFF7ED",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  permitBannerText: {
    fontSize: 11,
    fontWeight: "700",
    color: BRAND_COLORS.accent,
  },
});
