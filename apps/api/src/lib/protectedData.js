import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Keys are explicitly provisioned, versioned, and separate from JWT/refresh-token material.
export function keyring(env) {
  if (!env.DATA_ENCRYPTION_KEYS || !env.DATA_ENCRYPTION_ACTIVE_KEY) return null;
  const keys = JSON.parse(env.DATA_ENCRYPTION_KEYS);
  const parsed = new Map(
    Object.entries(keys).map(([version, key]) => {
      if (
        !/^[a-zA-Z0-9_-]{1,32}$/.test(version) ||
        typeof key !== "string" ||
        !/^[a-fA-F0-9]{64}$/.test(key)
      )
        throw new Error("Invalid encryption keyring");
      return [version, Buffer.from(key, "hex")];
    }),
  );
  if (!parsed.has(env.DATA_ENCRYPTION_ACTIVE_KEY)) throw new Error("Missing active encryption key");
  return { keys: parsed, active: env.DATA_ENCRYPTION_ACTIVE_KEY };
}
export function seal(value, ring, context) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", ring.keys.get(ring.active), nonce);
  cipher.setAAD(Buffer.from(`${ring.active}:${context}`));
  const ciphertext = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
  return {
    version: ring.active,
    nonce: nonce.toString("base64url"),
    ciphertext: ciphertext.toString("base64url"),
    tag: cipher.getAuthTag().toString("base64url"),
  };
}
export function open(envelope, ring, context) {
  const key = ring.keys.get(envelope.version);
  if (!key) throw new Error("Unknown encryption key version");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(envelope.nonce, "base64url"));
  decipher.setAAD(Buffer.from(`${envelope.version}:${context}`));
  decipher.setAuthTag(Buffer.from(envelope.tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

/** Produce a reversible migration patch for a non-searchable complaint phone. The caller must scope and audit the migration. */
export function complaintPhonePatch(row, ring, direction) {
  const contact = row.onBehalfOf;
  if (!contact) return null;
  const context = `complaint-phone:${row.complaintNo}`;
  if (direction === "encrypt" && contact.phone && !contact.encryptedPhone) {
    return {
      $set: {
        "onBehalfOf.encryptedPhone": seal(contact.phone, ring, context),
        "onBehalfOf.phoneMasked": `••••${contact.phone.slice(-4)}`,
      },
      $unset: { "onBehalfOf.phone": 1 },
    };
  }
  if (direction === "decrypt" && contact.encryptedPhone) {
    return {
      $set: { "onBehalfOf.phone": open(contact.encryptedPhone, ring, context) },
      $unset: { "onBehalfOf.encryptedPhone": 1, "onBehalfOf.phoneMasked": 1 },
    };
  }
  return null;
}
