import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { authApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { env } from "@/config/env";
import { isStaffUser, useSession } from "@/stores/session";
import { showToast } from "@/stores/toast";
import { colors, radii, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function LoginScreen() {
  const { t } = useTranslation(["auth", "common", "mobile"]);
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const typo = useScaledTypography();

  const setSession = useSession((s) => s.setSession);
  const knownAccounts = useSession((s) => s.knownAccounts);
  const removeKnownAccount = useSession((s) => s.removeKnownAccount);

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [needMfa, setNeedMfa] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setError(t("errors.invalid_phone", { ns: "common" }));
      return;
    }
    if (!password) {
      setError(t("errors.required", { ns: "common" }));
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.login({
        phone,
        password,
        ...(mfaCode.trim() ? { mfaCode: mfaCode.trim() } : {}),
      });
      await setSession(res);
      showToast(t("login.title", { ns: "auth" }), "success");
      if (isStaffUser(res.user)) {
        router.replace("/portal");
      } else if (next && next.startsWith("/")) {
        router.replace(next as never);
      } else {
        router.replace("/(tabs)");
      }
    } catch (err) {
      const e = normalizeApiError(err);
      if (e.code === "MFA_REQUIRED" || e.message?.toLowerCase().includes("mfa")) {
        setNeedMfa(true);
      }
      setError(e.message || t("states.networkError", { ns: "common" }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title={t("login.title", { ns: "auth" })} showBack>
      {!env.useMocks && !env.flags.nativeAuth ? (
        <Notice kind="info" body={t("nativeAuthPending", { ns: "mobile" })} />
      ) : null}

      {/* "Who is using the phone?" citizen account switcher (names & numbers only, never tokens/passwords) */}
      {knownAccounts.length > 0 ? (
        <Card>
          <Text style={[typo.bodyStrong, { color: colors.navy900 }]}>
            {t("switcher.title", { ns: "auth", defaultValue: "Who is using this phone?" })}
          </Text>
          <View style={{ gap: spacing.xs }}>
            {knownAccounts.map((acc) => (
              <View key={acc.id} style={styles.accountRow}>
                <Pressable
                  onPress={() => setPhone(acc.phone.replace(/^\+91/, ""))}
                  style={styles.accountSelect}
                >
                  <MaterialIcons name="person" size={20} color={colors.navy700} />
                  <View style={{ flex: 1 }}>
                    <Text style={[typo.bodyStrong, { color: colors.ink900 }]}>{acc.name}</Text>
                    <Text style={[typo.caption, { color: colors.ink600 }]}>{acc.phone}</Text>
                  </View>
                </Pressable>
                <Pressable
                  accessibilityLabel={t("actions.delete", { ns: "common" })}
                  onPress={() => removeKnownAccount(acc.id)}
                  style={styles.removeBtn}
                >
                  <MaterialIcons name="close" size={20} color={colors.ink600} />
                </Pressable>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      <Card>
        {error ? <Notice kind="error" body={error} /> : null}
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
          secureTextEntry={!showPw}
          autoCapitalize="none"
          required
        />
        {needMfa ? (
          <Input
            label={t("fields.mfaCode", {
              ns: "auth",
              defaultValue: "Staff MFA / recovery code",
            })}
            value={mfaCode}
            onChangeText={setMfaCode}
            autoCapitalize="none"
            maxLength={32}
            required
          />
        ) : null}
        <Pressable onPress={() => setShowPw((v) => !v)} style={styles.toggleRow}>
          <MaterialIcons
            name={showPw ? "visibility-off" : "visibility"}
            size={20}
            color={colors.navy700}
          />
          <Text style={[typo.bodySmall, { color: colors.navy700, fontWeight: "600" }]}>
            {showPw
              ? t("actions.hidePassword", { ns: "common" })
              : t("actions.showPassword", { ns: "common" })}
          </Text>
        </Pressable>

        <Button
          label={t("actions.logIn", { ns: "common" })}
          onPress={submit}
          loading={loading}
        />

        {env.useMocks ? (
          <View style={styles.demoHelpers}>
            <Button
              label="Demo Citizen (9800000001)"
              variant="outlined"
              compact
              onPress={() => {
                setPhone("9800000001");
                setPassword("DemoPass123");
              }}
            />
            <Button
              label="Demo Officer (9800000099)"
              variant="outlined"
              compact
              onPress={() => {
                setPhone("9800000099");
                setPassword("DemoPass123");
              }}
            />
          </View>
        ) : null}

        <Button
          label={t("login.forgot", { ns: "auth" })}
          variant="ghost"
          compact
          onPress={() => router.push("/auth/forgot")}
        />
      </Card>

      <Button
        label={t("actions.register", { ns: "common" })}
        variant="outlined"
        onPress={() => router.push("/auth/register")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.lineSoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  accountSelect: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 44,
  },
  removeBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 40,
  },
  demoHelpers: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
