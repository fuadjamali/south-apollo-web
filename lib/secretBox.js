import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// SERVER ONLY. Keeps a secret (an API key) unreadable in the database: AES-256-GCM with a key made from NEXTAUTH_SECRET
// and the purpose, so a database copy alone does not give the secret away.

function keyFor(secret, purpose) {
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set.");
  return createHash("sha256").update(`${purpose}\n${secret}`).digest();
}

export function seal(value, secret, purpose) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(secret, purpose), iv);
  const text = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", iv, cipher.getAuthTag(), text].map((part) => (typeof part === "string" ? part : part.toString("base64"))).join(".");
}

// null when it cannot be read: damaged, or NEXTAUTH_SECRET has changed since it was saved.
export function open(sealed, secret, purpose) {
  try {
    const [version, iv, tag, text] = (sealed || "").split(".");
    if (version !== "v1") return null;
    const decipher = createDecipheriv("aes-256-gcm", keyFor(secret, purpose), Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(text, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
