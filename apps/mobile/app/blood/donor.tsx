import { MaterialIcons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text } from "react-native";
import { normalizeApiError } from "@/api/client";
import { donorsApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { CONSTANTS, type BloodGroup } from "@/config/constants";
import { usePreferences } from "@/stores/preferences";
import { showToast } from "@/stores/toast";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function DonorProfileScreen() {
  const { t } = useTranslation(["blood", "common"]);
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);

  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [available, setAvailable] = useState(true);
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ["donors", "me"],
    queryFn: () => donorsApi.me(),
    retry: false,
  });

  useEffect(() => {
    if (query.data) {
      setBloodGroup(query.data.bloodGroup);
      setAvailable(query.data.available);
      setConsent(true);
    }
  }, [query.data]);

  const save = async () => {
    if (!consent) {
      showToast(t("errors.consent_required", { ns: "common" }), "warning");
      return;
    }
    setSaving(true);
    try {
      await donorsApi.save({
        bloodGroup,
        lastDonatedAt: null,
        location: null,
        available,
        consent: true,
      });
      qc.invalidateQueries({ queryKey: ["donors"] });
      showToast(t("toast.saved", { ns: "common" }), "success");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    await donorsApi.remove().catch(() => {});
    qc.invalidateQueries({ queryKey: ["donors"] });
    showToast(t("toast.deleted", { ns: "common" }), "info");
  };

  return (
    <Screen title={lang === "hi" ? "मेरी रक्तदाता प्रोफ़ाइल" : "My blood donor profile"} showBack>
      {query.data ? (
        <Card>
          <StatusBadge
            tone={query.data.available ? "green" : "amber"}
            label={
              query.data.available
                ? lang === "hi"
                  ? "उपलब्ध"
                  : "Available to donate"
                : lang === "hi"
                  ? "छिपा हुआ"
                  : "Hidden"
            }
          />
          <Text style={[typo.bodySmall, { color: c.ink600 }]}>
            {lang === "hi"
              ? `इस महीने आपका नंबर ${query.data.viewsThisMonth} लोगों ने देखा।`
              : `Your number was viewed ${query.data.viewsThisMonth} time(s) this month.`}
          </Text>
        </Card>
      ) : null}

      <Card>
        <ChipGroup
          label={lang === "hi" ? "आपका रक्त समूह" : "Your blood group"}
          value={bloodGroup}
          onChange={setBloodGroup}
          options={CONSTANTS.bloodGroups.map((bg) => ({ value: bg, label: bg }))}
        />

        <Pressable onPress={() => setAvailable((v) => !v)} style={styles.checkRow}>
          <MaterialIcons
            name={available ? "check-box" : "check-box-outline-blank"}
            size={24}
            color={c.navy700}
          />
          <Text style={[typo.body, { color: c.ink900, flex: 1 }]}>
            {lang === "hi" ? "रक्तदान खोज में उपलब्ध दिखाएँ" : "Show as available in donor search"}
          </Text>
        </Pressable>

        <Pressable onPress={() => setConsent((v) => !v)} style={styles.checkRow}>
          <MaterialIcons
            name={consent ? "check-box" : "check-box-outline-blank"}
            size={24}
            color={c.navy700}
          />
          <Text style={[typo.bodySmall, { color: c.ink900, flex: 1 }]}>
            {lang === "hi"
              ? "मैं स्वेच्छा से रक्तदाता के रूप में जुड़ रहा/रही हूँ और समझता/समझती हूँ कि ज़रूरतमंद लॉग के साथ मेरा नंबर देख सकते हैं।"
              : "I voluntarily consent to register as a blood donor and allow logged number reveals to signed-in citizens."}
          </Text>
        </Pressable>

        <Button label={t("actions.save", { ns: "common" })} loading={saving} onPress={save} />
        {query.data ? (
          <Button
            label={lang === "hi" ? "रक्तदाता सूची से हटाएँ" : "Remove donor profile"}
            variant="dangerOutlined"
            compact
            onPress={remove}
          />
        ) : null}
      </Card>
      <Notice
        kind="info"
        body={
          lang === "hi"
            ? "रक्तदान के बाद 90 दिन तक आपका नाम अपने-आप सुरक्षित अंतराल में रहता है।"
            : "A 90-day recovery gap is automatically enforced after a recorded donation."
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 44,
  },
});
