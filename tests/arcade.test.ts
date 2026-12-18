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
