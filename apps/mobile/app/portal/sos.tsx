import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { portalApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { NativeOsmMap } from "@/components/NativeOsmMap";
import { Screen } from "@/components/Screen";
import { MAHODIYA_CENTROID } from "@/config/constants";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { showToast } from "@/stores/toast";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openDialer } from "@/utils/device";

export default function PortalLiveSosScreen() {
  const { t } = useTranslation(["mobile", "common", "sos"]);
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);

  const [windowMode, setWindowMode] = useState<"active" | "24h">("active");
  const [revealed, setRevealed] = useState<Record<string, string>>({});

  const query = useQuery({
    queryKey: ["portal", "sos", windowMode],
    queryFn: () => portalApi.sosActive(windowMode === "24h" ? { window: "24h" } : undefined),
    refetchInterval: 15_000,
  });

  const alerts = query.data ?? [];
  const firstLoc = alerts.find((a) => a.lastLocation)?.lastLocation ?? MAHODIYA_CENTROID;

  const ack = async (id: string) => {
    try {
      await portalApi.sosAcknowledge(id);
      qc.invalidateQueries({ queryKey: ["portal", "sos"] });
      showToast(lang === "hi" ? "SOS स्वीकार किया गया" : "SOS acknowledged", "success");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    }
  };

  const closeSos = async (id: string) => {
    try {
      await portalApi.sosClose(id, { outcome: "responder_reached" });
      qc.invalidateQueries({ queryKey: ["portal", "sos"] });
      showToast(t("toast.saved", { ns: "common" }), "info");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    }
  };

  const revealPhone = async (id: string) => {
    try {
      const r = await portalApi.sosRevealPhone(id, { target: "user" });
      setRevealed((prev) => ({ ...prev, [id]: r.phone }));
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    }
  };

  return (
    <Screen title={t("portalMobile.tabs.sos", { ns: "mobile" })} showBack>
      <ChipGroup
        value={windowMode}
        onChange={setWindowMode}
        options={[
          { value: "active", label: lang === "hi" ? "सक्रिय SOS" : "Active now" },
          { value: "24h", label: lang === "hi" ? "पिछले 24 घंटे" : "Last 24h" },
        ]}
      />

      <NativeOsmMap
        center={firstLoc}
        markers={alerts
          .filter((a) => a.lastLocation)
          .map((a) => ({
            id: a.id,
            lat: a.lastLocation!.lat,
            lng: a.lastLocation!.lng,
            color: a.status === "ACTIVE" ? c.sos : c.amber700,
          }))}
        zoom={13}
        height={220}
      />

      {alerts.length === 0 ? (
        <Notice
          kind="success"
          body={lang === "hi" ? "इस समय कोई सक्रिय SOS नहीं है।" : "No SOS alerts in this window."}
        />
      ) : (
        alerts.map((a) => (
          <Card key={a.id} style={a.status === "ACTIVE" ? { borderColor: c.sos, borderWidth: 2 } : undefined}>
            <View style={styles.rowBetween}>
              <Text style={[typo.h3, { color: c.navy900, flex: 1, flexShrink: 1 }]}>
                {a.user.name}
              </Text>
              <StatusBadge
                tone={a.status === "ACTIVE" ? "red" : a.status === "ACKNOWLEDGED" ? "amber" : "green"}
                label={t(
                  `status.SOS_${a.status === "RESOLVED_SAFE" ? "RESOLVED" : a.status}`,
                  { ns: "common", defaultValue: a.status.replace(/_/g, " ") },
                )}
              />
            </View>
            <Text style={[typo.bodySmall, { color: c.ink600 }]}>
              {pickLocalized(a.village, lang)} · {revealed[a.id] || a.user.maskedPhone || "Masked"}
            </Text>
            <View style={styles.rowBtns}>
              {a.status === "ACTIVE" ? (
                <Button
                  label={lang === "hi" ? "स्वीकार करें" : "Acknowledge"}
                  variant="danger"
                  compact
                  onPress={() => ack(a.id)}
                  style={{ flex: 1 }}
                />
              ) : null}
              {a.status === "ACTIVE" || a.status === "ACKNOWLEDGED" ? (
                <Button
                  label={lang === "hi" ? "बंद करें" : "Close (reached)"}
                  variant="outlined"
                  compact
                  onPress={() => closeSos(a.id)}
                  style={{ flex: 1 }}
                />
              ) : null}
            </View>
            {revealed[a.id] ? (
              <Button
                label={t("actions.call", { ns: "common", number: revealed[a.id] })}
                variant="dangerOutlined"
                compact
                onPress={() => openDialer(revealed[a.id])}
              />
            ) : (
              <Button
                label={lang === "hi" ? "फ़ोन नंबर देखें (ऑडिट लॉग)" : "Reveal phone (audited)"}
                variant="ghost"
                compact
                onPress={() => revealPhone(a.id)}
              />
            )}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.xs,
  },
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
  },
});
