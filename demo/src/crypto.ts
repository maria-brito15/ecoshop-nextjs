// What the app uses of node:crypto.
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { Buffer } from "buffer";

export function createHash(_algorithm: "sha256") {
  return { update: (text: string) => ({ digest: (_format: "hex") => bytesToHex(sha256(utf8ToBytes(text))) }) };
}

export function randomBytes(size: number): Buffer {
  const bytes = Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(size)));
  const text = bytes.toString.bind(bytes);
  // The browser Buffer has no "base64url".
  bytes.toString = ((format?: string, ...rest: number[]) =>
    format === "base64url"
      ? text("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
      : text(format as "hex", ...rest)) as typeof bytes.toString;
  return bytes;
}

/** Same range rules as Node: `randomInt(max)` or `randomInt(min, max)`, max excluded. */
export function randomInt(a: number, b?: number): number {
  const [min, max] = b === undefined ? [0, a] : [a, b];
  const range = max - min;
  const limit = Math.floor(2 ** 32 / range) * range;
  const box = new Uint32Array(1);
  do globalThis.crypto.getRandomValues(box);
  while (box[0] >= limit);
  return min + (box[0] % range);
}
