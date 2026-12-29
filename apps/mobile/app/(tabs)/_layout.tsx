import { MaterialIcons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/tokens";

export default function CitizenTabsLayout() {
  const { t } = useTranslation("common");
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.navy700,
        tabBarInactiveTintColor: colors.ink600,
        tabBarStyle: {
          height: 60 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
          backgroundColor: colors.white,
          borderTopColor: colors.lineSoft,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("nav.home"),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="home" size={size} color={String(color ?? colors.ink600)} />
          ),
        }}
      />
      <Tabs.Screen
        name="schemes"
        options={{
          title: t("nav.schemes"),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons
              name="volunteer-activism"
              size={size}
              color={String(color ?? colors.ink600)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="sos-tab"
        options={{
          title: t("nav.sos"),
          tabBarActiveTintColor: colors.sos,
          tabBarIcon: () => (
            <View style={styles.sosBadge}>
              <MaterialIcons name="sos" size={24} color={colors.white} />
            </View>
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            router.push("/sos");
          },
        }}
      />
      <Tabs.Screen
        name="sahayak"
        options={{
          title: t("nav.sahayak"),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="chat" size={size} color={String(color ?? colors.ink600)} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("nav.profile"),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="person" size={size} color={String(color ?? colors.ink600)} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  sosBadge: {
    width: 44,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.sos,
    alignItems: "center",
    justifyContent: "center",
  },
});
