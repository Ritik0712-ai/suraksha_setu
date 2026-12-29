import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { portalApi } from "@/api/endpoints";
import type { AuditIntegrityResult } from "@/api/types";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { env } from "@/config/env";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { showToast } from "@/stores/toast";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function PortalSocScreen() {
  const { t } = useTranslation(["mobile", "common"]);
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const user = useSession((s) => s.user);
  const canAccess = user?.role === "admin" || env.useMocks;

  const [verifying, setVerifying] = useState(false);
  const [integrity, setIntegrity] = useState<AuditIntegrityResult | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["portal", "soc"],
    queryFn: () => portalApi.socEvents(),
    enabled: canAccess,
  });

  if (!canAccess || (query.error && normalizeApiError(query.error).status === 403)) {
    return (
      <Screen
        title={t("portalMobile.soc.title", { ns: "mobile" })}
        subtitle={t("portalMobile.soc.subtitle", { ns: "mobile" })}
        showBack
      >
        <Notice kind="error" body={t("portalMobile.soc.adminOnly", { ns: "mobile" })} />
      </Screen>
    );
  }

  const mode = query.data?.mode ?? "preview";
  const events = query.data?.events ?? [];

  const setEventStatus = async (id: string, status: "acknowledged" | "resolved") => {
    try {
      await portalApi.updateSocEvent(id, status);
      qc.invalidateQueries({ queryKey: ["portal", "soc"] });
    } catch (err) {
      showToast(
        normalizeApiError(err).message || t("states.serverError", { ns: "common" }),
        "error",
      );
    }
  };

  const runIntegrityCheck = async () => {
    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await portalApi.verifyAuditIntegrity();
      setIntegrity(res);
    } catch (err) {
      setVerifyError(normalizeApiError(err).message || t("states.serverError", { ns: "common" }));
    } finally {
      setVerifying(false);
    }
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
        <Text style={[typo.bodyStrong, { color: c.navy900 }]}>
          {t("portalMobile.soc.auditChain", { ns: "mobile" })}
        </Text>
        {integrity ? (
          <StatusBadge
            tone={integrity.valid ? "green" : "red"}
            label={
              integrity.valid
                ? `${t("portalMobile.soc.chainValidLive", { ns: "mobile", count: integrity.checked })}${integrity.checkpoint ? ` · seq #${integrity.checkpoint.seq}` : ""}`
                : `${t("portalMobile.soc.chainInvalid", { ns: "mobile" })}${integrity.issue ? ` (${integrity.issue.reason} · #${integrity.issue.at})` : ""}`
            }
          />
        ) : (
          <StatusBadge
            tone="navy"
            label={
              mode === "api"
                ? t("portalMobile.soc.chainReady", { ns: "mobile" })
                : t("portalMobile.soc.chainValid", { ns: "mobile" })
            }
          />
        )}
        {verifyError ? <Notice kind="error" body={verifyError} /> : null}
        <Button
          label={t("portalMobile.soc.verifyBtn", { ns: "mobile" })}
          variant="outlined"
          compact
          loading={verifying}
          onPress={runIntegrityCheck}
        />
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
          <Text style={[typo.bodyStrong, { color: c.ink900 }]}>{ev.summary[lang]}</Text>
          <Text style={[typo.caption, { color: c.ink600 }]}>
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
