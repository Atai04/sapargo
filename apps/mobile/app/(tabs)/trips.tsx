import { LOCALE_METADATA, SUPPORTED_LOCALES } from "@sapargo/i18n";
import { BRAND_COLORS } from "@sapargo/shared";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocale } from "@/i18n/LocaleProvider";
import { hasMobileSupabaseEnv } from "@/lib/supabase";

export default function TripsScreen() {
  const { locale, setLocale, dict, dir, isRtl } = useLocale();
  const textAlign = isRtl ? "right" : "left";
  const rowDir = isRtl ? "row-reverse" : "row";

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={[styles.title, { textAlign }]}>{dict.trips.title}</Text>
        <Text style={[styles.emptyText, { textAlign }]}>{dict.trips.empty}</Text>
      </View>

      <View style={styles.card}>
        <View style={[styles.headerRow, { flexDirection: rowDir }]}>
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

        <Text style={[styles.envStatus, { textAlign }]}>
          Supabase: {hasMobileSupabaseEnv() ? "Connected" : "Demo Mode (set EXPO_PUBLIC_SUPABASE_URL)"}
        </Text>
      </View>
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
    gap: 14,
  },
  card: {
    backgroundColor: BRAND_COLORS.surfaceLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: BRAND_COLORS.borderLight,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: BRAND_COLORS.textPrimaryLight,
  },
  emptyText: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 20,
    color: BRAND_COLORS.textSecondaryLight,
  },
  headerRow: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: BRAND_COLORS.primary,
  },
  dirBadge: {
    fontSize: 11,
    fontWeight: "700",
    color: BRAND_COLORS.secondary,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  langGrid: {
    flexWrap: "wrap",
    gap: 8,
  },
  langBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BRAND_COLORS.borderLight,
    backgroundColor: BRAND_COLORS.backgroundLight,
  },
  langBtnActive: {
    backgroundColor: BRAND_COLORS.primary,
    borderColor: BRAND_COLORS.primary,
  },
  langBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: BRAND_COLORS.textPrimaryLight,
  },
  langBtnTextActive: {
    color: "#FFFFFF",
  },
  envStatus: {
    marginTop: 14,
    fontSize: 11,
    color: BRAND_COLORS.textSecondaryLight,
  },
});
