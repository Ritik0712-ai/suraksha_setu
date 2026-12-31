import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { complaintsApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { CONSTANTS, type ComplaintCategory } from "@/config/constants";
import { pickLocalized } from "@/i18n";
import { useOfflineQueue } from "@/stores/offlineQueue";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { showToast } from "@/stores/toast";
import { radii, spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { captureLocation, type GeoFix } from "@/utils/geo";
import { pickPhotoFromCamera, pickPhotoFromGallery } from "@/utils/image";

export default function NewComplaintScreen() {
  const { t } = useTranslation(["complaints", "common", "mobile"]);
  const router = useRouter();
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const tc = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const user = useSession((s) => s.user);
  const enqueueComplaint = useOfflineQueue((s) => s.enqueueComplaint);

  const [manualOnly, setManualOnly] = useState(false);
  const [photoMime, setPhotoMime] = useState("image/jpeg");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploadId, setUploadId] = useState<string | undefined>(undefined);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [classifying, setClassifying] = useState(false);

  const [category, setCategory] = useState<ComplaintCategory | null>(null);
  const [landmark, setLandmark] = useState("");
  const [description, setDescription] = useState("");
  const [fix, setFix] = useState<GeoFix | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    complaintsApi.warmup().then((result) => {
      if (result.classificationEnabled === false) setManualOnly(true);
    }).catch(() => {});
    captureLocation({ skipRationale: true, timeoutMs: 5000 }).then(setFix);
  }, []);

  const routeQuery = useQuery({
    queryKey: ["complaints", "route", category, fix?.lat, fix?.lng],
    enabled: category !== null,
    queryFn: () =>
      complaintsApi.routePreview({
        category: category!,
        lat: fix?.source !== "village" ? fix?.lat : undefined,
        lng: fix?.source !== "village" ? fix?.lng : undefined,
      }),
  });

  const nearbyQuery = useQuery({
    queryKey: ["complaints", "nearby", category, fix?.lat, fix?.lng],
    enabled: category !== null,
    queryFn: () =>
      complaintsApi.nearby({
        category: category!,
        lat: fix?.source !== "village" ? fix?.lat : undefined,
        lng: fix?.source !== "village" ? fix?.lng : undefined,
      }),
  });

  const handlePhoto = async (source: "camera" | "gallery") => {
    const picked = source === "camera" ? await pickPhotoFromCamera() : await pickPhotoFromGallery();
    if (!picked) return;
    setPhotoUri(picked.uri);
    setPhotoMime(picked.mimeType ?? "image/jpeg");
    setUploadId(undefined);
    setClassifying(true);
    setAiNote(null);
    try {
      const res = await complaintsApi.classify(picked.uri, picked.mimeType);
      setUploadId(res.uploadId);
      if (res.classificationEnabled === false) {
        setManualOnly(true);
      } else if (res.aiSuggestion?.confident) {
        setCategory(res.aiSuggestion.category);
        setAiNote(
          lang === "hi"
            ? `AI सुझाव: ${res.aiSuggestion.category} (${Math.round(res.aiSuggestion.confidence * 100)}%) — आप चाहें तो बदल सकते हैं।`
            : `AI suggestion: ${res.aiSuggestion.category} (${Math.round(res.aiSuggestion.confidence * 100)}%) — you can override below.`,
        );
      } else {
        setAiNote(
          lang === "hi"
            ? "AI श्रेणी तय नहीं कर सका — कृपया नीचे समस्या का प्रकार चुनें।"
            : "AI could not confirm category — please select manually below.",
        );
      }
    } catch {
      // Offline or AI unreachable: keep photo locally for manual category & offline queue
      setAiNote(
        lang === "hi"
          ? "फ़ोटो इस डिवाइस पर सुरक्षित है। शिकायत भेजते समय फिर से अपलोड की जाएगी।"
          : "Photo kept on this device. Upload will be retried when you submit.",
      );
    } finally {
      setClassifying(false);
    }
  };

  const joinNearby = async (complaintId: string) => {
    try {
      await complaintsApi.support(complaintId);
      showToast(
        lang === "hi" ? "आपका समर्थन जुड़ गया ('मैं भी')" : "Added your 'Me too' support!",
        "success",
      );
      router.replace(`/complaints/${complaintId}`);
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    }
  };

  const submit = async () => {
    if (!category || classifying) return;
    setError(null);
    setSubmitting(true);
    const idempotencyKey = Crypto.randomUUID();
    const locPayload =
      fix && fix.source !== "village"
        ? { lat: fix.lat, lng: fix.lng, accuracyM: fix.accuracyM ?? undefined }
        : undefined;

    let pendingUploadId = uploadId;
    try {
      if (photoUri && !pendingUploadId) {
        const uploaded = await complaintsApi.classify(photoUri, photoMime);
        pendingUploadId = uploaded.uploadId;
        setUploadId(pendingUploadId);
      }
      const created = await complaintsApi.create(
        {
          uploadId: pendingUploadId,
          category,
          description: description.trim() || undefined,
          landmark: landmark.trim() || undefined,
          location: locPayload,
        },
        idempotencyKey,
      );
      qc.invalidateQueries({ queryKey: ["complaints"] });
      showToast(`${created.complaintNo} ✓`, "success");
      router.replace(`/complaints/${created.id}`);
    } catch (err) {
      const e = normalizeApiError(err);
      if (e.network && user) {
        await enqueueComplaint({
          userId: user.id,
          idempotencyKey,
          uploadId: pendingUploadId,
          category,
          description: description.trim() || undefined,
          landmark: landmark.trim() || undefined,
          location: locPayload,
          photoUri: photoUri ?? undefined,
        });
        showToast(t("offlineQueue.savedOffline", { ns: "mobile" }), "warning");
        router.replace("/complaints");
        return;
      }
      setError(e.message || t("states.serverError", { ns: "common" }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen title={t("modules.report", { ns: "common" })} showBack>
      {error ? <Notice kind="error" body={error} /> : null}

      {/* Step 1: Photo (optional) + AI suggestion */}
      <Card>
        <Text style={[typo.h3, { color: tc.navy900 }]}>
          {lang === "hi" ? "1. फ़ोटो जोड़ें (वैकल्पिक)" : "1. Add a photo (optional)"}
        </Text>
        <View style={styles.rowBtns}>
          <Button
            label={lang === "hi" ? "कैमरा" : "Take photo"}
            compact
            loading={classifying}
            onPress={() => handlePhoto("camera")}
            style={{ flex: 1 }}
          />
          <Button
            label={lang === "hi" ? "गैलरी" : "Gallery"}
            variant="outlined"
            compact
            disabled={classifying}
            onPress={() => handlePhoto("gallery")}
            style={{ flex: 1 }}
          />
        </View>
        {photoUri ? <Image source={{ uri: photoUri }} style={[styles.preview, { backgroundColor: tc.canvas }]} /> : null}
        {manualOnly ? <Notice kind="info" body={t("category.manualBeta", { ns: "complaints" })} /> : null}
        {aiNote ? <Notice kind="info" body={aiNote} /> : null}
      </Card>

      {/* Step 2: Category + Duplicate "Me too" Hints */}
      <Card>
        <ChipGroup
          label={lang === "hi" ? "2. समस्या का प्रकार चुनें" : "2. Select issue category"}
          value={category}
          onChange={setCategory}
          options={CONSTANTS.complaintCategories.map((c) => ({
            value: c,
            label: t(`categories.${c}`, { ns: "complaints", defaultValue: c.replace(/_/g, " ") }),
          }))}
        />

        {(nearbyQuery.data ?? []).length > 0 ? (
          <Notice
            kind="warning"
            title={
              lang === "hi"
                ? "आस-पास पहले से समान शिकायत दर्ज है"
                : "Similar open complaint nearby (within 500 m)"
            }
            body={
              lang === "hi"
                ? "नई शिकायत के बजाय 'मैं भी' दबाकर समर्थन जोड़ें:"
                : "Avoid duplicates — tap 'Me too' to support an existing report:"
            }
            action={
              <View style={{ gap: spacing.xs }}>
                {(nearbyQuery.data ?? []).slice(0, 2).map((n) => (
                  <View key={n.id} style={styles.nearbyRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[typo.bodySmall, { fontWeight: "700", color: tc.ink900 }]}>
                        {n.complaintNo} · {n.landmark || `${n.distanceM} m`}
                      </Text>
                      <Text style={[typo.caption, { color: tc.ink600 }]}>
                        👥 +{n.supporterCount}
                      </Text>
                    </View>
                    <Button
                      label={lang === "hi" ? "मैं भी (+1)" : "Me too (+1)"}
                      variant="secondary"
                      compact
                      onPress={() => joinNearby(n.id)}
                    />
                  </View>
                ))}
              </View>
            }
          />
        ) : null}
      </Card>

      {/* Step 3: Location & Details */}
      <Card>
        <Text style={[typo.h3, { color: tc.navy900 }]}>
          {lang === "hi" ? "3. जगह और विवरण" : "3. Location & details"}
        </Text>
        <View style={styles.rowBetween}>
          <StatusBadge
            tone={fix?.source === "gps" && !fix.approximate ? "green" : "amber"}
            label={
              fix?.source === "gps" && fix.accuracyM !== null
                ? t("gnss.precise", { ns: "mobile", m: fix.accuracyM })
                : t("gnss.villageFallback", { ns: "mobile" })
            }
          />
          <Button
            label={lang === "hi" ? "GPS ताज़ा करें" : "Refresh GPS"}
            variant="ghost"
            compact
            onPress={() => captureLocation({ skipRationale: false }).then(setFix)}
          />
        </View>

        <Input
          label={lang === "hi" ? "नज़दीकी पहचान (जैसे स्कूल, मंदिर)" : "Landmark (e.g. school, chowk)"}
          value={landmark}
          onChangeText={setLandmark}
          maxLength={100}
        />
        <Input
          label={lang === "hi" ? "समस्या का विवरण (वैकल्पिक)" : "Description (optional)"}
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={500}
        />

        {routeQuery.data?.department ? (
          <Notice
            kind="info"
            body={`${lang === "hi" ? "यह शिकायत जाएगी" : "Routes to"}: ${pickLocalized(routeQuery.data.department.name, lang)}`}
          />
        ) : null}

        <Button
          label={lang === "hi" ? "शिकायत दर्ज करें" : "Submit complaint"}
          loading={submitting}
          disabled={!category || classifying}
          onPress={submit}
        />
      </Card>
    </Screen>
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
  preview: {
    width: "100%",
    height: 190,
    borderRadius: radii.sm,
      },
  nearbyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
});
