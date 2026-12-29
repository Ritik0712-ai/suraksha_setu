import { useState } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { analyzeCyberInput, MAX_CYBER_INPUT } from "@shared/cyberAnalysis.js";
import { api } from "../../api/client.js";
import { useSession } from "../../stores/session.js";
import { useFeatures } from "./useFeatures.js";

export default function CyberPage() {
  const { t } = useTranslation("expansion");
  const features = useFeatures();
  const user = useSession((s) => s.user);
  const [kind, setKind] = useState("link");
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);
  const [feedback, setFeedback] = useState(false);
  async function decode(file) {
    setError(false);
    setResult(null);
    setText("");
    if (!file || file.size > 5 * 1024 * 1024 || !file.type.startsWith("image/")) {
      setError(true);
      return;
    }
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const { default: jsQR } = await import("jsqr");
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const qr = jsQR(pixels.data, pixels.width, pixels.height);
      if (!qr?.data || qr.data.length > MAX_CYBER_INPUT) throw new Error("no QR");
      setText(qr.data);
    } catch {
      setError(true);
    } finally {
      bitmap?.close();
    }
  }
  async function vote(helpful) {
    try {
      await api.post("/cyber/feedback", { verdict: result.verdict, helpful });
      setFeedback(true);
    } catch {
      setError(true);
    }
  }
  if (features.loading) return <Typography role="status">{t("loading")}</Typography>;
  if (!features.cyberCentre) return <Alert severity="info">{t("unavailable")}</Alert>;
  return (
    <Stack spacing={2}>
      <Typography variant="h2" component="h1">
        {t("cyber.title")}
      </Typography>
      <Alert severity="info">{t("cyber.privacy")}</Alert>
      <TextField
        select
        label={t("cyber.kind")}
        value={kind}
        onChange={(e) => {
          setKind(e.target.value);
          setText("");
          setResult(null);
          setError(false);
        }}
      >
        {["link", "message", "qr"].map((k) => (
          <MenuItem key={k} value={k}>
            {t(`cyber.${k}`)}
          </MenuItem>
        ))}
      </TextField>
      {kind === "qr" && (
        <Button variant="outlined" component="label">
          {t("cyber.image")}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => decode(e.target.files?.[0])}
          />
        </Button>
      )}
      <TextField
        multiline
        minRows={3}
        label={t("cyber.input")}
        value={text}
        inputProps={{ maxLength: MAX_CYBER_INPUT }}
        onChange={(e) => {
          setText(e.target.value);
          setResult(null);
        }}
      />
      <Button
        variant="contained"
        disabled={!text.trim()}
        onClick={() => {
          setResult(analyzeCyberInput({ kind, text }));
          setError(false);
          setFeedback(false);
        }}
      >
        {t("cyber.analyze")}
      </Button>
      {error && <Alert severity="error">{t("cyber.error")}</Alert>}
      {result && (
        <Card>
          <CardContent>
            <Stack spacing={1}>
              <Alert severity={result.verdict === "suspicious" ? "warning" : "info"}>
                {t(`cyber.verdict.${result.verdict}`)}
              </Alert>
              <Typography>
                {t(`cyber.confidence.${result.confidence}`)} ·{" "}
                {t("cyber.score", { score: result.indicatorScore })}
              </Typography>
              {result.normalizedHosts.map((host) => (
                <Typography
                  key={host}
                  sx={{ overflowWrap: "anywhere", fontFamily: "monospace" }}
                  dir="ltr"
                >
                  {host}
                </Typography>
              ))}
              {result.signals.map(({ id }) => (
                <Typography key={id}>• {t(`cyber.signals.${id}`)}</Typography>
              ))}
              <Typography color="text.secondary">{t("cyber.limit")}</Typography>
              {user?.role === "citizen" &&
                (feedback ? (
                  <Typography>{t("cyber.thanks")}</Typography>
                ) : (
                  <Stack direction="row" spacing={1}>
                    <Button onClick={() => vote(true)}>{t("cyber.helpful")}</Button>
                    <Button onClick={() => vote(false)}>{t("cyber.notHelpful")}</Button>
                  </Stack>
                ))}
            </Stack>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="h3">{t("cyber.learn")}</Typography>
            <Typography>{t("cyber.lesson")}</Typography>
            <Button component="a" href="tel:1930" variant="contained">
              {t("cyber.call")}
            </Button>
            <Button
              component="a"
              href="https://www.cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("cyber.report")}
            </Button>
            <Button
              component="a"
              href="https://www.cert-in.org.in/PDF/Sr_Citizen_Cyber_Security_booklet.pdf"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("cyber.source")}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
