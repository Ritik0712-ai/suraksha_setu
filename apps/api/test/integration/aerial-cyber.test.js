import { expect, it } from "vitest";
import { useTestDb } from "../helpers/db.js";
import { createUser, loginAs, makeApp, seedJurisdictions, testEnv } from "../helpers/app.js";
import { Department } from "../../src/models/Department.js";
import { CyberFeedback } from "../../src/models/CyberFeedback.js";
const env = testEnv({ EXPANSION_ENABLED: "1" });
useTestDb();
const input = {
  polygon: [
    { lat: 23.2, lng: 77.08 },
    { lat: 23.2, lng: 77.082 },
    { lat: 23.202, lng: 77.082 },
    { lat: 23.202, lng: 77.08 },
  ],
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
it("enforces survey owner and staff roles, validates geometry, exports synthetic waypoints", async () => {
  const { village, gp } = await seedJurisdictions();
  const dept = await Department.create({
    code: "GP_SAMPLE",
    name: { en: "Synthetic department", hi: "कृत्रिम विभाग" },
    jurisdictionId: gp._id,
    handlesCategories: ["garbage"],
  });
  gp.defaultDepartmentId = dept._id;
  await gp.save();
  await createUser({ jurisdictionId: village._id });
  const officer = await createUser({
    role: "authority",
    phone: "+919800010101",
    jurisdictionId: village._id,
    authority: { jurisdictionIds: [gp._id] },
  });
  const other = await createUser({
    role: "authority",
    phone: "+919800010102",
    jurisdictionId: village._id,
    authority: { jurisdictionIds: [gp._id] },
  });
  const ctx = makeApp({ env });
  const citizen = await loginAs(ctx.api, "9812345678");
  const staff = await loginAs(ctx.api, officer.phone);
  const outsider = await loginAs(ctx.api, other.phone);
  expect((await citizen("post", "/aerial/plan").send(input)).status).toBe(403);
  const complaint = await citizen("post", "/complaints").send({
    category: "garbage",
    location: { lat: 23.201, lng: 77.081 },
  });
  expect(complaint.status).toBe(201);
  const planned = await staff("post", "/aerial/plan").send(input);
  expect(planned.status).toBe(200);
  expect(planned.body.data.gsdCmPx).toBe(3);
  expect(planned.body.data.issues.map((c) => c.id)).toContain(complaint.body.data.id);
  const saved = await staff("post", "/aerial/surveys").send({ name: "Synthetic sample", input });
  expect(saved.status).toBe(201);
  const id = saved.body.data._id;
  const observation = await staff("post", `/aerial/surveys/${id}/observations`).send({
    complaintId: complaint.body.data.id,
    source: "simulated",
    note: "Synthetic sample only",
  });
  expect(observation.status).toBe(201);
  const imagePath = `/aerial/surveys/${id}/observations/${observation.body.data._id}/image`;
  const image = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
  expect(
    (
      await staff("post", imagePath)
        .field("attribution", "Synthetic image")
        .field("consent", "false")
        .attach("image", image, "sample.jpg")
    ).status,
  ).toBe(400);
  const uploaded = await staff("post", imagePath)
    .field("attribution", "Synthetic image")
    .field("consent", "true")
    .attach("image", image, "sample.jpg");
  expect(uploaded.status).toBe(201);
  expect(uploaded.body.data.evidence.originalSha256).toMatch(/^[a-f0-9]{64}$/);
  expect(
    (await staff("post", `/aerial/surveys/${id}/observations/${observation.body.data._id}/review`))
      .body.data.reviewed,
  ).toBe(true);

  expect((await outsider("get", `/aerial/surveys/${id}`)).status).toBe(404);
  const geo = await staff("get", `/aerial/surveys/${id}/geojson`);
  expect(geo.body.data.features[0].properties.simulation).toBe(true);
  expect(geo.body.data.features[0].geometry.coordinates.length).toBeGreaterThan(2);
  expect((await staff("get", `/aerial/surveys/${id}/csv`)).text).toContain(
    "index,latitude,longitude",
  );
  const missing = await staff("post", "/aerial/gnss").send({ fix: null });
  expect(missing.body.data).toMatchObject({
    quality: "missing",
    services: [],
    routeVerified: false,
  });
  const pixel = { red: 0.2, green: 0.3, nir: 0.6, cloud: false };
  const sample = {
    date: "2026-09-01",
    resolutionM: 10,
    attribution: "Synthetic sample",
    source: "synthetic",
    pixels: [pixel],
  };
  const sat = await staff("post", "/aerial/satellite").send({
    before: sample,
    after: { ...sample, date: "2026-10-01" },
  });
  expect(sat.status).toBe(200);
  expect(sat.body.data).toMatchObject({
    simulation: true,
    comparable: true,
    deltaNdvi: 0,
    deltaNdwi: 0,
  });
});
it("returns bounded cyber rule results without retaining input, and accepts only minimal citizen feedback", async () => {
  const { village } = await seedJurisdictions();
  await createUser({ jurisdictionId: village._id });
  const ctx = makeApp({ env });
  const off = makeApp();
  expect(
    (
      await off
        .api()
        .post("/api/v1/cyber/analyze")
        .send({ kind: "link", text: "https://example.test" })
    ).status,
  ).toBe(404);
  const res = await ctx
    .api()
    .post("/api/v1/cyber/analyze")
    .send({ kind: "link", text: "https://sbi.co.in@evil.test/?secret=private-input" });
  expect(res.status).toBe(200);
  expect(res.body.data.verdict).toBe("suspicious");
  expect(JSON.stringify(res.body)).not.toContain("private-input");
  const citizen = await loginAs(ctx.api, "9812345678");
  expect(
    (await citizen("post", "/cyber/feedback").send({ verdict: "suspicious", helpful: true }))
      .status,
  ).toBe(200);
  expect(
    (
      await citizen("post", "/cyber/feedback").send({
        verdict: "suspicious",
        helpful: true,
        text: "private-input",
      })
    ).status,
  ).toBe(400);
  expect(JSON.stringify(await CyberFeedback.find().lean())).not.toContain("private-input");
});
