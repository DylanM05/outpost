---
id: js-route-plotter
kind: code
language: javascript
title: Replay the survey route plotter
system: Chart audit
symbol: controller
scene: tests
skills: js-iterators, js-regex, js-history
assessment: true
---

## Briefing

The survey team recorded its route as a text log of moves, with corrections typed as `UNDO` and `REDO`. Logs from long expeditions arrive line by line over the radio, so the plotter can't wait for the whole file. Some lines are notes, and some were garbled in transit.

## Objective

Write two functions.

`readCommands(lines)` is a generator. `lines` is any iterable of strings. Number lines from 1 and trim each one. Skip blank lines and lines starting with `#`. For every other line, yield:

- `{ line, type: "move", dir, steps }` when the line is exactly `MOVE`, one space, one of `N`, `E`, `S` or `W`, one space and a whole number of steps. `steps` is a number.
- `{ line, type: "undo" }` or `{ line, type: "redo" }` for the lines `UNDO` and `REDO`.
- `{ line, type: "bad" }` for anything else.

Read a line only when the next command is requested.

`plot(lines)` replays the commands from (0, 0) and returns `{ x, y, bad }`. `N` adds to `y` and `E` adds to `x`. `UNDO` reverses the latest move that is still applied, and `REDO` reapplies the latest undone move. A new move clears the moves waiting to be redone. Ignore `UNDO` or `REDO` when there's nothing to reverse or reapply. `bad` lists the line numbers of bad lines in order.

## Concept

A generator pauses at each `yield`, so the parser reads one line, hands over one command, and waits. The plotter keeps two stacks: moves that are applied and moves that were undone. A command moves between the stacks instead of being rebuilt.

## Hints

1. Anchor the pattern with `^` and `$` so extra text makes a line bad.
2. Named groups such as `(?<dir>[NESW])` keep the match readable.
3. Undo pops from the applied stack and pushes onto the undone stack.

## Starter

```javascript
function* readCommands(lines) {
  // Number, trim and classify each line, one at a time.
}

function plot(lines) {
  // Replay the commands with an applied stack and an undone stack.
  return { x: 0, y: 0, bad: [] };
}
```

## Checks

```javascript
await expect("Parse moves, corrections and bad lines", () =>
  [...get("readCommands")(["MOVE N 3", "", "# camp", "UNDO", "JUMP 4"])],
  [{ line: 1, type: "move", dir: "N", steps: 3 }, { line: 4, type: "undo" }, { line: 5, type: "bad" }]);
await expect("Read lines only as needed", () => {
  let pulls = 0;
  function* radio() { pulls++; yield "MOVE E 1"; pulls++; yield "MOVE E 2"; }
  const commands = get("readCommands")(radio());
  commands.next();
  return pulls;
}, 1);
await expect("Undo and redo moves", () => get("plot")(["MOVE N 3", "MOVE E 2", "UNDO", "UNDO", "REDO"]), { x: 0, y: 3, bad: [] });
await expect("Clear redo after a new move", () => get("plot")(["MOVE N 1", "UNDO", "MOVE E 4", "REDO"]), { x: 4, y: 0, bad: [] });
await expect("Report bad lines and ignore extra corrections", () => get("plot")(["UNDO", "MOVE S 2", "MOVE N 2 again", "REDO"]), { x: 0, y: -2, bad: [3] });
```

## Hidden checks

```javascript
await expect("Handle long moves, zero steps and padding", () => get("plot")(["MOVE W 12", "MOVE N 0", "  MOVE S 5  "]), { x: -12, y: -5, bad: [] });
await expect("Reject near misses", () => get("plot")(["MOVE N -3", "MOVE N 3 now", "MOVE  N 3", "move n 3", "UNDO!", "MOVE Q 1"]), { x: 0, y: 0, bad: [1, 2, 3, 4, 5, 6] });
await expect("Redo several moves in order", () => get("plot")(["MOVE N 1", "MOVE E 2", "UNDO", "UNDO", "REDO", "REDO", "REDO"]), { x: 2, y: 1, bad: [] });
await expect("Accept any iterable of lines", () => get("plot")(new Set(["MOVE E 3", "# done"])), { x: 3, y: 0, bad: [] });
```

## Solution

```javascript
function* readCommands(lines) {
  let line = 0;
  for (const raw of lines) {
    line++;
    const text = raw.trim();
    if (text === "" || text.startsWith("#")) continue;
    const move = /^MOVE (?<dir>[NESW]) (?<steps>\d+)$/.exec(text);
    if (move) {
      yield { line, type: "move", dir: move.groups.dir, steps: Number(move.groups.steps) };
    } else if (text === "UNDO" || text === "REDO") {
      yield { line, type: text.toLowerCase() };
    } else {
      yield { line, type: "bad" };
    }
  }
}

const HEADINGS = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };

function plot(lines) {
  let x = 0;
  let y = 0;
  const applied = [];
  const undone = [];
  const bad = [];
  const shift = (move, sign) => {
    const [dx, dy] = HEADINGS[move.dir];
    x += dx * move.steps * sign;
    y += dy * move.steps * sign;
  };
  for (const command of readCommands(lines)) {
    if (command.type === "bad") {
      bad.push(command.line);
    } else if (command.type === "move") {
      shift(command, 1);
      applied.push(command);
      undone.length = 0;
    } else {
      const [from, to, sign] = command.type === "undo" ? [applied, undone, -1] : [undone, applied, 1];
      const move = from.pop();
      if (move) {
        shift(move, sign);
        to.push(move);
      }
    }
  }
  return { x, y, bad };
}
```

## Restored

The plotter draws the route as the log arrives. Two garbled lines are flagged for the radio operator.
