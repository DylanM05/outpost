// The parts of Web Crypto the JavaScript missions use: SHA-256 digests and
// HMAC-SHA256 keys. Only installed where the browser doesn't offer its own.
import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";

const secrets = new WeakMap<object, Uint8Array>();

function bytesOf(input: BufferSource): Uint8Array {
  return ArrayBuffer.isView(input)
    ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength).slice()
    : new Uint8Array(input).slice();
}

const nameOf = (algorithm: string | { name: string }) =>
  (typeof algorithm === "string" ? algorithm : algorithm.name).toUpperCase();

function need(ok: boolean, what: string) {
  if (!ok) throw new DOMException(`${what} isn't available on this connection. Open Outpost over HTTPS or on localhost.`, "NotSupportedError");
}

function secretOf(algorithm: string | { name: string }, key: CryptoKey, usage: KeyUsage): Uint8Array {
  need(nameOf(algorithm) === "HMAC", nameOf(algorithm));
  const secret = secrets.get(key);
  if (!secret || !key.usages.includes(usage)) throw new DOMException(`This key can't ${usage}.`, "InvalidAccessError");
  return secret;
}

export const webCrypto = {
  async digest(algorithm: string | { name: string }, data: BufferSource): Promise<ArrayBuffer> {
    need(nameOf(algorithm) === "SHA-256", nameOf(algorithm));
    return sha256(bytesOf(data)).slice().buffer as ArrayBuffer;
  },
  async importKey(
    format: string, data: BufferSource, algorithm: { name: string; hash: string | { name: string } },
    extractable: boolean, usages: KeyUsage[],
  ): Promise<CryptoKey> {
    need(format === "raw" && nameOf(algorithm) === "HMAC" && nameOf(algorithm.hash) === "SHA-256", "This kind of key");
    const key = { type: "secret", extractable, usages: [...usages], algorithm: { name: "HMAC", hash: { name: "SHA-256" } } } as unknown as CryptoKey;
    secrets.set(key, bytesOf(data));
    return key;
  },
  async sign(algorithm: string | { name: string }, key: CryptoKey, data: BufferSource): Promise<ArrayBuffer> {
    return hmac(sha256, secretOf(algorithm, key, "sign"), bytesOf(data)).slice().buffer as ArrayBuffer;
  },
  async verify(algorithm: string | { name: string }, key: CryptoKey, signature: BufferSource, data: BufferSource): Promise<boolean> {
    const expected = hmac(sha256, secretOf(algorithm, key, "verify"), bytesOf(data));
    const given = bytesOf(signature);
    let difference = expected.length ^ given.length;
    expected.forEach((byte, i) => { difference |= byte ^ (given[i] ?? 0); });
    return difference === 0;
  },
};
