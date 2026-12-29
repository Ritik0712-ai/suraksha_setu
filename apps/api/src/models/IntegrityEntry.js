import mongoose from "mongoose";
const { Schema, Types } = mongoose;
const schema = new Schema(
  {
    seq: { type: Number, required: true, unique: true },
    auditId: { type: Types.ObjectId, required: true, unique: true },
    prev: { type: String, required: true },
    digest: { type: String, required: true },
    hash: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "integrity_entries" },
);
export const IntegrityEntry =
  mongoose.models.IntegrityEntry || mongoose.model("IntegrityEntry", schema);
