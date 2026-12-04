import { localizeRegion, pickLocalizedField } from "@sapargo/i18n";
import {
  BRAND_COLORS,
  FEATURED_DESTINATIONS,
  build2GisUrl,
  calculateSharedRideQuote,
} from "@sapargo/shared";
import React, { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocale } from "@/i18n/LocaleProvider";

const WHATSAPP_NUMBER = "996709391777";

export default function SharedRidesScreen() {
  const { locale, dict, isRtl, t } = useLocale();
  const rowDir = isRtl ? "row-reverse" : "row";
  const textAlign = isRtl ? "right" : "left";

  const [bookedSlugs, setBookedSlugs] = useState<string[]>([]);

  function toggleBook(slug: string) {
    setBookedSlugs((prev) => (prev.includes(slug) ? prev : [...prev, slug]));
  }

  function openWhatsAppRide(destName: string, priceUsd: number) {
    const text = encodeURIComponent(
      `SaparGo Shared 4x4 Request: Bishkek -> ${destName} ($${priceUsd}/seat).`,
    );
    Linking.openURL(`https://wa.me/${WHATSAPP_NUMBER}?text=${text}`);
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerCard}>
        <Text style={[styles.badge, { textAlign }]}>🚙 4x4 TOYOTA SEQUOIA • DELICA • LAND CRUISER</Text>
        <Text style={[styles.heading, { textAlign }]}>{dict.rides.title}</Text>
        <Text style={[styles.subtitle, { textAlign }]}>{dict.rides.subtitle}</Text>
      </View>

      {FEATURED_DESTINATIONS.slice(0, 8).map((dest) => {
        const isBooked = bookedSlugs.includes(dest.slug);
        const seatsLeft = isBooked ? 1 : 2;
        const destName = pickLocalizedField(dest.nameI18n, locale);
        const quote = calculateSharedRideQuote({
          totalVehiclePriceUsd: dest.sampleSharedSeatUsd * 4,
          totalSeats: 4,
          seatsRequested: 1,
        });

        return (
          <View key={dest.slug} style={styles.card}>
            <View style={[styles.row, { flexDirection: rowDir }]}>
              <Text style={styles.regionText}>
                {localizeRegion(dest.region, locale)} • {dest.elevationMeters} m
              </Text>
              <Text style={styles.seatsBadge}>
                {t("rides.seatsLeft", { count: seatsLeft })}
              </Text>
            </View>

            <Text style={[styles.routeTitle, { textAlign }]}>Bishkek → {destName}</Text>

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

            <View style={[styles.actionsRow, { flexDirection: rowDir }]}>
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

              <Pressable
                onPress={() => Linking.openURL(build2GisUrl(dest.latitude, dest.longitude))}
                style={styles.dgisBtn}
              >
                <Text style={styles.dgisBtnText}>📍 2GIS</Text>
              </Pressable>

              <Pressable
                onPress={() => openWhatsAppRide(destName, quote.pricePerSeatUsd)}
                style={styles.waBtn}
              >
                <Text style={styles.waBtnText}>💬</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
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
    borderColor: "rgba(255,255,255,0.12)",
  },
  badge: {
    color: "#FDBA74",
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 4,
  },
  heading: {
    fontSize: 22,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  subtitle: {
    fontSize: 13,
    color: "#CBD5E1",
    lineHeight: 19,
    marginTop: 6,
  },
  card: {
    backgroundColor: "#0c1829",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  row: {
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  regionText: {
    color: "#5EEAD4",
    fontSize: 11,
    fontWeight: "700",
  },
  routeTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  seatsBadge: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FDBA74",
    backgroundColor: "rgba(227,100,20,0.22)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  priceRow: {
    alignItems: "baseline",
    gap: 6,
    marginTop: 8,
  },
  price: {
    fontSize: 26,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  perSeat: {
    fontSize: 12,
    color: "#94A3B8",
  },
  depositNote: {
    marginTop: 6,
    fontSize: 12,
    color: "#CBD5E1",
    lineHeight: 17,
  },
  actionsRow: {
    marginTop: 14,
    gap: 8,
    alignItems: "center",
  },
  bookBtn: {
    flex: 1,
    backgroundColor: BRAND_COLORS.accent,
    borderRadius: 999,
    paddingVertical: 11,
    paddingHorizontal: 12,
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
  dgisBtn: {
    backgroundColor: "#10B981",
    borderRadius: 999,
    paddingVertical: 11,
    paddingHorizontal: 13,
    alignItems: "center",
  },
  dgisBtnText: {
    color: "#020617",
    fontSize: 12,
    fontWeight: "900",
  },
  waBtn: {
    backgroundColor: "rgba(37,211,102,0.2)",
    borderColor: "rgba(37,211,102,0.45)",
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  waBtnText: {
    fontSize: 13,
  },
});
