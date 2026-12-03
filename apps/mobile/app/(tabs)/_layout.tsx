import { Ionicons } from "@expo/vector-icons";
import { BRAND_COLORS } from "@sapargo/shared";
import { Tabs } from "expo-router";
import React from "react";
import { useLocale } from "@/i18n/LocaleProvider";

export default function TabsLayout() {
  const { dict } = useLocale();

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: BRAND_COLORS.primary,
        },
        headerTintColor: "#FFFFFF",
        headerTitleStyle: {
          fontWeight: "700",
        },
        tabBarActiveTintColor: BRAND_COLORS.primary,
        tabBarInactiveTintColor: "#64748B",
        tabBarStyle: {
          backgroundColor: BRAND_COLORS.surfaceLight,
          borderTopColor: BRAND_COLORS.borderLight,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: dict.tabs.explore,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="compass-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="rides"
        options={{
          title: dict.tabs.rides,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="car-sport-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: dict.tabs.map,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="map-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="stays"
        options={{
          title: dict.tabs.stays,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="document-text-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="trips"
        options={{
          title: dict.tabs.trips,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="briefcase-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
