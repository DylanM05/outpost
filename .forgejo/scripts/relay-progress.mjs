// Each relay suite runs one file, one test at a time. Show the current
// mission even when a slow emulated command has yet to return.
export default class RelayProgress {
  completed = 0;

  onTestModuleCollected(module) {
    this.total = Array.from(module.children.allTests()).length;
    console.log(`Starting relay machine for ${this.total} tests`);
  }

  onTestCaseReady(test) {
    // With --bail=1 Vitest still emits callbacks for all pending tests.
    if (this.failed) return;
    this.started = Date.now();
    const label = `[${this.completed + 1}/${this.total}] ${test.name}`;
    console.log(label);
    this.timer = setInterval(() => {
      console.log(`${label} still running after ${Math.round((Date.now() - this.started) / 1000)}s`);
    }, 30_000).unref();
  }

  onTestCaseResult(test) {
    if (this.failed) return;
    clearInterval(this.timer);
    this.completed++;
    const state = test.result().state;
    this.failed = state === "failed";
    console.log(`  ${state} in ${((Date.now() - this.started) / 1000).toFixed(1)}s`);
  }

  onTestRunEnd() {
    clearInterval(this.timer);
  }
}
