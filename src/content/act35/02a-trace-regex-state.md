---
id: js-trace-regex-state
kind: predict
language: javascript
title: Trace the flickering callsign filter
system: Parse room
symbol: equipment
scene: console
skills: js-regex, reading-code
---

## Briefing

The callsign filter marks every second KITE message as foreign. It uses the same regular expression for every line, and the pattern hasn't changed in months.

## Objective

Track `lastIndex` across the three tests. Then check the type of the captured voltage before adding 1. Type each line exactly as it prints.

## Concept

A regular expression describes text. `\d` matches one digit, `[A-Z]` matches one capital letter, and `+` means one or more of the thing before it. `^` and `$` stand for the start and end of the text. `exec()` returns the match, or `null` if there is none.

A regular expression with the `g` or `y` flag remembers where its last match ended in `lastIndex`. `test()` and `exec()` start searching from there. A failed search resets `lastIndex` to 0. Reusing one global pattern across separate strings therefore gives different answers for identical input.

Named groups such as `(?<station>...)` put each captured part on `match.groups`.

## Hints

1. After matching `"KITE 4"`, where does the next search begin?
2. A failed search sets `lastIndex` back to 0.
3. Captured groups are strings.

## Program

```javascript
const kite = /KITE/g;
const log = ["KITE 4", "KITE 9", "KITE 2"];
console.log(log.map(line => kite.test(line)).join(" "));
console.log(kite.lastIndex);

const reading = /^(?<station>[A-Z]+) (?<volts>\d+)$/.exec("GULL 12");
console.log(reading.groups.station, reading.groups.volts + 1);
console.log("a1b22c333".match(/\d+/g).length);
```

## Output

```text
true false true
4
GULL 121
3
```

## Restored

The filter drops the `g` flag. Every KITE message now gets through.
