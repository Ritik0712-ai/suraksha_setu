import mongoose from "mongoose";
const { Schema, Types } = mongoose;
const schema = new Schema(
  {
    groupKey: { type: String, required: true, unique: true },
    kind: { type: String, required: true },
    subject: { type: String, required: true },
    routeFamily: { type: String, required: true },
    count: { type: Number, default: 0 },
    severity: { type: String, enum: ["low", "medium", "high"], default: "low" },
    state: { type: String, enum: ["open", "acknowledged", "resolved"], default: "open" },
    firstSeenAt: { type: Date, required: true },
    lastSeenAt: { type: Date, required: true },
    note: { type: String, maxlength: 400 },
    reviewedBy: { type: Types.ObjectId, default: null },
    reviewedAt: Date,
    synthetic: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "security_incidents" },
);
schema.index({ state: 1, lastSeenAt: -1 });
schema.index({ lastSeenAt: 1 }, { expireAfterSeconds: 90 * 86400 });
export const SecurityIncident =
  mongoose.models.SecurityIncident || mongoose.model("SecurityIncident", schema);
