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
          backgroundColor: "#060d18",
        },
        headerTintColor: "#FFFFFF",
        headerTitleStyle: {
          fontWeight: "800",
        },
        tabBarActiveTintColor: BRAND_COLORS.accent,
        tabBarInactiveTintColor: "#94A3B8",
        tabBarStyle: {
          backgroundColor: "#060d18",
          borderTopColor: "rgba(255,255,255,0.12)",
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
            <Ionicons name="bonfire-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="trips"
        options={{
          title: dict.nav.planner,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="sparkles-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
