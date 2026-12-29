import { MaterialIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { authApi, usersApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { useOfflineQueue } from "@/stores/offlineQueue";
import { usePreferences } from "@/stores/preferences";
import { isSignedInStatus, isStaffUser, useSession } from "@/stores/session";
import { showToast } from "@/stores/toast";
import { colors, radii, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function ProfileScreen() {
  const { t } = useTranslation(["profile", "common", "mobile"]);
  const router = useRouter();
  const typo = useScaledTypography();

  const status = useSession((s) => s.status);
  const user = useSession((s) => s.user);
  const setGuest = useSession((s) => s.setGuest);
  const setUser = useSession((s) => s.setUser);
  const clearOffline = useOfflineQueue((s) => s.clearAllForLogout);

  const lang = usePreferences((s) => s.language);
  const setLanguage = usePreferences((s) => s.setLanguage);
  const textSize = usePreferences((s) => s.textSize);
  const setTextSize = usePreferences((s) => s.setTextSize);

  const [editName, setEditName] = useState(user?.name ?? "");
  const [savingName, setSavingName] = useState(false);
  const [deletePw, setDeletePw] = useState("");
  const [showDelete, setShowDelete] = useState(false);

  const signedIn = isSignedInStatus(status);
  const staff = isStaffUser(user);

  const sessionsQuery = useQuery({
    queryKey: ["auth", "native-sessions"],
    queryFn: () => authApi.nativeSessions(),
    enabled: status === "authed",
  });

  const handleLogout = async (allDevices = false) => {
    try {
      if (status === "authed") {
        if (allDevices) await authApi.logoutAll();
        else await authApi.logout();
      }
    } catch {
      // Clear local credentials even if network call fails
    }
    await clearOffline();
    await setGuest({ endedByUser: true });
    showToast(t("toast.loggedOut", { ns: "common" }), "info");
    router.replace("/(tabs)");
  };

  const handleSaveName = async () => {
    if (!editName.trim() || editName.trim().length < 2) return;
    setSavingName(true);
    try {
      const updated = await usersApi.update({ name: editName.trim(), language: lang, textSize });
      setUser(updated);
      showToast(t("toast.saved", { ns: "common" }), "success");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    } finally {
      setSavingName(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePw) return;
    try {
      await usersApi.remove({ password: deletePw });
      await clearOffline();
      await setGuest({ endedByUser: true });
      showToast(t("toast.deleted", { ns: "common" }), "info");
      router.replace("/(tabs)");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("errors.incorrect", { ns: "common" }), "error");
    }
  };

  return (
    <Screen title={t("header.profile", { ns: "common" })}>
      {/* Accessibility & Language Settings (always available for guests too) */}
      <Card>
        <ChipGroup
          label={t("languageToggleLabel", { ns: "common" })}
          value={lang}
          onChange={(l) => setLanguage(l)}
          options={[
            { value: "hi", label: "हिन्दी" },
            { value: "en", label: "English" },
          ]}
        />
        <ChipGroup
          label={t("header.textSize", { ns: "common" })}
          value={textSize}
          onChange={(sz) => setTextSize(sz)}
          options={[
            { value: "sm", label: `A- (${t("header.sizeSm", { ns: "common" })})` },
            { value: "md", label: `A (${t("header.sizeMd", { ns: "common" })})` },
            { value: "lg", label: `A+ (${t("header.sizeLg", { ns: "common" })})` },
          ]}
        />
      </Card>

      {!signedIn ? (
        <Card>
          <Text style={[typo.body, { color: colors.ink900 }]}>
            {t("account.text", { ns: "home", defaultValue: "Create an account or log in to manage contacts, complaints, and saved schemes." })}
          </Text>
          <View style={styles.rowBtns}>
            <Button
              label={t("actions.logIn", { ns: "common" })}
              onPress={() => router.push("/auth/login")}
              style={{ flex: 1 }}
            />
            <Button
              label={t("actions.register", { ns: "common" })}
              variant="outlined"
              onPress={() => router.push("/auth/register")}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      ) : (
        <>
          <Card>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[typo.h2, { color: colors.navy900 }]}>{user?.name}</Text>
                {user?.phone ? (
                  <Text style={[typo.bodySmall, { color: colors.ink600 }]}>{user.phone}</Text>
                ) : null}
              </View>
              <StatusBadge tone="navy" label={user?.role ?? "citizen"} />
            </View>

            {status === "authed" ? (
              <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
                <Input
                  label={t("fields.name", { ns: "auth", defaultValue: "Name" })}
                  value={editName || user?.name || ""}
                  onChangeText={setEditName}
                />
                <Button
                  label={t("actions.save", { ns: "common" })}
                  variant="outlined"
                  compact
                  loading={savingName}
                  onPress={handleSaveName}
                />
              </View>
            ) : null}
          </Card>

          {/* Citizen & Staff Shortcuts */}
          <Card>
            {staff ? (
              <MenuRow
                icon="admin-panel-settings"
                label={t("portalMobile.title", { ns: "mobile" })}
                onPress={() => router.push("/portal")}
              />
            ) : (
              <>
                <MenuRow
                  icon="contacts"
                  label={`${t("title", { ns: "contacts", defaultValue: "Emergency contacts" })} (${user?.emergencyContactCount ?? 0}/5)`}
                  onPress={() => router.push("/contacts")}
                />
                <MenuRow
                  icon="bookmark"
                  label={t("saved.title", { ns: "schemes", defaultValue: "Saved schemes" })}
                  onPress={() => router.push("/schemes/saved")}
                />
                <MenuRow
                  icon="bloodtype"
                  label={t("donor.title", { ns: "blood", defaultValue: "My blood donor profile" })}
                  onPress={() => router.push("/blood/donor")}
                />
                <MenuRow
                  icon="assignment"
                  label={t("modules.myComplaints", { ns: "common" })}
                  onPress={() => router.push("/complaints")}
                />
              </>
            )}
            <MenuRow
              icon="notifications"
              label={t("header.notifications", { ns: "common" })}
              onPress={() => router.push("/notifications")}
            />
          </Card>

          {/* Native Device Sessions (Codex W1-A /auth/native/sessions) */}
          <Card>
            <Text style={[typo.bodyStrong, { color: colors.navy900 }]}>
              {t("sessions.title", { ns: "mobile" })}
            </Text>
            <Text style={[typo.caption, { color: colors.ink600 }]}>
              {t("sessions.subtitle", { ns: "mobile" })}
            </Text>
            {sessionsQuery.data === null ? (
              <Notice kind="info" body={t("sessions.unavailable", { ns: "mobile" })} />
            ) : (
              (sessionsQuery.data ?? []).map((sess) => (
                <View key={sess.familyId} style={styles.sessionRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[typo.bodySmall, { fontWeight: "600", color: colors.ink900 }]}>
                      {sess.deviceLabel || sess.familyId.slice(0, 8)}
                    </Text>
                    {sess.current ? (
                      <Text style={[typo.caption, { color: colors.green700 }]}>
                        {t("sessions.current", { ns: "mobile" })}
                      </Text>
                    ) : null}
                  </View>
                  {!sess.current ? (
                    <Button
                      label={t("sessions.revoke", { ns: "mobile" })}
                      variant="dangerOutlined"
                      compact
                      onPress={async () => {
                        await authApi.revokeNativeSession(sess.familyId).catch(() => {});
                        sessionsQuery.refetch();
                        showToast(t("sessions.revoked", { ns: "mobile" }), "info");
                      }}
                    />
                  ) : null}
                </View>
              ))
            )}
          </Card>

          {/* Account Lifecycle */}
          <Card>
            <Button
              label={t("header.logout", { ns: "common" })}
              variant="outlined"
              onPress={() => handleLogout(false)}
            />
            <Button
              label={t("sessions.revokeAll", { ns: "mobile" })}
              variant="dangerOutlined"
              compact
              onPress={() =>
                Alert.alert(
                  t("dialog.confirmTitle", { ns: "common" }),
                  t("sessions.revokeAll", { ns: "mobile" }),
                  [
                    { text: t("actions.cancel", { ns: "common" }), style: "cancel" },
                    {
                      text: t("sessions.revokeAll", { ns: "mobile" }),
                      style: "destructive",
                      onPress: () => handleLogout(true),
                    },
                  ],
                )
              }
            />

            {!showDelete ? (
              <Button
                label={t("delete.button", { ns: "profile", defaultValue: "Delete my account" })}
                variant="ghost"
                compact
                onPress={() => setShowDelete(true)}
              />
            ) : (
              <View style={{ gap: spacing.sm }}>
                <Input
                  label={t("fields.password", { ns: "auth", defaultValue: "Enter password to confirm" })}
                  value={deletePw}
                  onChangeText={setDeletePw}
                  secureTextEntry
                />
                <Button
                  label={t("actions.delete", { ns: "common" })}
                  variant="danger"
                  compact
                  onPress={handleDeleteAccount}
                />
              </View>
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const typo = useScaledTypography();
  return (
    <Pressable onPress={onPress} style={styles.menuRow}>
      <MaterialIcons name={icon} size={22} color={colors.navy700} />
      <Text style={[typo.body, { color: colors.ink900, flex: 1 }]}>{label}</Text>
      <MaterialIcons name="chevron-right" size={22} color={colors.ink500} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
});
