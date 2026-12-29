import { useState } from "react";
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../../api/client.js";
import { useFeatures } from "./useFeatures.js";
function Incident({ row, refresh }) {
  const { t, i18n } = useTranslation("expansion");
  const [note, setNote] = useState(row.note ?? "");
  const [error, setError] = useState(false);
  async function review(state) {
    setError(false);
    try {
      await api.patch(`/security/incidents/${row._id}`, { state, note });
      await refresh();
    } catch {
      setError(true);
    }
  }
  return (
    <Card>
      <CardContent>
        <Stack spacing={1}>
          <Typography variant="h3">
            {t(`soc.events.${row.kind}`, { defaultValue: row.kind })}
          </Typography>
          <Typography>
            {t(`soc.severity.${row.severity}`)} · {t(`soc.states.${row.state}`)} ·{" "}
            {t("soc.count", { count: row.count })}
          </Typography>
          <Typography color="text.secondary">
            {row.routeFamily} · {new Date(row.lastSeenAt).toLocaleString(i18n.language)} ·{" "}
            {row.subject}
          </Typography>
          {row.synthetic && <Alert severity="info">{t("soc.synthetic")}</Alert>}
          <TextField
            label={t("soc.note")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            inputProps={{ maxLength: 400 }}
            multiline
          />
          <Stack direction="row" flexWrap="wrap" gap={1}>
            <Button disabled={row.state !== "open"} onClick={() => review("acknowledged")}>
              {t("soc.ack")}
            </Button>
            <Button
              disabled={row.state === "resolved"}
              onClick={() => review("resolved")}
              variant="outlined"
            >
              {t("soc.resolve")}
            </Button>
          </Stack>
          {error && <Alert severity="error">{t("cyber.error")}</Alert>}
        </Stack>
      </CardContent>
    </Card>
  );
}
export default function SocPage() {
  const { t } = useTranslation("expansion");
  const features = useFeatures();
  const incidents = useQuery({
    queryKey: ["securityIncidents"],
    queryFn: () => api.get("/security/incidents").then((r) => r.data.data),
    enabled: Boolean(features.securityOperations),
    refetchInterval: 30000,
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);
  const [checkpoint, setCheckpoint] = useState("");
  async function verify() {
    setError(false);
    try {
      const body = checkpoint.trim() ? { checkpoint: JSON.parse(checkpoint) } : {};
      setResult((await api.post("/security/integrity/verify", body)).data.data);
    } catch {
      setError(true);
    }
  }
  if (features.loading) return <Typography role="status">{t("loading")}</Typography>;
  if (!features.securityOperations) return <Alert severity="info">{t("unavailable")}</Alert>;
  return (
    <Stack spacing={2}>
      <Typography variant="h2" component="h1">
        {t("soc.title")}
      </Typography>
      <Alert severity="info">{t("soc.context")}</Alert>
      <Button onClick={() => incidents.refetch()}>{t("soc.refresh")}</Button>
      {incidents.isError ? (
        <Alert severity="error">{t("cyber.error")}</Alert>
      ) : incidents.isPending ? (
        <Typography>{t("soc.loading")}</Typography>
      ) : incidents.data?.length === 0 ? (
        <Typography>{t("soc.empty")}</Typography>
      ) : (
        incidents.data?.map((row) => (
          <Incident key={row._id} row={row} refresh={incidents.refetch} />
        ))
      )}
      <Card>
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="h3">{t("soc.integrity")}</Typography>
            <TextField
              label={t("soc.checkpoint")}
              value={checkpoint}
              onChange={(e) => setCheckpoint(e.target.value)}
              multiline
            />
            <Button onClick={verify} variant="contained">
              {t("soc.verify")}
            </Button>
            {error && <Alert severity="error">{t("cyber.error")}</Alert>}
            {result && (
              <>
                <Alert severity={result.valid ? "info" : "warning"}>
                  {t(result.valid ? "soc.valid" : "soc.mismatch", { count: result.checked })}
                </Alert>
                <Typography component="code" sx={{ overflowWrap: "anywhere" }}>
                  {JSON.stringify(result.checkpoint)}
                </Typography>
              </>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
