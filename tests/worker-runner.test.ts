import { afterEach, expect, test, vi } from "vitest";
import { WorkerRunner } from "../src/workerRunner";
import type { WorkerMessage } from "../src/python/worker";

afterEach(() => vi.useRealTimers());

function fakeRunner() {
  const workers: Worker[] = [];
  const runner = new WorkerRunner("Go", () => {
    const worker = { postMessage: vi.fn(), terminate: vi.fn() } as unknown as Worker;
    workers.push(worker);
    return worker;
  });
  const send = (data: WorkerMessage) => workers.at(-1)!.onmessage!(new MessageEvent("message", { data }));
  return { runner, workers, send };
}

test("the worker clock excludes startup and the next run recovers after a timeout", async () => {
  vi.useFakeTimers();
  const { runner, workers, send } = fakeRunner();
  const outcome = runner.run("loop", "");
  vi.advanceTimersByTime(15000);
  expect(workers).toHaveLength(1);
  send({ type: "started", id: 1 });
  vi.advanceTimersByTime(5000);
  expect(await outcome).toEqual({ kind: "timeout", seconds: 5 });
  expect(workers[0].terminate).toHaveBeenCalled();
  expect(workers).toHaveLength(2);
  send({ type: "ready" });
  const second = runner.run("ok", "");
  send({ type: "started", id: 2 });
  send({ type: "result", id: 2, json: '{"stdout":"ok"}' });
  expect(await second).toMatchObject({ kind: "finished", result: { stdout: "ok" } });
});

test("a failed runtime download settles pending work and retries on the next run", async () => {
  const { runner, workers, send } = fakeRunner();
  const outcome = runner.run("first", "");
  send({ type: "boot-failed", message: "offline" });
  expect(await outcome).toEqual({ kind: "failed", message: "offline" });
  expect(runner.status).toBe("unavailable");
  const second = runner.run("retry", "");
  expect(workers).toHaveLength(2);
  send({ type: "failed", id: 2, message: "no input" });
  expect(await second).toMatchObject({ kind: "failed" });
});

test("closing an interactive console cancels a pending command and its timer", async () => {
  vi.useFakeTimers();
  const { runner, workers, send } = fakeRunner();
  const pending = runner.run("program", "", "", { stdin: "list\n" });
  expect(workers[0].postMessage).toHaveBeenCalledWith(expect.objectContaining({ stdin: "list\n" }));
  send({ type: "started", id: 1 });
  runner.dispose();
  expect(await pending).toMatchObject({ kind: "failed" });
  vi.advanceTimersByTime(10000);
  expect(workers[0].terminate).toHaveBeenCalledOnce();
  expect(workers).toHaveLength(1);
});
