import mongoose from "mongoose";
const { Schema, Types } = mongoose;
const schema = new Schema(
  {
    ownerId: { type: Types.ObjectId, required: true },
    name: { type: String, required: true, maxlength: 80 },
    input: { type: Schema.Types.Mixed, required: true },
    plan: { type: Schema.Types.Mixed, required: true },
    observations: [
      {
        complaintId: { type: Types.ObjectId, required: true },
        note: { type: String, maxlength: 300, required: true },
        source: { type: String, enum: ["simulated", "imported"], required: true },
        attribution: { type: String, maxlength: 200 },
        imageUrl: String,
        imagePublicId: String,
        imageEvidence: Schema.Types.Mixed,
        imageConsentAt: Date,
        reviewed: { type: Boolean, default: false },
        reviewedAt: Date,
        reviewedBy: Types.ObjectId,
      },
    ],
  },
  { timestamps: true, collection: "surveys" },
);
schema.index({ ownerId: 1, createdAt: -1 });
export const Survey = mongoose.models.Survey || mongoose.model("Survey", schema);
