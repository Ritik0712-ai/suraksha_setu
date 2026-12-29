import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/client";
import { authApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { showToast } from "@/stores/toast";

export default function ResetPasswordScreen() {
  const { t } = useTranslation(["auth", "common"]);
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string }>();
  const [phone, setPhone] = useState(params.phone ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError(t("errors.invalid_code", { ns: "common" }));
      return;
    }
    if (password.length < 8) {
      setError(t("errors.password_too_short", { ns: "common" }));
      return;
    }
    setLoading(true);
    try {
      await authApi.reset({ phone, code: code.trim(), password });
      showToast(t("toast.saved", { ns: "common" }), "success");
      router.replace("/auth/login");
    } catch (err) {
      setError(normalizeApiError(err).message || t("states.serverError", { ns: "common" }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title={t("reset.title", { ns: "auth" })} showBack>
      <Card>
        {error ? <Notice kind="error" body={error} /> : null}
        <Input
          label={t("fields.phone", { ns: "auth" })}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          required
        />
        <Input
          label={t("reset.codeLabel", { ns: "auth", defaultValue: "6-digit admin reset code" })}
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          maxLength={6}
          required
        />
        <Input
          label={t("reset.newPassword", { ns: "auth", defaultValue: "New password" })}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          required
        />
        <Button label={t("actions.save", { ns: "common" })} onPress={submit} loading={loading} />
      </Card>
    </Screen>
  );
}
