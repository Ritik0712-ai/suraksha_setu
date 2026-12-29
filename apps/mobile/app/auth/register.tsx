import { MaterialIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { authApi, jurisdictionsApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { CONSTANTS, type Gender } from "@/config/constants";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { showToast } from "@/stores/toast";
import { colors, radii, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function RegisterScreen() {
  const { t } = useTranslation(["auth", "common"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const lang = usePreferences((s) => s.language);
  const setSession = useSession((s) => s.setSession);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [villageQuery, setVillageQuery] = useState("");
  const [jurisdictionId, setJurisdictionId] = useState<string | undefined>(undefined);
  const [otherVillageMode, setOtherVillageMode] = useState(false);
  const [villageOther, setVillageOther] = useState("");
  const [gender, setGender] = useState<Gender | undefined>(undefined);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const villagesQuery = useQuery({
    queryKey: ["jurisdictions", "village", villageQuery],
    queryFn: () => jurisdictionsApi.search({ type: "village", q: villageQuery || undefined }),
  });

  const submit = async () => {
    setError(null);
    if (name.trim().length < 2) {
      setError(t("errors.invalid_name", { ns: "common" }));
      return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      setError(t("errors.invalid_phone", { ns: "common" }));
      return;
    }
    if (password.length < 8 || /^\d+$/.test(password)) {
      setError(
        password.length < 8
          ? t("errors.password_too_short", { ns: "common" })
          : t("errors.only_digits", { ns: "common" }),
      );
      return;
    }
    if (!jurisdictionId && (!otherVillageMode || villageOther.trim().length < 2)) {
      setError(t("errors.village_required", { ns: "common" }));
      return;
    }
    if (!consent) {
      setError(t("errors.consent_required", { ns: "common" }));
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.register({
        name: name.trim(),
        phone,
        password,
        jurisdictionId: otherVillageMode ? undefined : jurisdictionId,
        villageOther: otherVillageMode ? villageOther.trim() : undefined,
        language: lang,
        gender,
        consent: true,
      });
      await setSession(res);
      showToast(t("toast.saved", { ns: "common" }), "success");
      router.replace("/(tabs)");
    } catch (err) {
      const e = normalizeApiError(err);
      setError(e.message || t("states.serverError", { ns: "common" }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title={t("register.title", { ns: "auth" })} showBack>
      <Card>
        {error ? <Notice kind="error" body={error} /> : null}
        <Input
          label={t("fields.name", { ns: "auth" })}
          value={name}
          onChangeText={setName}
          required
        />
        <Input
          label={t("fields.phone", { ns: "auth" })}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="98XXXXXXXX"
          maxLength={14}
          required
        />
        <Input
          label={t("fields.password", { ns: "auth" })}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          helper={t("errors.password_too_short", { ns: "common" })}
          required
        />

        {/* Village picker */}
        <Input
          label={t("fields.village", { ns: "auth" })}
          value={villageQuery}
          onChangeText={setVillageQuery}
          placeholder="Mahodiya / महोदिया"
        />

        {!otherVillageMode ? (
          <View style={styles.villageList}>
            {(villagesQuery.data ?? []).slice(0, 6).map((j) => {
              const selected = jurisdictionId === j.id;
              return (
                <Pressable
                  key={j.id}
                  onPress={() => setJurisdictionId(j.id)}
                  style={[
                    styles.villageChip,
                    {
                      backgroundColor: selected ? colors.navy700 : colors.surface,
                      borderColor: selected ? colors.navy700 : colors.lineSoft,
                    },
                  ]}
                >
                  <Text style={[typo.bodySmall, { color: selected ? colors.white : colors.ink900 }]}>
                    {pickLocalized(j.name, lang)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <Pressable
          onPress={() => {
            setOtherVillageMode((v) => !v);
            setJurisdictionId(undefined);
          }}
          style={styles.checkRow}
        >
          <MaterialIcons
            name={otherVillageMode ? "check-box" : "check-box-outline-blank"}
            size={24}
            color={colors.navy700}
          />
          <Text style={[typo.bodySmall, { color: colors.ink900, flex: 1 }]}>
            {t("register.notListed", { ns: "auth", defaultValue: "My village is not listed" })}
          </Text>
        </Pressable>

        {otherVillageMode ? (
          <Input
            label={t("fields.villageOther", { ns: "auth", defaultValue: "Village name" })}
            value={villageOther}
            onChangeText={setVillageOther}
            required
          />
        ) : null}

        <ChipGroup
          label={t("fields.gender", { ns: "auth", defaultValue: "Gender (optional)" })}
          value={gender}
          onChange={setGender}
          options={CONSTANTS.genders.map((g) => ({
            value: g,
            label: t(`genders.${g}`, { ns: "auth", defaultValue: g }),
          }))}
        />

        <Pressable onPress={() => setConsent((v) => !v)} style={styles.checkRow}>
          <MaterialIcons
            name={consent ? "check-box" : "check-box-outline-blank"}
            size={26}
            color={colors.navy700}
          />
          <Text style={[typo.bodySmall, { color: colors.ink900, flex: 1 }]}>
            {t("register.consent", {
              ns: "auth",
              defaultValue:
                "I agree to Suraksha Setu's privacy notice and understand this is an independent student project.",
            })}
          </Text>
        </Pressable>

        <Button
          label={t("actions.register", { ns: "common" })}
          onPress={submit}
          loading={loading}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  villageList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  villageChip: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: "center",
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 44,
  },
});
