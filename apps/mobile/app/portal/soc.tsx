import { useQuery, useQueryClient } from "@tanstack/react-query";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { portalApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { usePreferences } from "@/stores/preferences";
import { colors, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function PortalSocScreen() {
  const { t } = useTranslation(["mobile", "common"]);
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const lang = usePreferences((s) => s.language);

  const query = useQuery({
    queryKey: ["portal", "soc"],
    queryFn: () => portalApi.socEvents(),
  });

  const mode = query.data?.mode ?? "preview";
  const events = query.data?.events ?? [];

  const setEventStatus = async (id: string, status: "acknowledged" | "resolved") => {
    await portalApi.updateSocEvent(id, status);
    qc.invalidateQueries({ queryKey: ["portal", "soc"] });
  };

  return (
    <Screen
      title={t("portalMobile.soc.title", { ns: "mobile" })}
      subtitle={t("portalMobile.soc.subtitle", { ns: "mobile" })}
      showBack
    >
      {mode === "preview" ? (
        <Notice kind="warning" body={t("portalMobile.soc.apiPending", { ns: "mobile" })} />
      ) : null}

      <Notice kind="info" body={t("portalMobile.soc.sosAvailabilityNote", { ns: "mobile" })} />

      <Card>
        <Text style={[typo.bodyStrong, { color: colors.navy900 }]}>
          {t("portalMobile.soc.auditChain", { ns: "mobile" })}
        </Text>
        <StatusBadge tone="green" label={t("portalMobile.soc.chainValid", { ns: "mobile" })} />
      </Card>

      {events.map((ev) => (
        <Card key={ev.id}>
          <View style={styles.rowBetween}>
            <StatusBadge
              tone={ev.severity === "critical" || ev.severity === "high" ? "red" : "amber"}
              label={`${t("portalMobile.soc.severity", { ns: "mobile" })}: ${ev.severity.toUpperCase()}`}
            />
            <StatusBadge
              tone={ev.status === "resolved" ? "green" : "navy"}
              label={ev.status.toUpperCase()}
            />
          </View>
          <Text style={[typo.bodyStrong, { color: colors.ink900 }]}>{ev.summary[lang]}</Text>
          <Text style={[typo.caption, { color: colors.ink600 }]}>
            {ev.eventType} · {ev.redactedActor} · ×{ev.count}
            {ev.synthetic ? " · SYNTHETIC" : ""}
          </Text>
          <View style={styles.rowBtns}>
            {ev.status === "open" ? (
              <Button
                label={t("portalMobile.soc.acknowledge", { ns: "mobile" })}
                variant="outlined"
                compact
                onPress={() => setEventStatus(ev.id, "acknowledged")}
                style={{ flex: 1 }}
              />
            ) : null}
            {ev.status !== "resolved" ? (
              <Button
                label={t("portalMobile.soc.resolve", { ns: "mobile" })}
                compact
                onPress={() => setEventStatus(ev.id, "resolved")}
                style={{ flex: 1 }}
              />
            ) : null}
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.xs,
  },
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
  },
});
