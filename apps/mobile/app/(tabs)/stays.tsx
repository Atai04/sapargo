import { pickLocalizedField } from "@sapargo/i18n";
import {
  BORDER_PERMIT_ZONES,
  BRAND_COLORS,
  calculateBorderPermitQuote,
  type BorderPermitZoneCode,
} from "@sapargo/shared";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocale } from "@/i18n/LocaleProvider";

export default function PermitsAndStaysScreen() {
  const { locale, dict, isRtl } = useLocale();
  const rowDir = isRtl ? "row-reverse" : "row";
  const textAlign = isRtl ? "right" : "left";

  const [selectedCode, setSelectedCode] = useState<BorderPermitZoneCode>("NARYN_KELSUU");
  const [travelers, setTravelers] = useState(2);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedZone =
    BORDER_PERMIT_ZONES.find((z) => z.code === selectedCode) ?? BORDER_PERMIT_ZONES[0]!;

  const quote = calculateBorderPermitQuote({
    travelersCount: travelers,
    agencyCostPerTravelerUsd: selectedZone.agencyCostUsd,
    serviceFeePerTravelerUsd: selectedZone.serviceFeeUsd,
  });

  function handleQuickApply() {
    setSubmittedRef(
      `SPG-${selectedZone.code.slice(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`,
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={[styles.heading, { textAlign }]}>{dict.permit.title}</Text>
      <Text style={[styles.subtitle, { textAlign }]}>{dict.permit.subtitle}</Text>

      {BORDER_PERMIT_ZONES.map((zone) => {
        const active = zone.code === selectedCode;
        const unit = calculateBorderPermitQuote({
          travelersCount: 1,
          agencyCostPerTravelerUsd: zone.agencyCostUsd,
          serviceFeePerTravelerUsd: zone.serviceFeeUsd,
        });

        return (
          <Pressable
            key={zone.code}
            onPress={() => {
              setSelectedCode(zone.code);
              setSubmittedRef(null);
            }}
            style={[styles.card, active && styles.cardActive]}
          >
            <View style={[styles.row, { flexDirection: rowDir }]}>
              <Text style={styles.region}>{zone.region}</Text>
              <Text style={styles.days}>{zone.processingDays}</Text>
            </View>
            <Text style={[styles.zoneName, { textAlign }]}>
              {pickLocalizedField(zone.nameI18n, locale)}
            </Text>
            <View style={[styles.footer, { flexDirection: rowDir }]}>
              <Text style={styles.price}>${unit.pricePerTravelerUsd}</Text>
              <Text style={[styles.tag, active && styles.tagActive]}>
                {active ? "✓ Selected" : dict.permit.selectZone}
              </Text>
            </View>
          </Pressable>
        );
      })}

      {/* Interactive Quote & Sandbox Apply Card */}
      <View style={styles.checkoutCard}>
        <Text style={[styles.checkoutTitle, { textAlign }]}>
          {pickLocalizedField(selectedZone.nameI18n, locale)}
        </Text>

        <View style={[styles.travelerRow, { flexDirection: rowDir }]}>
          {[1, 2, 3, 4].map((n) => (
            <Pressable
              key={n}
              onPress={() => setTravelers(n)}
              style={[styles.countBtn, travelers === n && styles.countBtnActive]}
            >
              <Text
                style={[styles.countBtnText, travelers === n && styles.countBtnTextActive]}
              >
                {n}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={[styles.row, { flexDirection: rowDir, marginTop: 12 }]}>
          <Text style={styles.totalLabel}>
            ${quote.pricePerTravelerUsd} × {travelers}
          </Text>
          <Text style={styles.totalValue}>${quote.totalAmountUsd}</Text>
        </View>

        {submittedRef ? (
          <View style={styles.successBox}>
            <Text style={styles.successTitle}>✓ {dict.permit.status.paid}</Text>
            <Text style={styles.successRef}>{submittedRef}</Text>
          </View>
        ) : (
          <Pressable onPress={handleQuickApply} style={styles.submitBtn}>
            <Text style={styles.submitBtnText}>{dict.sprint3.paySandboxButton}</Text>
          </Pressable>
        )}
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
    gap: 12,
  },
  heading: {
    fontSize: 22,
    fontWeight: "800",
    color: BRAND_COLORS.textPrimaryLight,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: BRAND_COLORS.textSecondaryLight,
    marginBottom: 4,
  },
  card: {
    backgroundColor: BRAND_COLORS.surfaceLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: BRAND_COLORS.borderLight,
  },
  cardActive: {
    borderColor: BRAND_COLORS.accent,
    borderWidth: 2,
  },
  row: {
    justifyContent: "space-between",
    alignItems: "center",
  },
  region: {
    fontSize: 12,
    fontWeight: "700",
    color: BRAND_COLORS.primary,
  },
  days: {
    fontSize: 11,
    color: BRAND_COLORS.textSecondaryLight,
  },
  zoneName: {
    marginTop: 6,
    fontSize: 16,
    fontWeight: "700",
    color: BRAND_COLORS.textPrimaryLight,
  },
  footer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    justifyContent: "space-between",
    alignItems: "center",
  },
  price: {
    fontSize: 20,
    fontWeight: "800",
    color: BRAND_COLORS.accent,
  },
  tag: {
    fontSize: 11,
    fontWeight: "600",
    color: BRAND_COLORS.textSecondaryLight,
  },
  tagActive: {
    color: BRAND_COLORS.accent,
    fontWeight: "800",
  },
  checkoutCard: {
    backgroundColor: BRAND_COLORS.primary,
    borderRadius: 20,
    padding: 18,
    marginTop: 4,
  },
  checkoutTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  travelerRow: {
    gap: 8,
    marginTop: 12,
  },
  countBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
  },
  countBtnActive: {
    backgroundColor: BRAND_COLORS.accent,
  },
  countBtnText: {
    color: "#E2E8F0",
    fontWeight: "700",
  },
  countBtnTextActive: {
    color: "#FFFFFF",
  },
  totalLabel: {
    color: "#CCFBF1",
    fontSize: 13,
    fontWeight: "600",
  },
  totalValue: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },
  submitBtn: {
    marginTop: 14,
    backgroundColor: BRAND_COLORS.accent,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: "center",
  },
  submitBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  successBox: {
    marginTop: 14,
    backgroundColor: "rgba(16,185,129,0.2)",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  successTitle: {
    color: "#A7F3D0",
    fontSize: 13,
    fontWeight: "800",
  },
  successRef: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    marginTop: 4,
  },
});
