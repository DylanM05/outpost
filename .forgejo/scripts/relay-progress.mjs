import { basename } from "node:path";

// The relay suites open each file on several machines, and each test runs on
// one of them (tests/relay-support.ts). Log tests as they finish, show slow
// ones, and fail the run unless every test passed exactly once.
export default class RelayProgress {
  passes = new Map();
  running = new Map();

  // The same on every machine: the file, then the test's position in it.
  key(test) {
    return basename(test.module.moduleId) + test.id.slice(test.id.indexOf("_"));
  }

  onTestRunStart() {
    this.timer = setInterval(() => {
      for (const [test, started] of this.running) {
        const seconds = Math.round((Date.now() - started) / 1000);
        if (seconds >= 30) console.log(`  ${test.name} still running after ${seconds}s on ${test.project.name}`);
      }
    }, 30_000).unref();
  }

  onTestModuleCollected(module) {
    for (const test of module.children.allTests()) {
      if (!this.passes.has(this.key(test))) this.passes.set(this.key(test), { name: test.fullName, count: 0 });
    }
  }

  onTestCaseReady(test) {
    // With --bail=1 Vitest reports every test again after a failure.
    if (this.failed) return;
    this.running.set(test, Date.now());
  }

  onTestCaseResult(test) {
    if (this.failed) return;
    const started = this.running.get(test);
    this.running.delete(test);
    const { state } = test.result();
    if (state === "skipped") return;
    this.failed = state === "failed";
    if (state === "passed") this.passes.get(this.key(test)).count++;
    const done = [...this.passes.values()].filter((t) => t.count).length;
    console.log(`[${done}/${this.passes.size}] ${test.name} ${state} in ${((Date.now() - started) / 1000).toFixed(1)}s on ${test.project.name}`);
  }

  onTestRunEnd() {
    clearInterval(this.timer);
    if (this.failed) {
      console.log("::error::A relay test failed, so the rest were stopped. See Failed Tests above.");
      process.exitCode = 1;
      return;
    }
    const wrong = [...this.passes.values()].filter((t) => t.count !== 1);
    if (this.passes.size && !wrong.length) {
      console.log(`All ${this.passes.size} relay tests passed, each on one machine.`);
      return;
    }
    console.log(`::error::${wrong.length} of ${this.passes.size} relay tests didn't pass exactly once`);
    for (const { name, count } of wrong.slice(0, 20)) console.log(`  ${name}: passed ${count} times`);
    process.exitCode = 1;
  }
}
