import { pickLocalizedField } from "@sapargo/i18n";
import { BRAND_COLORS, FEATURED_DESTINATIONS, calculateSharedRideQuote } from "@sapargo/shared";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocale } from "@/i18n/LocaleProvider";

export default function SharedRidesScreen() {
  const { locale, dict, isRtl, t } = useLocale();
  const rowDir = isRtl ? "row-reverse" : "row";
  const textAlign = isRtl ? "right" : "left";

  const [bookedSlugs, setBookedSlugs] = useState<string[]>([]);

  function toggleBook(slug: string) {
    setBookedSlugs((prev) => (prev.includes(slug) ? prev : [...prev, slug]));
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={[styles.heading, { textAlign }]}>{dict.rides.title}</Text>
      <Text style={[styles.subtitle, { textAlign }]}>{dict.rides.subtitle}</Text>

      {FEATURED_DESTINATIONS.slice(0, 6).map((dest) => {
        const isBooked = bookedSlugs.includes(dest.slug);
        const seatsLeft = isBooked ? 1 : 2;
        const quote = calculateSharedRideQuote({
          totalVehiclePriceUsd: dest.sampleSharedSeatUsd * 4,
          totalSeats: 4,
          seatsRequested: 1,
        });

        return (
          <View key={dest.slug} style={styles.card}>
            <View style={[styles.row, { flexDirection: rowDir }]}>
              <Text style={styles.routeTitle}>
                Bishkek → {pickLocalizedField(dest.nameI18n, locale)}
              </Text>
              <Text style={styles.seatsBadge}>
                {t("rides.seatsLeft", { count: seatsLeft })}
              </Text>
            </View>

            <View style={[styles.priceRow, { flexDirection: rowDir }]}>
              <Text style={styles.price}>${quote.pricePerSeatUsd}</Text>
              <Text style={styles.perSeat}>{dict.rides.perSeat}</Text>
            </View>

            <Text style={[styles.depositNote, { textAlign }]}>
              {t("rides.depositNote", {
                percent: Math.round(quote.commissionRate * 100),
              })}{" "}
              (${quote.depositDueOnlineUsd} / ${quote.remainingCashToDriverUsd} • ~
              {quote.remainingCashToDriverKgs} KGS)
            </Text>

            <Pressable
              onPress={() => toggleBook(dest.slug)}
              style={[styles.bookBtn, isBooked && styles.bookBtnDone]}
            >
              <Text style={styles.bookBtnText}>
                {isBooked
                  ? `✓ ${dict.sprint3.telegramPreviewTitle}`
                  : `${dict.rides.joinGroup} ($${quote.depositDueOnlineUsd})`}
              </Text>
            </Pressable>
          </View>
        );
      })}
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
    color: BRAND_COLORS.textSecondaryLight,
    lineHeight: 19,
    marginBottom: 4,
  },
  card: {
    backgroundColor: BRAND_COLORS.surfaceLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: BRAND_COLORS.borderLight,
  },
  row: {
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  routeTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: BRAND_COLORS.primary,
    flex: 1,
  },
  seatsBadge: {
    fontSize: 11,
    fontWeight: "700",
    color: BRAND_COLORS.accent,
    backgroundColor: "#FFF7ED",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  priceRow: {
    alignItems: "baseline",
    gap: 6,
    marginTop: 10,
  },
  price: {
    fontSize: 24,
    fontWeight: "800",
    color: BRAND_COLORS.textPrimaryLight,
  },
  perSeat: {
    fontSize: 12,
    color: BRAND_COLORS.textSecondaryLight,
  },
  depositNote: {
    marginTop: 8,
    fontSize: 12,
    color: BRAND_COLORS.textSecondaryLight,
    lineHeight: 17,
  },
  bookBtn: {
    marginTop: 12,
    backgroundColor: BRAND_COLORS.accent,
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: "center",
  },
  bookBtnDone: {
    backgroundColor: BRAND_COLORS.secondary,
  },
  bookBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
});
