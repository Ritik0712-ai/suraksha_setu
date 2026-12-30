import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { complaintsApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Input } from "@/components/Input";
import { NativeOsmMap } from "@/components/NativeOsmMap";
import { Screen } from "@/components/Screen";
import { CONSTANTS, type ComplaintStatus, type RejectionReason } from "@/config/constants";
import { usePreferences } from "@/stores/preferences";
import { showToast } from "@/stores/toast";
import { radii, spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openDialer } from "@/utils/device";
import { pickPhotoFromCamera } from "@/utils/image";

export default function PortalComplaintManageScreen() {
  const { t } = useTranslation(["common", "portal", "complaints", "mobile"]);
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const tc = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const { id } = useLocalSearchParams<{ id: string }>();

  const [nextStatus, setNextStatus] = useState<ComplaintStatus>("VERIFIED");
  const [note, setNote] = useState("");
  const [internalNote, setInternalNote] = useState(false);
  const [rejectionCode, setRejectionCode] = useState<RejectionReason | null>(null);
  const [rejectionText, setRejectionText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const query = useQuery({
    queryKey: ["complaints", "detail", id],
    queryFn: () => complaintsApi.get(id!),
    enabled: Boolean(id),
  });

  const c = query.data;
  if (!c) {
    return (
      <Screen title="Complaint" showBack>
        <Notice kind="info" body={t("states.slow", { ns: "common" })} />
      </Screen>
    );
  }

  const allowedNextStatuses: ComplaintStatus[] =
    c.status === "SUBMITTED"
      ? ["VERIFIED", "REJECTED"]
      : c.status === "VERIFIED"
        ? ["REJECTED"]
        : c.status === "ASSIGNED"
          ? ["IN_PROGRESS"]
          : c.status === "IN_PROGRESS"
            ? ["RESOLVED"]
            : CONSTANTS.complaintStatus.slice();

  const effectiveStatus = allowedNextStatuses.includes(nextStatus)
    ? nextStatus
    : allowedNextStatuses[0];
  const isRejecting = effectiveStatus === "REJECTED";

  const updateStatus = async () => {
    setFormError(null);
    const targetStatus = effectiveStatus;
    const trimmedRejectionText = rejectionText.trim();

    if (targetStatus === "REJECTED") {
      if (!rejectionCode) {
        setFormError(t("portalMobile.rejection.reasonRequired", { ns: "mobile" }));
        return;
      }
      if (rejectionCode === "other" && !trimmedRejectionText) {
        setFormError(t("portalMobile.rejection.otherTextRequired", { ns: "mobile" }));
        return;
      }
      if (trimmedRejectionText.length > 300) {
        setFormError(t("portalMobile.rejection.textTooLong", { ns: "mobile" }));
        return;
      }
    }

    setBusy(true);
    try {
      await complaintsApi.setStatus(c.id, {
        status: targetStatus,
        publicNote: !internalNote && note.trim() ? note.trim() : undefined,
        internalNote: internalNote && note.trim() ? note.trim() : undefined,
        ...(targetStatus === "REJECTED" && rejectionCode
          ? {
              rejection: trimmedRejectionText
                ? { code: rejectionCode, text: trimmedRejectionText }
                : { code: rejectionCode },
            }
          : {}),
      });
      setNote("");
      setRejectionCode(null);
      setRejectionText("");
      setFormError(null);
      qc.invalidateQueries({ queryKey: ["complaints"] });
      qc.invalidateQueries({ queryKey: ["portal"] });
      showToast(t("toast.saved", { ns: "common" }), "success");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    } finally {
      setBusy(false);
    }
  };

  const uploadResolutionPhoto = async () => {
    const photo = await pickPhotoFromCamera();
    if (!photo) return;
    setBusy(true);
    try {
      await complaintsApi.resolutionPhoto(c.id, photo.uri);
      qc.invalidateQueries({ queryKey: ["complaints"] });
      showToast(t("toast.saved", { ns: "common" }), "success");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    } finally {
      setBusy(false);
    }
  };

  const revealCitizenPhone = async () => {
    try {
      const res = await complaintsApi.revealPhone(c.id, "citizen");
      setRevealedPhone(res.phone);
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    }
  };

  return (
    <Screen title={c.complaintNo} subtitle={c.category.replace(/_/g, " ")} showBack>
      <Card>
        <StatusBadge tone="saffron" label={t(`status.${c.status}`, { ns: "common" })} />
        {c.rejection?.code ? (
          <Notice
            kind="warning"
            title={t("portalMobile.rejection.rejectedReason", { ns: "mobile" })}
            body={`${t(`rejection.${c.rejection.code}`, { ns: "complaints" })}${c.rejection.text ? ` — ${c.rejection.text}` : ""}`}
          />
        ) : null}
        {c.description ? <Text style={[typo.body, { color: tc.ink900 }]}>{c.description}</Text> : null}
        {c.imageUrl ? <Image source={{ uri: c.imageUrl }} style={styles.photo} /> : null}
        {c.citizen ? (
          <View style={[styles.citizenBox, { borderTopColor: tc.lineSoft }]}>
            <Text style={[typo.bodyStrong, { color: tc.navy900 }]}>{c.citizen.name}</Text>
            <Text style={[typo.bodySmall, { color: tc.ink600 }]}>
              {revealedPhone || c.citizen.maskedPhone || "Masked"}
            </Text>
            {revealedPhone ? (
              <Button
                label={t("actions.call", { ns: "common", number: revealedPhone })}
                compact
                onPress={() => openDialer(revealedPhone)}
              />
            ) : (
              <Button
                label={lang === "hi" ? "फ़ोन नंबर देखें (ऑडिट लॉग)" : "Reveal phone (audited)"}
                variant="outlined"
                compact
                onPress={revealCitizenPhone}
              />
            )}
          </View>
        ) : null}
      </Card>

      {c.location ? <NativeOsmMap center={c.location} accuracyM={c.locationAccuracyM} height={180} /> : null}

      <Card>
        <ChipGroup
          label={lang === "hi" ? "नई स्थिति चुनें" : "Update status"}
          value={effectiveStatus}
          onChange={(s) => {
            setNextStatus(s);
            setFormError(null);
          }}
          options={allowedNextStatuses.map((s) => ({
            value: s,
            label: t(`status.${s}`, { ns: "common" }),
          }))}
        />
        {isRejecting ? (
          <>
            <ChipGroup<RejectionReason>
              label={t("manage.reason", { ns: "portal" })}
              value={rejectionCode}
              onChange={(code) => {
                setRejectionCode(code);
                setFormError(null);
              }}
              options={CONSTANTS.rejectionReasons.map((r) => ({
                value: r,
                label: t(`rejection.${r}`, { ns: "complaints" }),
              }))}
            />
            <Input
              label={t("manage.reasonText", { ns: "portal" })}
              value={rejectionText}
              onChangeText={(v) => {
                setRejectionText(v);
                setFormError(null);
              }}
              required={rejectionCode === "other"}
              maxLength={300}
              multiline
            />
          </>
        ) : null}
        <Input
          label={lang === "hi" ? "टिप्पणी (नोट)" : "Status note"}
          value={note}
          onChangeText={setNote}
          multiline
        />
        <Button
          label={internalNote ? "Visibility: Internal (staff only)" : "Visibility: Public (citizen sees)"}
          variant="ghost"
          compact
          onPress={() => setInternalNote((v) => !v)}
        />
        {formError ? <Notice kind="error" body={formError} /> : null}
        <Button label={t("actions.save", { ns: "common" })} loading={busy} onPress={updateStatus} />
        <Button
          label={lang === "hi" ? "समाधान फ़ोटो खींचें" : "Capture resolution photo"}
          variant="outlined"
          compact
          disabled={busy}
          onPress={uploadResolutionPhoto}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: {
    width: "100%",
    height: 190,
    borderRadius: radii.sm,
  },
  citizenBox: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    gap: spacing.xs,
  },
});
