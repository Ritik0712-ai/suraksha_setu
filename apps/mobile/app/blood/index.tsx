import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { donorsApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { CONSTANTS, type BloodGroup } from "@/config/constants";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { showToast } from "@/stores/toast";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openDialer } from "@/utils/device";
import { formatDistance } from "@/utils/geo";

export default function BloodSearchScreen() {
  const { t } = useTranslation(["blood", "common"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);

  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [includeCompatible, setIncludeCompatible] = useState(true);
  const [revealed, setRevealed] = useState<Record<string, string>>({});

  const query = useQuery({
    queryKey: ["donors", "search", bloodGroup, radiusKm, includeCompatible],
    queryFn: () => donorsApi.search({ bloodGroup, radiusKm, includeCompatible }),
  });

  const donors = query.data?.donors ?? [];

  const reveal = async (donorId: string) => {
    try {
      const res = await donorsApi.reveal(donorId, bloodGroup);
      setRevealed((prev) => ({ ...prev, [donorId]: res.phone }));
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    }
  };

  return (
    <Screen title={t("modules.blood", { ns: "common" })} showBack>
      <Button
        label={lang === "hi" ? "रक्तदाता बनें / मेरी प्रोफ़ाइल" : "Become a donor / My donor profile"}
        variant="outlined"
        compact
        onPress={() => router.push("/blood/donor")}
      />

      <Card>
        <ChipGroup
          label={lang === "hi" ? "रक्त समूह चुनें" : "Blood group needed"}
          value={bloodGroup}
          onChange={setBloodGroup}
          options={CONSTANTS.bloodGroups.map((bg) => ({ value: bg, label: bg }))}
        />
        <ChipGroup
          label={lang === "hi" ? "दूरी (किमी)" : "Radius (km)"}
          value={radiusKm}
          onChange={setRadiusKm}
          options={[5, 10, 25, 50].map((r) => ({ value: r, label: `${r} km` }))}
        />
        <Button
          label={
            includeCompatible
              ? lang === "hi"
                ? "✓ संगत रक्त समूह शामिल हैं"
                : "✓ Including compatible blood groups"
              : lang === "hi"
                ? "केवल समान रक्त समूह"
                : "Exact blood group only"
          }
          variant="ghost"
          compact
          onPress={() => setIncludeCompatible((v) => !v)}
        />
      </Card>

      <Notice
        kind="info"
        body={
          lang === "hi"
            ? "निजता सुरक्षा: फ़ोन नंबर छिपे रहते हैं। प्रतिदिन अधिकतम 10 नंबर देखे जा सकते हैं (लॉग सहित)।"
            : "Privacy protection: phone numbers stay masked. Up to 10 audited reveals per day."
        }
      />

      {donors.length === 0 && !query.isLoading ? (
        <Notice
          kind="warning"
          body={
            lang === "hi"
              ? "इस दायरे में उपलब्ध रक्तदाता नहीं मिले। दूरी बढ़ाएँ या 108 / ब्लड बैंक पर कॉल करें।"
              : "No available donors found in this radius. Try a larger radius or call 108."
          }
        />
      ) : (
        donors.map((d) => {
          const phone = revealed[d.id];
          return (
            <Card key={d.id}>
              <View style={styles.rowBetween}>
                <Text style={[typo.h3, { color: c.navy900 }]}>{d.displayName}</Text>
                <StatusBadge tone="red" label={d.bloodGroup} />
              </View>
              <Text style={[typo.bodySmall, { color: c.ink600 }]}>
                {pickLocalized(d.village, lang)} · {formatDistance(d.distanceM, lang)}
              </Text>
              <Text style={[typo.bodyStrong, { color: c.ink900 }]}>
                {phone || d.maskedPhone || "XX-XXXX-XXXX"}
              </Text>
              {phone ? (
                <Button
                  label={t("actions.call", { ns: "common", number: phone })}
                  variant="danger"
                  compact
                  onPress={() => openDialer(phone)}
                />
              ) : (
                <Button
                  label={lang === "hi" ? "फ़ोन नंबर देखें (लॉग होगा)" : "Reveal phone number (logged)"}
                  variant="outlined"
                  compact
                  onPress={() => reveal(d.id)}
                />
              )}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
