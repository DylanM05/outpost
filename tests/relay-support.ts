// Starts the relay machine in Node from the files `npm run vm` builds.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { beforeEach } from "vitest";
import { RelayMachine, type Manifest } from "../src/relay/machine";

const vm = join(__dirname, "..", "public", "vm");
export const machineBuilt = existsSync(join(vm, "manifest.json"));

export async function startMachine(): Promise<RelayMachine> {
  const manifest = JSON.parse(readFileSync(join(vm, "manifest.json"), "utf8")) as Manifest;
  const state = readFileSync(join(vm, manifest.state));
  const machine = await RelayMachine.start({
    wasm: createRequire(import.meta.url).resolve("v86/build/v86.wasm"),
    base: vm + "/",
    manifest,
    state: state.buffer.slice(state.byteOffset, state.byteOffset + state.byteLength) as ArrayBuffer,
  });
  if (process.env.OUTPOST_RELAY_QUEUE) await allowMoreTime(machine);
  return machine;
}

// Machines that share a computer each run at about half speed, so time limits
// that suit one machine cut off work that would have passed. Give them four
// times as long, here only: learners keep the limits in src/relay.
const MORE_TIME = 4;
const MORE_TIME_PY = `
def _more_time(real, usual):
    def patient(*args, timeout=usual, **named):
        return real(*args, timeout=timeout * ${MORE_TIME}, **named)
    return patient

run, tests_in = _more_time(run, 10), _more_time(tests_in, 20)
`;

async function allowMoreTime(machine: RelayMachine) {
  const { exec, nextPrompt, reset } = machine;
  machine.exec = (code, persist, timeoutMs = 30_000) => exec.call(machine, code, persist, timeoutMs * MORE_TIME);
  machine.nextPrompt = (timeoutMs = 20_000) => nextPrompt.call(machine, timeoutMs * MORE_TIME);
  // A reset puts the machine's own check library back.
  machine.reset = async () => {
    await reset.call(machine);
    await machine.call(MORE_TIME_PY, true);
  };
  await machine.call(MORE_TIME_PY, true);
}

// vitest.relay.config.ts opens the same file on several machines. Each test
// goes to the first machine to make its folder, and the others skip it. The
// relay reporter fails the run unless every test passed on exactly one.
// Without a queue (plain `npm test`), one machine runs everything.
// Only for tests that start from a reset machine.
export function shareTests() {
  const queue = process.env.OUTPOST_RELAY_QUEUE;
  if (!queue) return;
  beforeEach(({ task, skip }) => {
    // An id is a hash of the project and file, then the test's position.
    const position = task.id.slice(task.id.indexOf("_"));
    try {
      mkdirSync(join(queue, basename(task.file.filepath) + position));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      skip("on another machine");
    }
  });
}
