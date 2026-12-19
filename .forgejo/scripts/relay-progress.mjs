// Each relay suite runs one file, one test at a time. Show the current
// mission even when a slow emulated command has yet to return.
export default class RelayProgress {
  completed = 0;

  onTestModuleCollected(module) {
    this.total = Array.from(module.children.allTests()).length;
    console.log(`Starting relay machine for ${this.total} tests`);
  }

  onTestCaseReady(test) {
    this.started = Date.now();
    const label = `[${this.completed + 1}/${this.total}] ${test.name}`;
    console.log(label);
    this.timer = setInterval(() => {
      console.log(`${label} still running after ${Math.round((Date.now() - this.started) / 1000)}s`);
    }, 30_000).unref();
  }

  onTestCaseResult(test) {
    clearInterval(this.timer);
    this.completed++;
    console.log(`  ${test.result().state} in ${((Date.now() - this.started) / 1000).toFixed(1)}s`);
  }

  onTestRunEnd() {
    clearInterval(this.timer);
  }
}
