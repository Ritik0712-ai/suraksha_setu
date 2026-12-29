import { useState } from "react";
import { Alert, Button, Stack, TextField, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../../api/client.js";
import { useSession } from "../../stores/session.js";
import { useFeatures } from "./useFeatures.js";
export default function MfaPage() {
  const { t } = useTranslation("expansion");
  const features = useFeatures();
  const profileQuery = useQuery({
    queryKey: ["staffMfa"],
    queryFn: () => api.get("/security/mfa").then((r) => r.data.data),
    enabled: Boolean(features.nativeAuth),
    retry: false,
  });
  const profile = profileQuery.data;
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [secret, setSecret] = useState("");
  const [recovery, setRecovery] = useState(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  async function enroll() {
    setError(false);
    setBusy(true);
    try {
      const r = await api.post("/security/mfa/enroll", { password, ...(code ? { code } : {}) });
      setSecret(r.data.data.secret);
      setCode("");
      setPassword("");
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    setError(false);
    setBusy(true);
    try {
      const r = await api.post("/security/mfa/confirm", { code });
      setRecovery(r.data.data.recoveryCodes);
      setSecret("");
      setCode("");
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  if (features.loading || (features.nativeAuth && profileQuery.isPending))
    return <Typography role="status">{t("loading")}</Typography>;
  return (
    <Stack spacing={2} maxWidth={600}>
      <Typography variant="h2" component="h1">
        {t("mfa.title")}
      </Typography>
      {recovery ? (
        <>
          <Alert severity="warning">{t("mfa.recovery")}</Alert>
          <Typography component="pre" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {recovery.join("\n")}
          </Typography>
          <Button
            variant="contained"
            onClick={() => {
              useSession.getState().expire();
              window.location.assign("/login");
            }}
          >
            {t("mfa.signIn")}
          </Button>
        </>
      ) : !profile?.configured ? (
        <Alert severity="info">{t("unavailable")}</Alert>
      ) : (
        <>
          <Alert severity="info">{t(profile.enabled ? "mfa.enabled" : "mfa.disabled")}</Alert>
          {!secret ? (
            <>
              <TextField
                type="password"
                autoComplete="current-password"
                label={t("mfa.password")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {profile.enabled && (
                <TextField
                  label={t("mfa.code")}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              )}
              <Button disabled={busy || !password} onClick={enroll} variant="contained">
                {t("mfa.enroll")}
              </Button>
            </>
          ) : (
            <>
              <Alert severity="warning">{t("mfa.secretHint")}</Alert>
              <Typography component="code" sx={{ overflowWrap: "anywhere" }}>
                {secret}
              </Typography>
              <TextField
                label={t("mfa.code")}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputProps={{ inputMode: "numeric", maxLength: 6 }}
              />
              <Button disabled={busy || code.length !== 6} onClick={confirm} variant="contained">
                {t("mfa.confirm")}
              </Button>
            </>
          )}
        </>
      )}
      {error && <Alert severity="error">{t("cyber.error")}</Alert>}
    </Stack>
  );
}
