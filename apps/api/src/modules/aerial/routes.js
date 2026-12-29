import { Router } from "express";
import multer from "multer";
import { sniffImage } from "../../lib/storage.js";
import { evidenceFor } from "../../lib/evidence.js";
import { audit } from "../../lib/audit.js";
import { z } from "zod";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { scopeFilter, assertInScope } from "../../lib/scope.js";
import { AppError } from "../../lib/errors.js";
import { Complaint } from "../../models/Complaint.js";
import { Survey } from "../../models/Survey.js";
import { EmergencyService } from "../../models/EmergencyService.js";
import { distanceM } from "../../lib/distance.js";
import { objectId } from "../auth/schemas.js";
import { planSurvey, satelliteIndices } from "../../../../../shared/surveyGeometry.js";
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const point = z
  .object({ lat: z.number().min(6).max(38), lng: z.number().min(68).max(98) })
  .strict();
const input = z
  .object({
    polygon: z.array(point).min(3).max(100),
    altitudeM: z.number().min(10).max(500),
    sensorWidthMm: z.number().min(1).max(100),
    sensorHeightMm: z.number().min(1).max(100),
    focalLengthMm: z.number().min(1).max(200),
    imageWidthPx: z.number().int().min(100).max(30000),
    imageHeightPx: z.number().int().min(100).max(30000),
    sideOverlap: z.number().min(0).max(0.95),
    forwardOverlap: z.number().min(0).max(0.95),
    speedMps: z.number().min(1).max(50),
    enduranceMin: z.number().min(1).max(300),
    reservePercent: z.number().min(10).max(90),
    turnSeconds: z.number().min(0).max(120),
    transitM: z.number().min(0).max(20000),
    windEastMps: z.number().min(-50).max(50),
    windNorthMps: z.number().min(-50).max(50),
  })
  .strict();
const surveyBody = z.object({ name: z.string().trim().min(1).max(80), input }).strict();
const sample = z
  .object({
    date: z.iso.date(),
    resolutionM: z.number().positive().max(1000),
    attribution: z.string().trim().min(1).max(200),
    source: z.enum(["synthetic", "authorized_import"]),
    pixels: z
      .array(
        z
          .object({
            red: z.number().min(0).max(1),
            green: z.number().min(0).max(1),
            nir: z.number().min(0).max(1),
            cloud: z.boolean(),
          })
          .strict(),
      )
      .min(1)
      .max(500),
  })
  .strict();
const idParam = { params: z.object({ id: objectId }) };
function compute(input) {
  try {
    return planSurvey(input);
  } catch (err) {
    if (err instanceof RangeError)
      throw new AppError("VALIDATION_ERROR", "validation", [
        { field: "polygon", issue: err.message },
      ]);
    throw err;
  }
}
async function issues(user, plan) {
  const boundary = plan.polygon.map((p) => [p.lng, p.lat]);
  boundary.push(boundary[0]);
  const rows = await Complaint.find({
    ...scopeFilter(user),
    location: { $geoWithin: { $geometry: { type: "Polygon", coordinates: [boundary] } } },
  })
    .select("complaintNo category location status")
    .limit(200)
    .lean();
  return rows.map((c) => ({
    id: String(c._id),
    complaintNo: c.complaintNo,
    category: c.category,
    status: c.status,
    location: c.location,
  }));
}
async function surveyFor(req) {
  const filter = {
    _id: req.params.id,
    ...(req.user.role === "admin" ? {} : { ownerId: req.user._id }),
  };
  const doc = await Survey.findOne(filter);
  if (!doc) throw new AppError("NOT_FOUND");
  if (req.user.role !== "admin" && doc.observations.length) {
    const ids = [...new Set(doc.observations.map((o) => String(o.complaintId)))];
    const count = await Complaint.countDocuments({ ...scopeFilter(req.user), _id: { $in: ids } });
    if (count !== ids.length) throw new AppError("FORBIDDEN");
  }
  return doc;
}
export function aerialRouter({ env, storage }) {
  const r = Router();
  r.use(requireAuth(env), requireRole("authority", "admin"));
  r.post(
    "/plan",
    validate({ body: input }),
    wrap(async (req, res) => {
      const plan = compute(req.body);
      res.json({ data: { ...plan, issues: await issues(req.user, plan) } });
    }),
  );
  r.get(
    "/surveys",
    wrap(async (req, res) =>
      res.json({
        data: await Survey.find(req.user.role === "admin" ? {} : { ownerId: req.user._id })
          .select("name createdAt plan.areaM2")
          .sort({ createdAt: -1 })
          .limit(100)
          .lean(),
      }),
    ),
  );
  r.post(
    "/surveys",
    validate({ body: surveyBody }),
    wrap(async (req, res) => {
      const plan = compute(req.body.input);
      const doc = await Survey.create({
        ownerId: req.user._id,
        name: req.body.name,
        input: req.body.input,
        plan,
      });
      res.status(201).json({ data: doc });
    }),
  );
  r.get(
    "/surveys/:id",
    validate(idParam),
    wrap(async (req, res) => {
      const doc = await surveyFor(req);
      res.json({ data: { ...doc.toObject(), issues: await issues(req.user, doc.plan) } });
    }),
  );
  r.post(
    "/surveys/:id/observations",
    validate({
      ...idParam,
      body: z
        .object({
          complaintId: objectId,
          note: z.string().trim().min(2).max(300),
          source: z.enum(["simulated", "imported"]),
          attribution: z.string().trim().max(200).optional(),
        })
        .strict(),
    }),
    wrap(async (req, res) => {
      const doc = await surveyFor(req);
      const complaint = await Complaint.findById(req.body.complaintId);
      if (!complaint) throw new AppError("NOT_FOUND");
      assertInScope(req.user, complaint);
      const inArea = (await issues(req.user, doc.plan)).some((c) => c.id === req.body.complaintId);
      if (!inArea) throw new AppError("FORBIDDEN");
      if (req.body.source === "imported" && !req.body.attribution)
        throw new AppError("VALIDATION_ERROR");
      if (doc.observations.length >= 100) throw new AppError("CONFLICT");
      doc.observations.push(req.body);
      await doc.save();
      res.status(201).json({ data: doc.observations.at(-1) });
    }),
  );
  r.post(
    "/surveys/:id/observations/:observationId/image",
    validate({ params: z.object({ id: objectId, observationId: objectId }) }),
    (req, res, next) =>
      multer({
        storage: multer.memoryStorage(),
        limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2, fieldSize: 500 },
      }).single("image")(req, res, (err) =>
        err ? next(new AppError("VALIDATION_ERROR")) : next(),
      ),
    wrap(async (req, res) => {
      const doc = await surveyFor(req);
      const observation = doc.observations.id(req.params.observationId);
      if (!observation) throw new AppError("NOT_FOUND");
      const complaint = await Complaint.findById(observation.complaintId);
      if (!complaint) throw new AppError("NOT_FOUND");
      assertInScope(req.user, complaint);
      const parsed = z
        .object({ attribution: z.string().trim().min(1).max(200), consent: z.literal("true") })
        .strict()
        .safeParse(req.body);
      const mime = sniffImage(req.file?.buffer);
      if (!parsed.success || !mime) throw new AppError("VALIDATION_ERROR");
      if (observation.imagePublicId) throw new AppError("CONFLICT");
      if (!storage) throw new AppError("INTERNAL", "upload_failed");
      const stored = await storage.upload(req.file.buffer, { folder: "aerial-samples", mime });
      const evidence = await evidenceFor(storage, stored, req.file.buffer, mime);
      const updated = await Survey.updateOne(
        {
          _id: doc._id,
          observations: { $elemMatch: { _id: observation._id, imagePublicId: { $exists: false } } },
        },
        {
          $set: {
            "observations.$.imageUrl": stored.url,
            "observations.$.imagePublicId": stored.publicId,
            "observations.$.imageEvidence": evidence,
            "observations.$.attribution": parsed.data.attribution,
            "observations.$.imageConsentAt": new Date(),
            "observations.$.reviewed": false,
          },
          $unset: { "observations.$.reviewedAt": 1, "observations.$.reviewedBy": 1 },
        },
      ).catch(async (err) => {
        await storage.destroy(stored.publicId).catch(() => {});
        throw err;
      });
      if (!updated.modifiedCount) {
        await storage.destroy(stored.publicId).catch(() => {});
        throw new AppError("CONFLICT");
      }
      await audit(req, {
        action: "survey.sample_image_uploaded",
        targetType: "surveys",
        targetId: doc._id,
      });
      res.status(201).json({ data: { imageUrl: stored.url, evidence, reviewed: false } });
    }),
  );
  r.post(
    "/surveys/:id/observations/:observationId/review",
    validate({ params: z.object({ id: objectId, observationId: objectId }) }),
    wrap(async (req, res) => {
      const doc = await surveyFor(req);
      const o = doc.observations.id(req.params.observationId);
      if (!o) throw new AppError("NOT_FOUND");
      const c = await Complaint.findById(o.complaintId);
      if (!c) throw new AppError("NOT_FOUND");
      assertInScope(req.user, c);
      o.reviewed = true;
      o.reviewedAt = new Date();
      o.reviewedBy = req.user._id;
      await doc.save();
      await audit(req, {
        action: "survey.observation_reviewed",
        targetType: "surveys",
        targetId: doc._id,
      });
      res.json({ data: o });
    }),
  );
  r.get(
    "/surveys/:id/geojson",
    validate(idParam),
    wrap(async (req, res) => {
      const d = await surveyFor(req);
      const coords = d.plan.waypoints.map((p) => [p.lng, p.lat]);
      res.json({
        data: {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: { name: d.name, simulation: true },
              geometry: { type: "LineString", coordinates: coords },
            },
          ],
        },
      });
    }),
  );
  r.get(
    "/surveys/:id/csv",
    validate(idParam),
    wrap(async (req, res) => {
      const d = await surveyFor(req);
      res
        .type("text/csv")
        .send(
          "index,latitude,longitude\n" +
            d.plan.waypoints.map((p, i) => `${i + 1},${p.lat},${p.lng}`).join("\n"),
        );
    }),
  );
  r.post(
    "/satellite",
    validate({ body: z.object({ before: sample, after: sample }).strict() }),
    wrap(async (req, res) => {
      const before = satelliteIndices(req.body.before.pixels),
        after = satelliteIndices(req.body.after.pixels);
      const meta = ({ pixels, ...rest }) => ({ ...rest, totalPixels: pixels.length });
      const comparable =
        req.body.before.resolutionM === req.body.after.resolutionM &&
        req.body.before.pixels.length === req.body.after.pixels.length;
      const alignedBefore = req.body.before.pixels.map((p, i) => ({
        ...p,
        cloud:
          p.cloud ||
          Boolean(req.body.after.pixels[i]?.cloud) ||
          p.red + p.nir === 0 ||
          p.green + p.nir === 0 ||
          !req.body.after.pixels[i] ||
          req.body.after.pixels[i].red + req.body.after.pixels[i].nir === 0 ||
          req.body.after.pixels[i].green + req.body.after.pixels[i].nir === 0,
      }));
      const alignedAfter = req.body.after.pixels.map((p, i) => ({
        ...p,
        cloud:
          p.cloud ||
          Boolean(req.body.before.pixels[i]?.cloud) ||
          p.red + p.nir === 0 ||
          p.green + p.nir === 0 ||
          !req.body.before.pixels[i] ||
          req.body.before.pixels[i].red + req.body.before.pixels[i].nir === 0 ||
          req.body.before.pixels[i].green + req.body.before.pixels[i].nir === 0,
      }));
      const x = satelliteIndices(alignedBefore),
        y = satelliteIndices(alignedAfter);
      res.json({
        data: {
          before: { ...meta(req.body.before), ...before },
          after: { ...meta(req.body.after), ...after },
          comparable,
          deltaNdvi: comparable && x.ndvi !== null && y.ndvi !== null ? y.ndvi - x.ndvi : null,
          deltaNdwi: comparable && x.ndwi !== null && y.ndwi !== null ? y.ndwi - x.ndwi : null,
          assumption: "caller_aligned_samples_no_georeferencing",
          simulation:
            req.body.before.source === "synthetic" || req.body.after.source === "synthetic",
        },
      });
    }),
  );
  r.post(
    "/gnss",
    validate({
      body: z
        .object({
          fix: point.nullable(),
          accuracyM: z.number().min(0).max(100000).optional(),
          at: z.iso.datetime().optional(),
          approximate: z.boolean().default(false),
        })
        .strict(),
    }),
    wrap(async (req, res) => {
      const { fix, accuracyM, at, approximate } = req.body;
      const ageS = at ? Math.max(0, (Date.now() - new Date(at).getTime()) / 1000) : null;
      const quality = !fix
        ? "missing"
        : approximate || accuracyM === undefined || accuracyM > 100 || ageS === null || ageS > 120
          ? "uncertain"
          : "recent";
      const candidates = fix
        ? await EmergencyService.find({
            active: true,
            location: {
              $nearSphere: {
                $geometry: { type: "Point", coordinates: [fix.lng, fix.lat] },
                $maxDistance: 50000,
              },
            },
          })
            .select("name type location verifiedAt")
            .limit(8)
            .lean()
        : [];
      res.json({
        data: {
          quality,
          accuracyM: accuracyM ?? null,
          ageS,
          services: candidates.map((s) => {
            const d = distanceM(fix, {
              lat: s.location.coordinates[1],
              lng: s.location.coordinates[0],
            });
            return {
              id: String(s._id),
              name: s.name,
              type: s.type,
              verifiedAt: s.verifiedAt,
              location: s.location,
              distanceM: d,
              minM: accuracyM === undefined ? null : Math.max(0, d - accuracyM),
              maxM: accuracyM === undefined ? null : d + accuracyM,
            };
          }),
          distanceType: "straight_line",
          routeVerified: false,
        },
      });
    }),
  );
  return r;
}
