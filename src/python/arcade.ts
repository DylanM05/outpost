import type { PyodideInterface } from "pyodide";
import { preparePackages } from "./packages";

export const WIDTH = 320;
export const HEIGHT = 200;

export interface ArcadeFrame {
  pixels: Uint8ClampedArray<ArrayBuffer>;
  score: number;
  over: boolean;
}

export async function startArcade(py: PyodideInterface, source: string) {
  await preparePackages(py, "python-arcade");
  py.globals.set("_source", source);
  const step = py.runPython(String.raw`
def _start(source):
    import pygame
    env = {"__name__": "arcade"}
    exec(compile(source, "main.py", "exec"), env)
    game = env["Game"]()
    surface = pygame.Surface((320, 200))
    def step(dt, axis):
        if dt > 0 and not game.over:
            game.update(dt, axis)
        game.draw(surface)
        return (pygame.image.tobytes(surface, "RGBA"), int(game.score), bool(game.over))
    return step
_start(_source)
`);
  return (dt: number, axis: number): ArcadeFrame => {
    const result = step(Math.max(0, Math.min(dt, 0.05)), Math.sign(axis));
    try {
      const [bytes, score, over] = result.toJs();
      return { pixels: new Uint8ClampedArray(bytes), score, over };
    } finally {
      result.destroy();
    }
  };
}
