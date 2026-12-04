import { localizeRegion, pickLocalizedField } from "@sapargo/i18n";
import {
  BORDER_PERMIT_ZONES,
  BRAND_COLORS,
  CENTRAL_ASIA_ROUTES,
  COMBO_PACKAGES,
  VERIFIED_YURT_CAMPS,
  WINTER_PACKAGES,
  build2GisUrl,
  calculateBorderPermitQuote,
  type BorderPermitZoneCode,
} from "@sapargo/shared";
import React, { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocale } from "@/i18n/LocaleProvider";

type StaysSubTab = "yurts" | "winter" | "combos" | "permits" | "centralAsia";

const WHATSAPP_NUMBER = "996709391777";

export default function StaysWinterPermitsScreen() {
  const { locale, dict, isRtl } = useLocale();
  const rowDir = isRtl ? "row-reverse" : "row";
  const textAlign = isRtl ? "right" : "left";

  const [subTab, setSubTab] = useState<StaysSubTab>("yurts");
  const [selectedCode, setSelectedCode] = useState<BorderPermitZoneCode>("NARYN_KELSUU");
  const [travelers, setTravelers] = useState(2);

  const selectedZone =
    BORDER_PERMIT_ZONES.find((z) => z.code === selectedCode) ?? BORDER_PERMIT_ZONES[0]!;
  const permitQuote = calculateBorderPermitQuote({
    travelersCount: travelers,
    agencyCostPerTravelerUsd: selectedZone.agencyCostUsd,
    serviceFeePerTravelerUsd: selectedZone.serviceFeeUsd,
  });

  function openWhatsApp(subject: string) {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      `SaparGo iOS (${locale.toUpperCase()}): ${subject}`,
    )}`;
    void Linking.openURL(url);
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* 4 Sub-Tabs: Yurts | Winter | Combos | Border Permit */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.tabRow, { flexDirection: rowDir }]}
      >
        {(
          [
            { id: "yurts", label: `⛺ ${dict.staysPage.tabYurts}` },
            { id: "winter", label: `❄️ ${dict.winterPage.filterSki}` },
            { id: "combos", label: `🎁 ${dict.staysPage.tabCombos}` },
            { id: "permits", label: `🛂 ${dict.nav.borderPermit}` },
            { id: "centralAsia", label: `🌍 Pamir & KZ` },
          ] as const
        ).map((item) => {
          const active = subTab === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setSubTab(item.id)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* TAB 1: VERIFIED YURT CAMPS */}
      {subTab === "yurts" &&
        VERIFIED_YURT_CAMPS.map((camp) => {
          const name = pickLocalizedField(camp.nameI18n, locale);
          return (
            <View key={camp.id} style={styles.card}>
              <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
                <Text style={styles.regionText}>
                  {localizeRegion(camp.region, locale)} • {camp.elevationMeters} m
                </Text>
                <Text style={styles.ratingText}>★ {camp.rating}</Text>
              </View>
              <Text style={[styles.cardTitle, { textAlign }]}>{name}</Text>
              <Text style={[styles.cardSubtitle, { textAlign }]}>
                {pickLocalizedField(camp.locationI18n, locale)}
              </Text>
              <Text style={[styles.honestBox, { textAlign }]}>
                {pickLocalizedField(camp.honestNoteI18n, locale)}
              </Text>

              <View style={[styles.footerRow, { flexDirection: rowDir }]}>
                <Text style={styles.priceText}>
                  ${camp.pricePerPersonUsd}{" "}
                  <Text style={styles.priceUnit}>{dict.staysPage.perPersonNight}</Text>
                </Text>
                <View style={[styles.btnGroup, { flexDirection: rowDir }]}>
                  <Pressable
                    onPress={() =>
                      void Linking.openURL(build2GisUrl(camp.latitude, camp.longitude))
                    }
                    style={styles.dgisBtn}
                  >
                    <Text style={styles.dgisText}>2GIS</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => openWhatsApp(name)}
                    style={styles.bookBtn}
                  >
                    <Text style={styles.bookBtnText}>{dict.staysPage.bookNow}</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}

      {/* TAB 2: WINTER SKI & HOT SPRINGS */}
      {subTab === "winter" &&
        WINTER_PACKAGES.map((pkg) => {
          const title = pickLocalizedField(pkg.titleI18n, locale);
          return (
            <View key={pkg.id} style={[styles.card, styles.winterCard]}>
              <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
                <Text style={styles.winterBadge}>
                  ❄️ {localizeRegion(pkg.region, locale)} • {pkg.seasonMonths}
                </Text>
                <Text style={styles.regionText}>{pkg.elevationMeters} m</Text>
              </View>
              <Text style={[styles.cardTitle, { textAlign }]}>{title}</Text>
              <Text style={[styles.cardSubtitle, { textAlign }]}>
                {pickLocalizedField(pkg.subtitleI18n, locale)}
              </Text>
              <Text style={[styles.cardDesc, { textAlign }]}>
                {pickLocalizedField(pkg.descriptionI18n, locale)}
              </Text>

              <View style={[styles.footerRow, { flexDirection: rowDir }]}>
                <Text style={styles.priceText}>${pkg.pricePerPersonUsd}</Text>
                <View style={[styles.btnGroup, { flexDirection: rowDir }]}>
                  <Pressable
                    onPress={() =>
                      void Linking.openURL(build2GisUrl(pkg.latitude, pkg.longitude))
                    }
                    style={styles.dgisBtn}
                  >
                    <Text style={styles.dgisText}>2GIS</Text>
                  </Pressable>
                  <Pressable onPress={() => openWhatsApp(title)} style={styles.bookBtn}>
                    <Text style={styles.bookBtnText}>{dict.winterPage.bookWinter}</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}

      {/* TAB 3: COMBO PACKAGES */}
      {subTab === "combos" &&
        COMBO_PACKAGES.map((combo) => {
          const title = pickLocalizedField(combo.titleI18n, locale);
          return (
            <View key={combo.id} style={styles.card}>
              <Text style={[styles.comboSub, { textAlign }]}>
                {pickLocalizedField(combo.subtitleI18n, locale)}
              </Text>
              <Text style={[styles.cardTitle, { textAlign }]}>{title}</Text>
              {combo.includesI18n.map((inc, i) => (
                <Text key={i} style={[styles.includeLine, { textAlign }]}>
                  ✓ {pickLocalizedField(inc, locale)}
                </Text>
              ))}
              <View style={[styles.footerRow, { flexDirection: rowDir }]}>
                <Text style={styles.priceText}>
                  ${combo.pricePerPersonUsd}{" "}
                  <Text style={styles.strikePrice}>${combo.regularPriceUsd}</Text>
                </Text>
                <Pressable onPress={() => openWhatsApp(title)} style={styles.bookBtn}>
                  <Text style={styles.bookBtnText}>{dict.staysPage.bookNow}</Text>
                </Pressable>
              </View>
            </View>
          );
        })}

      {/* TAB 5: CENTRAL ASIA CROSS-BORDER 4x4 (Pamir M41 & Kazakhstan) */}
      {subTab === "centralAsia" &&
        CENTRAL_ASIA_ROUTES.map((route) => {
          const title = pickLocalizedField(route.titleI18n, locale);
          const perSeat = Math.round(route.fullVehicleUsd / route.maxSeats);
          return (
            <View key={route.id} style={styles.card}>
              <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
                <Text style={styles.regionText}>
                  {route.routeCode} • {route.durationDays}D • {route.maxElevationMeters} m
                </Text>
                <Text style={styles.ratingText}>
                  {pickLocalizedField(route.seasonI18n, locale)}
                </Text>
              </View>
              <Text style={[styles.cardTitle, { textAlign }]}>{title}</Text>
              <Text style={[styles.cardDesc, { textAlign }]}>
                {pickLocalizedField(route.summaryI18n, locale)}
              </Text>
              <Text style={[styles.includeLine, { textAlign, marginTop: 6 }]}>
                🛂 {pickLocalizedField(route.borderCrossingI18n, locale)}
              </Text>
              <View style={[styles.footerRow, { flexDirection: rowDir }]}>
                <Text style={styles.priceText}>
                  ${perSeat} <Text style={styles.priceUnit}>/ seat</Text>
                </Text>
                <View style={[styles.btnGroup, { flexDirection: rowDir }]}>
                  <Pressable
                    onPress={() => void Linking.openURL(build2GisUrl(route.latitude, route.longitude))}
                    style={styles.dgisBtn}
                  >
                    <Text style={styles.dgisText}>📍 2GIS</Text>
                  </Pressable>
                  <Pressable onPress={() => openWhatsApp(title)} style={styles.bookBtn}>
                    <Text style={styles.bookBtnText}>WhatsApp</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}

      {/* TAB 4: DUAL BORDER PERMIT (Official Portal + Concierge) */}
      {subTab === "permits" && (
        <>
          <View style={styles.card}>
            <Text style={[styles.cardTitle, { textAlign }]}>{dict.permitDual.diyTitle}</Text>
            <Text style={[styles.cardDesc, { textAlign }]}>{dict.permitDual.diySubtitle}</Text>
            <Pressable
              onPress={() => void Linking.openURL("https://portal.tunduk.kg")}
              style={[styles.dgisBtn, { marginTop: 10, alignSelf: "flex-start" }]}
            >
              <Text style={styles.dgisText}>🌐 {dict.permitDual.officialPortalBtn}</Text>
            </Pressable>
          </View>

          {BORDER_PERMIT_ZONES.map((zone) => {
            const active = zone.code === selectedCode;
            return (
              <Pressable
                key={zone.code}
                onPress={() => setSelectedCode(zone.code)}
                style={[styles.card, active && styles.cardActive]}
              >
                <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
                  <Text style={styles.regionText}>{localizeRegion(zone.region, locale)}</Text>
                  <Text style={styles.priceUnit}>
                    {pickLocalizedField(zone.processingDaysI18n, locale)}
                  </Text>
                </View>
                <Text style={[styles.cardTitle, { textAlign }]}>
                  {pickLocalizedField(zone.nameI18n, locale)}
                </Text>
              </Pressable>
            );
          })}

          <View style={[styles.card, styles.checkoutCard]}>
            <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
              {[1, 2, 3, 4].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setTravelers(n)}
                  style={[styles.countBtn, travelers === n && styles.countBtnActive]}
                >
                  <Text style={styles.countText}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <View style={[styles.rowBetween, { flexDirection: rowDir, marginTop: 12 }]}>
              <Text style={styles.cardSubtitle}>
                ${permitQuote.pricePerTravelerUsd} × {travelers}
              </Text>
              <Text style={styles.priceText}>${permitQuote.totalAmountUsd}</Text>
            </View>
            <Pressable
              onPress={() =>
                openWhatsApp(
                  `Border Permit: ${pickLocalizedField(selectedZone.nameI18n, locale)} (${travelers} pax, $${permitQuote.totalAmountUsd})`,
                )
              }
              style={[styles.bookBtn, { marginTop: 12, paddingVertical: 12, alignItems: "center" }]}
            >
              <Text style={styles.bookBtnText}>💬 WhatsApp — {dict.hero.ctaPermit}</Text>
            </Pressable>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060d18" },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  tabRow: { gap: 8, paddingBottom: 4 },
  tabBtn: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  tabBtnActive: { backgroundColor: BRAND_COLORS.accent, borderColor: BRAND_COLORS.accent },
  tabText: { color: "#CBD5E1", fontSize: 12, fontWeight: "700" },
  tabTextActive: { color: "#FFFFFF" },
  card: {
    backgroundColor: "#0c1829",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  winterCard: { borderColor: "rgba(56,189,248,0.3)" },
  cardActive: { borderColor: BRAND_COLORS.accent, borderWidth: 2 },
  checkoutCard: { backgroundColor: "#0F4C5C" },
  rowBetween: { justifyContent: "space-between", alignItems: "center", gap: 8 },
  regionText: { color: "#5EEAD4", fontSize: 11, fontWeight: "700" },
  winterBadge: { color: "#7DD3FC", fontSize: 11, fontWeight: "800" },
  ratingText: { color: "#FCD34D", fontSize: 12, fontWeight: "800" },
  cardTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "900", marginTop: 4 },
  cardSubtitle: { color: "#FDBA74", fontSize: 12, fontWeight: "600", marginTop: 2 },
  cardDesc: { color: "#CBD5E1", fontSize: 12, lineHeight: 18, marginTop: 6 },
  honestBox: {
    color: "#CBD5E1",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 8,
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 10,
    borderRadius: 12,
  },
  comboSub: { color: "#FDBA74", fontSize: 11, fontWeight: "800" },
  includeLine: { color: "#A7F3D0", fontSize: 12, marginTop: 5 },
  footerRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceText: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  priceUnit: { color: "#94A3B8", fontSize: 11, fontWeight: "500" },
  strikePrice: { color: "#94A3B8", fontSize: 13, textDecorationLine: "line-through" },
  btnGroup: { gap: 8, alignItems: "center" },
  dgisBtn: {
    backgroundColor: "#10B981",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dgisText: { color: "#020617", fontSize: 11, fontWeight: "900" },
  bookBtn: {
    backgroundColor: BRAND_COLORS.accent,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  bookBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  countBtn: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  countBtnActive: { backgroundColor: BRAND_COLORS.accent },
  countText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
});
