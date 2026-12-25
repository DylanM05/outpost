import { afterEach, expect, test, vi } from "vitest";
import { missions } from "../src/content";
import { runJsMission } from "../src/js/harness";
import { webCrypto } from "../src/js/webcrypto";

afterEach(() => vi.unstubAllGlobals());
const text = (value: string) => new TextEncoder().encode(value);

test("the plain HTTP stand-in agrees with Web Crypto", async () => {
  const algorithm = { name: "HMAC", hash: "SHA-256" };
  const ours = await webCrypto.importKey("raw", text("ridge"), algorithm, false, ["sign", "verify"]);
  const theirs = await crypto.subtle.importKey("raw", text("ridge"), algorithm, false, ["sign", "verify"]);
  const signature = await webCrypto.sign("HMAC", ours, text("report"));
  expect(await crypto.subtle.verify("HMAC", theirs, signature, text("report"))).toBe(true);
  expect(await webCrypto.verify("HMAC", ours, signature, text("report"))).toBe(true);
  expect(await webCrypto.verify("HMAC", ours, signature, text("changed"))).toBe(false);
  expect(await webCrypto.verify("HMAC", ours, signature.slice(1), text("report"))).toBe(false);
  expect(new Uint8Array(await webCrypto.digest("SHA-256", text("a")))).toEqual(new Uint8Array(await crypto.subtle.digest("SHA-256", text("a"))));
});

test.each(missions.filter(m => m.language === "javascript" && m.solution.includes("crypto.subtle")).map(m => [m.id, m] as const))(
  "%s works without the browser's Web Crypto", async (_, mission) => {
    vi.stubGlobal("crypto", { subtle: webCrypto, getRandomValues: crypto.getRandomValues.bind(crypto) });
    const result = await runJsMission(mission.solution, mission.checks, mission.hiddenChecks);
    expect(result.error).toBeNull();
    expect(result.checks.filter(c => !c.passed)).toEqual([]);
  });
