import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { missions } from "../src/content";
import { loadPyodide, type PyodideInterface } from "pyodide";
import { beforeAll, expect, test } from "vitest";
import { startArcade, WIDTH, HEIGHT } from "../src/python/arcade";
import { preparePackages } from "../src/python/packages";

let py: PyodideInterface;

beforeAll(async () => {
  py = await loadPyodide({ packageCacheDir: "public/pyodide" });
});

test("ordinary Python lessons do not load the arcade package", async () => {
  await preparePackages(py, "python-cli");
  expect(py.loadedPackages).not.toHaveProperty("pygame-ce");
});

test("a real Pygame surface yields independent RGBA frames and bounded steps", async () => {
  const next = await startArcade(py, `
class Game:
    score = 0
    over = False
    def update(self, dt, axis):
        self.score += round(dt * 1000) * axis
        self.over = self.score >= 50
    def draw(self, screen):
        screen.fill((self.score, 12, 90))

if __name__ == "__main__":
    raise RuntimeError("only the desktop launches a window")
`);
  const initial = next(0, 0);
  expect(initial.pixels).toHaveLength(WIDTH * HEIGHT * 4);
  expect(next(1, 2)).toMatchObject({ score: 50, over: true });
  expect([...next(0.02, -1).pixels.slice(0, 4)]).toEqual([50, 12, 90, 255]);
  expect([...initial.pixels.slice(0, 4)]).toEqual([0, 12, 90, 255]);
});

const rescue = missions.find(m => m.id === "skiff-ice-drift")!.solution;
const desktop = process.env.OUTPOST_PYGAME_PYTHON;

test("the rescue game collects a buoy, hits ice and freezes on the last frame", async () => {
  const step = await startArcade(py, rescue);
  const frames = [];
  for (let i = 0; i < 200; i++) {
    const { pixels, score, over } = step(0.025, i < 10 || (i >= 140 && i < 150) ? 1 : 0);
    if (i % 20 === 0 || i >= 198) {
      frames.push([score, over, createHash("sha256").update(pixels).digest("hex")]);
    }
  }
  expect(frames[7].slice(0, 2)).toEqual([5, false]);
  expect(frames.at(-1)!.slice(0, 2)).toEqual([5, true]);
  expect(frames.at(-1)).toEqual(frames.at(-2));

  if (!desktop) return;
  // Drive the actual desktop entry point with deterministic input and time.
  const result = spawnSync(desktop, ["-c", String.raw`
import pygame as pg, hashlib, json, sys
from types import SimpleNamespace
env = {"__name__": "arcade"}
exec(sys.stdin.read(), env)
frames = []
index = 0
pg.time.Clock = lambda: SimpleNamespace(tick=lambda fps: 25)
pg.event.get = lambda: [] if index < 200 else [pg.event.Event(pg.QUIT)]
pg.key.get_pressed = lambda: {pg.K_r: False, pg.K_LEFT: False,
    pg.K_RIGHT: index < 10 or 140 <= index < 150}
draw = env["Game"].draw
def record(game, surface):
    global index
    draw(game, surface)
    if index % 20 == 0 or index >= 198:
        digest = hashlib.sha256(pg.image.tobytes(surface, "RGBA")).hexdigest()
        frames.append([game.score, game.over, digest])
    index += 1
env["Game"].draw = record
env["run"](pg)
assert not pg.get_init()
print(json.dumps(frames))
`], {
    input: rescue, timeout: 15000, encoding: "utf8",
    env: { ...process.env, SDL_VIDEODRIVER: "dummy", SDL_AUDIODRIVER: "dummy", PYGAME_HIDE_SUPPORT_PROMPT: "1" },
  });
  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual(frames);
}, 20000);
