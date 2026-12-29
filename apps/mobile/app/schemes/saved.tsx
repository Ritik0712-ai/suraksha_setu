import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text } from "react-native";
import { schemesApi } from "@/api/endpoints";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { colors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function SavedSchemesScreen() {
  const { t } = useTranslation(["schemes", "home"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const lang = usePreferences((s) => s.language);

  const query = useQuery({
    queryKey: ["schemes", "saved"],
    queryFn: () => schemesApi.saved(),
  });

  const items = query.data ?? [];

  return (
    <Screen title={t("saved.title", { ns: "schemes", defaultValue: "Saved schemes" })} showBack>
      {items.length === 0 && !query.isLoading ? (
        <Notice
          kind="info"
          body={
            lang === "hi"
              ? "अभी तक कोई योजना सेव नहीं की गई है।"
              : "You haven't saved any schemes yet."
          }
        />
      ) : (
        items.map((item) => (
          <Pressable key={item.id} onPress={() => router.push(`/schemes/${item.slug}`)}>
            <Card>
              <Text style={[typo.h3, { color: colors.navy900 }]}>
                {pickLocalized(item.name, lang)}
              </Text>
              <StatusBadge
                tone={item.documentsReady === item.documentsTotal ? "green" : "amber"}
                label={t("reminders.ready", {
                  ns: "home",
                  ready: item.documentsReady,
                  total: item.documentsTotal,
                })}
              />
              {item.missingDocuments.length > 0 ? (
                <Text style={[typo.bodySmall, { color: colors.saffron700 }]}>
                  {t("reminders.need", {
                    ns: "home",
                    list: item.missingDocuments.map((d) => pickLocalized(d.label, lang)).join(", "),
                  })}
                </Text>
              ) : null}
            </Card>
          </Pressable>
        ))
      )}
    </Screen>
  );
}
