import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { directionsLink } from "../../lib/geo.js";
import { api } from "../../api/client.js";
import { createMap, L } from "../../components/ui/maps/leaflet.js";
import { useFeatures } from "./useFeatures.js";
const defaults = {
  altitudeM: 60,
  sensorWidthMm: 12,
  sensorHeightMm: 8,
  focalLengthMm: 6,
  imageWidthPx: 4000,
  imageHeightPx: 3000,
  sideOverlap: 0.6,
  forwardOverlap: 0.7,
  speedMps: 8,
  enduranceMin: 25,
  reservePercent: 25,
  turnSeconds: 5,
  transitM: 200,
  windEastMps: 0,
  windNorthMps: 0,
};
const area = [
  { lat: 23.2, lng: 77.08 },
  { lat: 23.2, lng: 77.082 },
  { lat: 23.202, lng: 77.082 },
  { lat: 23.202, lng: 77.08 },
];
const sample = (date, shift) => ({
  date,
  resolutionM: 10,
  source: "synthetic",
  attribution: "Synthetic demonstration, no live imagery",
  pixels: [
    { red: 0.25, nir: 0.55 + shift, green: 0.4, cloud: false },
    { red: 0.32, nir: 0.48, green: 0.35, cloud: true },
    { red: 0.2, nir: 0.6 + shift, green: 0.3, cloud: false },
  ],
});
function PlanMap({ plan }) {
  const el = useRef(null);
  const { t } = useTranslation();
  useEffect(() => {
    if (!el.current) return;
    const map = createMap(el.current, { center: plan.polygon[0], zoom: 15, t });
    L.polygon(plan.polygon, { color: "#003366", fillOpacity: 0.08 }).addTo(map);
    const path = L.polyline(plan.waypoints, { color: "#c2410c", weight: 3 }).addTo(map);
    map.fitBounds(path.getBounds().extend(L.latLngBounds(plan.polygon)), { padding: [20, 20] });
    return () => map.remove();
  }, [plan, t]);
  return (
    <Box
      ref={el}
      sx={{ height: 300, borderRadius: 2, overflow: "hidden", position: "relative", zIndex: 0 }}
    />
  );
}
function download(data, type, filename) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function SampleImage({ surveyId, observation, refresh }) {
  const { t } = useTranslation("expansion");
  const [attribution, setAttribution] = useState(observation.attribution ?? "");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState(false);
  async function upload(file) {
    setError(false);
    if (!file || !consent || !attribution.trim()) return;
    const data = new FormData();
    data.append("image", file, file.name);
    data.append("attribution", attribution);
    data.append("consent", "true");
    try {
      await api.post(`/aerial/surveys/${surveyId}/observations/${observation._id}/image`, data, {
        timeout: 45000,
      });
      await refresh();
    } catch {
      setError(true);
    }
  }
  if (observation.imageUrl)
    return (
      <Stack spacing={0.5}>
        <Box
          component="img"
          src={observation.imageUrl}
          alt={t("aerial.sampleImage")}
          sx={{ maxWidth: "100%", maxHeight: 200, objectFit: "contain" }}
        />
        <Typography>{observation.attribution}</Typography>
      </Stack>
    );
  return (
    <Stack spacing={1}>
      <TextField
        label={t("aerial.attribution")}
        value={attribution}
        onChange={(e) => setAttribution(e.target.value)}
        inputProps={{ maxLength: 200 }}
      />
      <label>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        {t("aerial.imageConsent")}
      </label>
      <Button component="label" variant="outlined" disabled={!consent || !attribution.trim()}>
        {t("aerial.sampleImage")}
        <input
          hidden
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </Button>
      {error && <Alert severity="error">{t("cyber.error")}</Alert>}
    </Stack>
  );
}
export default function AerialPage() {
  const { t, i18n } = useTranslation("expansion");
  const feature = useFeatures();
  const [polygon, setPolygon] = useState(JSON.stringify(area));
  const [fields, setFields] = useState(defaults);
  const [name, setName] = useState("");
  const [plan, setPlan] = useState(null);
  const [saved, setSaved] = useState(null);
  const [surveys, setSurveys] = useState([]);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [obs, setObs] = useState({
    complaintId: "",
    note: "",
    source: "simulated",
    attribution: "",
  });
  const [satellite, setSatellite] = useState(
    JSON.stringify({ before: sample("2026-09-01", 0), after: sample("2026-10-01", 0.1) }, null, 2),
  );
  const [satResult, setSatResult] = useState(null);
  const [navigation, setNavigation] = useState(null);
  const input = () => ({
    polygon: JSON.parse(polygon),
    ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, Number(v)])),
  });
  async function run(fn) {
    setError(false);
    setBusy(true);
    try {
      await fn();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  const list = () => api.get("/aerial/surveys").then((r) => setSurveys(r.data.data));
  const load = async (id) => {
    const r = await api.get(`/aerial/surveys/${id}`);
    const d = r.data.data;
    setSaved(d);
    setPlan({ ...d.plan, issues: d.issues });
    setName(d.name);
    setPolygon(JSON.stringify(d.input.polygon));
    setFields(Object.fromEntries(Object.keys(defaults).map((k) => [k, d.input[k]])));
  };
  const calc = () =>
    run(async () => {
      setSaved(null);
      setPlan((await api.post("/aerial/plan", input())).data.data);
    });
  const save = () =>
    run(async () => {
      const r = await api.post("/aerial/surveys", { name, input: input() });
      await load(r.data.data._id);
      await list();
    });
  const observe = () =>
    run(async () => {
      await api.post(`/aerial/surveys/${saved._id}/observations`, obs);
      await load(saved._id);
      setObs({ complaintId: "", note: "", source: "simulated", attribution: "" });
    });
  const locate = () => {
    if (!navigator.geolocation) {
      run(async () => setNavigation((await api.post("/aerial/gnss", { fix: null })).data.data));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        run(async () =>
          setNavigation(
            (
              await api.post("/aerial/gnss", {
                fix: { lat: p.coords.latitude, lng: p.coords.longitude },
                accuracyM: p.coords.accuracy,
                at: new Date(p.timestamp).toISOString(),
              })
            ).data.data,
          ),
        ),
      () =>
        run(async () => setNavigation((await api.post("/aerial/gnss", { fix: null })).data.data)),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };
  if (feature.loading) return <Typography role="status">{t("loading")}</Typography>;
  if (!feature.aerialMonitoring) return <Alert severity="info">{t("unavailable")}</Alert>;
  return (
    <Stack spacing={2}>
      <Typography variant="h2" component="h1">
        {t("aerial.title")}
      </Typography>
      <Alert severity="warning">{t("aerial.simulation")}</Alert>
      {error && <Alert severity="error">{t("cyber.error")}</Alert>}
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h3">{t("aerial.plan")}</Typography>
            <TextField
              label={t("aerial.name")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              inputProps={{ maxLength: 80 }}
            />
            <TextField
              multiline
              minRows={3}
              label={t("aerial.polygon")}
              value={polygon}
              onChange={(e) => {
                setPolygon(e.target.value);
                setPlan(null);
                setSaved(null);
              }}
            />
            <Button
              onClick={() => {
                setPolygon(JSON.stringify(area));
                setPlan(null);
                setSaved(null);
              }}
            >
              {t("aerial.sample")}
            </Button>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2,minmax(0,1fr))",
                  md: "repeat(3,minmax(0,1fr))",
                },
                gap: 2,
              }}
            >
              {Object.entries(fields).map(([k, v]) => (
                <TextField
                  key={k}
                  type="number"
                  label={t(`aerial.fields.${k}`)}
                  value={v}
                  onChange={(e) => {
                    setFields({ ...fields, [k]: e.target.value });
                    setPlan(null);
                    setSaved(null);
                  }}
                  inputProps={{ step: "any" }}
                />
              ))}
            </Box>
            <Stack direction="row" gap={1} flexWrap="wrap">
              <Button onClick={calc} variant="contained" disabled={busy}>
                {t("aerial.calculate")}
              </Button>
              <Button onClick={save} disabled={busy || !name.trim() || !plan}>
                {t("aerial.save")}
              </Button>
              <Button onClick={() => run(list)}>{t("aerial.saved")}</Button>
            </Stack>
            {surveys.length > 0 && (
              <TextField
                select
                label={t("aerial.saved")}
                value={saved?._id ?? ""}
                onChange={(e) => run(() => load(e.target.value))}
              >
                {surveys.map((s) => (
                  <MenuItem key={s._id} value={s._id}>
                    {s.name}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Stack>
        </CardContent>
      </Card>
      {plan && (
        <Card>
          <CardContent>
            <Stack spacing={1}>
              <Typography variant="h3">{t("aerial.results")}</Typography>
              <Alert severity={plan.withinReserve ? "info" : "warning"}>
                {t(plan.withinReserve ? "aerial.reserveOk" : "aerial.reserveFail")}
              </Alert>
              <PlanMap plan={plan} />
              <Box
                sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1 }}
              >
                {[
                  "areaM2",
                  "footprintWidthM",
                  "footprintHeightM",
                  "gsdCmPx",
                  "lineSpacingM",
                  "photoSpacingM",
                  "estimatedImages",
                  "surveyM",
                  "connectorM",
                  "transitM",
                  "routeM",
                  "calmMin",
                  "windMin",
                  "usableMin",
                  "reserveMin",
                ].map((k) => (
                  <Typography key={k}>
                    {t(`aerial.metrics.${k}`)}:{" "}
                    {plan[k] === null
                      ? t("aerial.infeasible")
                      : Number(plan[k]).toLocaleString(i18n.language, { maximumFractionDigits: 2 })}
                  </Typography>
                ))}
              </Box>
              <Typography color="text.secondary">{t("aerial.assumptions")}</Typography>
              <Typography variant="h3">{t("aerial.issues")}</Typography>
              {plan.issues?.map((c) => (
                <Typography key={c.id}>
                  {c.complaintNo} · {t(`complaints:categories.${c.category}`)} ·{" "}
                  {t(`common:status.${c.status}`)}
                </Typography>
              ))}
              <Stack direction="row" gap={1} flexWrap="wrap">
                <Button
                  onClick={() =>
                    download(
                      JSON.stringify(
                        {
                          type: "FeatureCollection",
                          features: [
                            {
                              type: "Feature",
                              properties: { simulation: true },
                              geometry: {
                                type: "LineString",
                                coordinates: plan.waypoints.map((p) => [p.lng, p.lat]),
                              },
                            },
                          ],
                        },
                        null,
                        2,
                      ),
                      "application/geo+json",
                      "survey.geojson",
                    )
                  }
                >
                  GeoJSON
                </Button>
                <Button
                  onClick={() =>
                    download(
                      "index,latitude,longitude\n" +
                        plan.waypoints.map((p, i) => `${i + 1},${p.lat},${p.lng}`).join("\n"),
                      "text/csv",
                      "survey.csv",
                    )
                  }
                >
                  CSV
                </Button>
                <Button onClick={() => window.print()}>{t("aerial.report")}</Button>
              </Stack>
              {saved && (
                <>
                  <Typography variant="h3">{t("aerial.observations")}</Typography>
                  {saved.observations?.map((o) => (
                    <Stack key={o._id} spacing={1}>
                      <Typography>
                        {o.note} · {t(`aerial.sources.${o.source}`)}
                      </Typography>
                      <Button
                        disabled={o.reviewed}
                        onClick={() =>
                          run(async () => {
                            await api.post(
                              `/aerial/surveys/${saved._id}/observations/${o._id}/review`,
                            );
                            await load(saved._id);
                          })
                        }
                      >
                        {t(o.reviewed ? "aerial.reviewed" : "aerial.review")}
                      </Button>
                      <SampleImage
                        surveyId={saved._id}
                        observation={o}
                        refresh={() => load(saved._id)}
                      />
                    </Stack>
                  ))}
                  <TextField
                    select
                    label={t("aerial.issues")}
                    value={obs.complaintId}
                    onChange={(e) => setObs({ ...obs, complaintId: e.target.value })}
                  >
                    {plan.issues?.map((c) => (
                      <MenuItem key={c.id} value={c.id}>
                        {c.complaintNo}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    label={t("aerial.source")}
                    value={obs.source}
                    onChange={(e) => setObs({ ...obs, source: e.target.value })}
                  >
                    {["simulated", "imported"].map((x) => (
                      <MenuItem value={x} key={x}>
                        {t(`aerial.${x}`)}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    label={t("aerial.note")}
                    value={obs.note}
                    onChange={(e) => setObs({ ...obs, note: e.target.value })}
                  />
                  {obs.source === "imported" && (
                    <TextField
                      label={t("aerial.attribution")}
                      value={obs.attribution}
                      onChange={(e) => setObs({ ...obs, attribution: e.target.value })}
                    />
                  )}
                  <Button disabled={!obs.complaintId || !obs.note.trim() || busy} onClick={observe}>
                    {t("aerial.addObservation")}
                  </Button>
                </>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="h3">{t("aerial.satellite")}</Typography>
            <Typography>{t("aerial.satelliteHint")}</Typography>
            <TextField
              label={t("aerial.satelliteInput")}
              multiline
              minRows={5}
              value={satellite}
              onChange={(e) => {
                setSatellite(e.target.value);
                setSatResult(null);
              }}
            />
            <Button
              variant="contained"
              onClick={() =>
                run(async () =>
                  setSatResult(
                    (await api.post("/aerial/satellite", JSON.parse(satellite))).data.data,
                  ),
                )
              }
            >
              {t("aerial.calculate")}
            </Button>
            {satResult && (
              <>
                <Alert severity="info">
                  {t(satResult.simulation ? "aerial.synthetic" : "aerial.imported")}
                </Alert>
                {[satResult.before, satResult.after].map((s, i) => (
                  <Typography key={i}>
                    {s.date} · {s.resolutionM} m · {s.attribution} · NDVI{" "}
                    {s.ndvi?.toFixed(3) ?? "—"} · NDWI {s.ndwi?.toFixed(3) ?? "—"} ·{" "}
                    {t("aerial.cloud")} {(s.cloudFraction * 100).toFixed(1)}%
                  </Typography>
                ))}
                <Typography>
                  Δ NDVI {satResult.deltaNdvi?.toFixed(3) ?? "—"} · Δ NDWI{" "}
                  {satResult.deltaNdwi?.toFixed(3) ?? "—"}
                </Typography>
              </>
            )}
          </Stack>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="h3">{t("aerial.gnss")}</Typography>
            <Button onClick={locate}>{t("aerial.location")}</Button>
            <Button
              onClick={() =>
                run(async () =>
                  setNavigation((await api.post("/aerial/gnss", { fix: null })).data.data),
                )
              }
            >
              {t("aerial.missing")}
            </Button>
            {navigation && (
              <>
                <Alert severity="info">
                  {t(`aerial.quality.${navigation.quality}`)} · {t("aerial.distanceLimit")}
                </Alert>
                {navigation.services.map((s) => (
                  <Stack key={s.id} spacing={0.5}>
                    <Typography>
                      {s.name[i18n.language] ?? s.name.en} · {s.distanceM} m ({s.minM ?? "?"}–
                      {s.maxM ?? "?"} m) ·{" "}
                      {new Date(s.verifiedAt).toLocaleDateString(i18n.language)}
                    </Typography>
                    <Button
                      component="a"
                      href={directionsLink({
                        lat: s.location.coordinates[1],
                        lng: s.location.coordinates[0],
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t("aerial.directions")}
                    </Button>
                  </Stack>
                ))}
              </>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
