import { useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/client";
import { authApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";

export default function ForgotPasswordScreen() {
  const { t } = useTranslation(["auth", "common"]);
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (phone.replace(/\D/g, "").length < 10) {
      setError(t("errors.invalid_phone", { ns: "common" }));
      return;
    }
    setLoading(true);
    try {
      await authApi.forgot({ phone });
      setSent(true);
    } catch (err) {
      setError(normalizeApiError(err).message || t("states.serverError", { ns: "common" }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title={t("forgot.title", { ns: "auth" })} showBack>
      <Card>
        {error ? <Notice kind="error" body={error} /> : null}
        {sent ? (
          <Notice
            kind="success"
            title={t("forgot.title", { ns: "auth" })}
            body={t("forgot.sent", { ns: "auth" })}
            action={
              <Button
                label={t("forgot.haveCode", { ns: "auth" })}
                compact
                onPress={() => router.push({ pathname: "/auth/reset", params: { phone } })}
              />
            }
          />
        ) : (
          <>
            <Input
              label={t("mobile", { ns: "auth" })}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={14}
              required
            />
            <Button
              label={t("actions.continue", { ns: "common" })}
              onPress={submit}
              loading={loading}
            />
          </>
        )}
      </Card>
    </Screen>
  );
}
