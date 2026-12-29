import mongoose from "mongoose";
import { CYBER_VERDICTS } from "../../../../shared/cyberAnalysis.js";
const { Schema, Types } = mongoose;
const schema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true },
    version: { type: String, required: true },
    verdict: { type: String, enum: CYBER_VERDICTS, required: true },
    helpful: { type: Boolean, required: true },
  },
  { timestamps: true, collection: "cyber_feedback" },
);
schema.index({ userId: 1, version: 1, verdict: 1 }, { unique: true });
export const CyberFeedback =
  mongoose.models.CyberFeedback || mongoose.model("CyberFeedback", schema);
