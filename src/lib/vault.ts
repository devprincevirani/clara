import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const version = "v1";

/**
 * Locks short secrets, such as AI keys, before they go into the database.
 *
 * AES-256-GCM hides the text and also notices any change to it. "owner" is the
 * id of the row it belongs to: a locked key copied to another row stays locked.
 */
export function createVault(base64Key: string) {
  const key = Buffer.from(base64Key, "base64");
  if (key.length !== 32) throw new Error("The encryption key must be 32 bytes.");

  return {
    lock(secret: string, owner: string): string {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      cipher.setAAD(Buffer.from(owner));
      const locked = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
      return [version, iv, cipher.getAuthTag(), locked]
        .map((part) => (typeof part === "string" ? part : part.toString("base64url")))
        .join(".");
    },

    unlock(box: string, owner: string): string {
      const [boxVersion, iv, tag, locked] = box.split(".");
      if (boxVersion !== version || !iv || !tag || !locked) {
        throw new Error("This secret has an unknown format.");
      }
      const decipher = createDecipheriv(
        "aes-256-gcm",
        key,
        Buffer.from(iv, "base64url"),
        { authTagLength: 16 },
      );
      decipher.setAAD(Buffer.from(owner));
      decipher.setAuthTag(Buffer.from(tag, "base64url"));
      return Buffer.concat([
        decipher.update(Buffer.from(locked, "base64url")),
        decipher.final(),
      ]).toString("utf8");
    },
  };
}

export type Vault = ReturnType<typeof createVault>;
