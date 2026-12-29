import { createHash } from "node:crypto";
export const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
export async function evidenceFor(storage, stored, buffer, mime) {
  const originalSha256 = sha256(buffer);
  let storedSha256 = null;
  try {
    const bytes = await storage.readEvidence?.(stored.publicId, stored.url);
    if (bytes) storedSha256 = sha256(bytes);
  } catch {
    /* Original hash still proves received bytes; storage verification unavailable. */
  }
  return {
    version: 1,
    originalSha256,
    originalBytes: buffer.length,
    mime,
    storedSha256,
    receivedAt: new Date(),
  };
}
export async function verifyEvidence(storage, meta, publicId, url) {
  if (!meta) return { status: "legacy_unavailable" };
  if (!meta.storedSha256 || !storage?.readEvidence)
    return { status: "unavailable", metadata: meta };
  try {
    const bytes = await storage.readEvidence(publicId, url);
    return {
      status: bytes
        ? sha256(bytes) === meta.storedSha256
          ? "verified"
          : "mismatch"
        : "unavailable",
      metadata: meta,
    };
  } catch {
    return { status: "unavailable", metadata: meta };
  }
}
