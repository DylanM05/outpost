// Plays the relay suites on several emulated machines at once. CI uses this;
// `npm test` still runs the same files on one machine each.
import { mkdtempSync } from "node:fs";
import { availableParallelism, freemem, tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "vitest/config";

// Leave a core for the host, and allow 1 GB for each machine (they use about 0.7).
const fits = Math.min(availableParallelism() - 1, Math.floor(freemem() / 2 ** 30), 12);
const machines = Math.max(1, Number(process.env.OUTPOST_RELAY_MACHINES) || fits);
const queue = mkdtempSync(join(tmpdir(), "outpost-relay-"));
console.log(`Relay machines: ${machines} (${availableParallelism()} cores, ${(freemem() / 2 ** 30).toFixed(1)} GB free)`);

export default defineConfig({
  test: {
    environment: "node",
    testTimeout: 30_000,
    hookTimeout: 60_000,
    maxWorkers: machines,
    // V8's optimizing compiler makes one machine about 30% faster but keeps
    // nearly two more cores busy. With several machines those cores do more
    // by running another machine.
    execArgv: machines > 1 ? ["--liftoff-only"] : [],
    projects: [
      // Its tests build on each other, so they stay on one machine.
      { extends: true, test: { name: "machine", include: ["tests/relay-machine.test.ts"] } },
      ...Array.from({ length: machines }, (_, i) => ({
        extends: true as const,
        test: {
          name: `relay-${i + 1}`,
          include: ["tests/relay-content.test.ts", "tests/relay-answers.test.ts"],
          env: { OUTPOST_RELAY_QUEUE: queue },
        },
      })),
    ],
  },
});
