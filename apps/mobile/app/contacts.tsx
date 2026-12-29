import { MaterialIcons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { usersApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { CONSTANTS, type ContactRelation } from "@/config/constants";
import { useSession } from "@/stores/session";
import { showToast } from "@/stores/toast";
import { colors, radii, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function ContactsScreen() {
  const { t } = useTranslation(["contacts", "common"]);
  const typo = useScaledTypography();
  const qc = useQueryClient();
  const cacheContacts = useSession((s) => s.cacheContacts);
  const user = useSession((s) => s.user);
  const setUser = useSession((s) => s.setUser);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [relation, setRelation] = useState<ContactRelation>("mother");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const contactsQuery = useQuery({
    queryKey: ["users", "contacts"],
    queryFn: async () => {
      const list = await usersApi.contacts();
      await cacheContacts(list);
      return list;
    },
  });

  const contacts = contactsQuery.data ?? [];

  const add = async () => {
    setError(null);
    if (!name.trim() || phone.replace(/\D/g, "").length < 10) {
      setError(t("errors.invalid_phone", { ns: "common" }));
      return;
    }
    setSaving(true);
    try {
      await usersApi.addContact({
        name: name.trim(),
        relation,
        phone,
        email: email.trim() || undefined,
      });
      setName("");
      setPhone("");
      setEmail("");
      const updated = await usersApi.contacts();
      await cacheContacts(updated);
      if (user) setUser({ ...user, emergencyContactCount: updated.length });
      qc.invalidateQueries({ queryKey: ["users", "contacts"] });
      showToast(t("toast.saved", { ns: "common" }), "success");
    } catch (err) {
      setError(normalizeApiError(err).message || t("states.serverError", { ns: "common" }));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await usersApi.removeContact(id);
      const updated = await usersApi.contacts();
      await cacheContacts(updated);
      if (user) setUser({ ...user, emergencyContactCount: updated.length });
      qc.invalidateQueries({ queryKey: ["users", "contacts"] });
      showToast(t("toast.deleted", { ns: "common" }), "info");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    }
  };

  return (
    <Screen
      title={t("title", { ns: "contacts", defaultValue: "Emergency contacts" })}
      subtitle={`${contacts.length} / ${CONSTANTS.maxEmergencyContacts}`}
      showBack
    >
      <Card>
        {contacts.length === 0 ? (
          <Notice
            kind="warning"
            body={t("empty", {
              ns: "contacts",
              defaultValue: "Add up to 5 trusted family or friends who will be alerted during SOS.",
            })}
          />
        ) : (
          contacts.map((c) => (
            <View key={c.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[typo.bodyStrong, { color: colors.navy900 }]}>{c.name}</Text>
                <Text style={[typo.bodySmall, { color: colors.ink600 }]}>
                  {t(`relations.${c.relation}`, { ns: "common" })} · {c.phone}
                </Text>
                {c.email ? (
                  <Text style={[typo.caption, { color: colors.ink500 }]}>{c.email}</Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("actions.delete", { ns: "common" })}
                onPress={() => remove(c.id)}
                style={styles.delBtn}
              >
                <MaterialIcons name="delete-outline" size={24} color={colors.sos} />
              </Pressable>
            </View>
          ))
        )}
      </Card>

      {contacts.length < CONSTANTS.maxEmergencyContacts ? (
        <Card>
          <Text style={[typo.h3, { color: colors.navy900 }]}>
            {t("add", { ns: "contacts", defaultValue: "Add emergency contact" })}
          </Text>
          {error ? <Notice kind="error" body={error} /> : null}
          <Input
            label={t("fields.name", { ns: "auth", defaultValue: "Name" })}
            value={name}
            onChangeText={setName}
            required
          />
          <ChipGroup
            label={t("relation", { ns: "contacts", defaultValue: "Relation" })}
            value={relation}
            onChange={setRelation}
            options={CONSTANTS.contactRelations.map((r) => ({
              value: r,
              label: t(`relations.${r}`, { ns: "common" }),
            }))}
          />
          <Input
            label={t("fields.phone", { ns: "auth", defaultValue: "Mobile number" })}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="98XXXXXXXX"
            required
          />
          <Input
            label={t("emailOptional", { ns: "contacts", defaultValue: "Email (optional, for instant SOS email)" })}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Button label={t("actions.save", { ns: "common" })} onPress={add} loading={saving} />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
    gap: spacing.sm,
  },
  delBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
});
