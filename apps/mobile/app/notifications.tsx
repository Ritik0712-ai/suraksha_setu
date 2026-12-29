import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { notificationsApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { colors, radii, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function NotificationsScreen() {
  const { t } = useTranslation(["notifications", "common"]);
  const router = useRouter();
  const qc = useQueryClient();
  const typo = useScaledTypography();

  const query = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsApi.list({ page: 1 }),
  });

  const items = query.data?.items ?? [];

  const markAll = async () => {
    await notificationsApi.read({ all: true }).catch(() => {});
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  return (
    <Screen title={t("header.notifications", { ns: "common" })} showBack>
      {items.some((n) => !n.read) ? (
        <Button
          label={t("markAll", { ns: "notifications" })}
          variant="outlined"
          compact
          onPress={markAll}
        />
      ) : null}

      {items.length === 0 ? (
        <Notice
          kind="info"
          body={t("empty", { ns: "notifications" })}
        />
      ) : (
        items.map((n) => (
          <Pressable
            key={n.id}
            onPress={async () => {
              if (!n.read) {
                await notificationsApi.read({ ids: [n.id] }).catch(() => {});
                qc.invalidateQueries({ queryKey: ["notifications"] });
              }
              if (n.link?.startsWith("/complaints/")) router.push(n.link as never);
              else if (n.link?.startsWith("/schemes/")) router.push(n.link as never);
            }}
          >
            <Card style={!n.read ? styles.unread : undefined}>
              <View style={styles.row}>
                <StatusBadge tone={n.read ? "neutral" : "saffron"} label={n.type.replace(/_/g, " ")} />
                <Text style={[typo.caption, { color: colors.ink500 }]}>
                  {new Date(n.createdAt).toLocaleDateString()}
                </Text>
              </View>
              <Text style={[typo.body, { color: colors.ink900 }]}>
                {t(
                  `notif.${n.templateKey.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase())}`,
                  {
                    ns: "notifications",
                    ...n.params,
                    ...(n.params.scheme && !n.params.name ? { name: n.params.scheme } : {}),
                    ...(n.params.status
                      ? {
                          status: t(`status.${n.params.status}`, {
                            ns: "common",
                            defaultValue: n.params.status,
                          }),
                        }
                      : {}),
                    defaultValue: `${n.type}: ${Object.values(n.params).join(" · ")}`,
                  },
                )}
              </Text>
            </Card>
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  unread: {
    borderColor: colors.navy700,
    borderWidth: 1.5,
    backgroundColor: colors.navy100,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: radii.sm,
    gap: spacing.sm,
  },
});
