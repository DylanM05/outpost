---
id: js-parse-position
kind: code
language: javascript
title: Parse position fixes from the radio log
system: Parse room
symbol: equipment
scene: tests
skills: js-regex
---

## Briefing

Field teams radio their position as a line such as `FIX 14:05 KITE 47.21N 8.53E`. The parser plotted a garbled fix, `47x21N`, in the middle of the lake.

## Objective

Write `parseFix(line)`. If the whole line matches `FIX`, a two-digit `HH:MM` time, an upper-case station name, a latitude and a longitude, return `{ time, station, lat, lon }`. Otherwise return `null`.

- Latitude is digits, a dot, digits, then `N` or `S`. Longitude is the same, followed by `E` or `W`.
- `lat` and `lon` are numbers. South and west are negative.
- Single spaces separate the parts.

## Concept

In a regular expression, `.` matches any character. Write `\.` to match a literal dot. Anchor the pattern with `^` and `$` so the whole line has to fit, and use named groups to read the parts back.

## Hints

1. Run the starter and check which garbled line gets through.
2. Which character in the pattern should match only a dot?

## Starter: guided

```javascript
const FIX = /^FIX (?<time>\d{2}:\d{2}) (?<station>[A-Z]+) (?<lat>\d+.\d+)(?<ns>[NS]) (?<lon>\d+.\d+)(?<ew>[EW])$/;

function parseFix(line) {
  const match = FIX.exec(line);
  if (!match) return null;
  const { time, station, lat, ns, lon, ew } = match.groups;
  return {
    time,
    station,
    lat: Number(lat) * (ns === "S" ? -1 : 1),
    lon: Number(lon) * (ew === "W" ? -1 : 1),
  };
}
```

## Starter: standard

```javascript
function parseFix(line) {
  // Match the whole line, then convert the coordinates.
  return null;
}
```

## Starter: challenge

```javascript

```

## Checks

```javascript
await expect("Read a northern, eastern fix", () => get("parseFix")("FIX 14:05 KITE 47.21N 8.53E"), { time: "14:05", station: "KITE", lat: 47.21, lon: 8.53 });
await expect("Make south and west negative", () => get("parseFix")("FIX 02:10 GULL 12.50S 3.25W"), { time: "02:10", station: "GULL", lat: -12.5, lon: -3.25 });
await expect("Return null for other messages", () => get("parseFix")("NOTE fog on the ridge"), null);
await expect("Reject a garbled coordinate", () => get("parseFix")("FIX 14:05 KITE 47x21N 8.53E"), null);
```

## Hidden checks

```javascript
await expect("Reject leading text", () => get("parseFix")("over FIX 14:05 KITE 47.21N 8.53E"), null);

await expect("Reject trailing text", () => get("parseFix")("FIX 14:05 KITE 47.21N 8.53E over"), null);
await expect("Require a two-digit hour", () => get("parseFix")("FIX 4:05 KITE 47.21N 8.53E"), null);
await expect("Require decimal coordinates", () => get("parseFix")("FIX 14:05 KITE 47N 8.53E"), null);
await expect("Give the same answer twice in a row", () => [1, 2].map(() => get("parseFix")("FIX 00:00 HERON 0.5N 0.25W").lon), [-0.25, -0.25]);
```

## Solution

```javascript
const FIX = /^FIX (?<time>\d{2}:\d{2}) (?<station>[A-Z]+) (?<lat>\d+\.\d+)(?<ns>[NS]) (?<lon>\d+\.\d+)(?<ew>[EW])$/;

function parseFix(line) {
  const match = FIX.exec(line);
  if (!match) return null;
  const { time, station, lat, ns, lon, ew } = match.groups;
  return {
    time,
    station,
    lat: Number(lat) * (ns === "S" ? -1 : 1),
    lon: Number(lon) * (ew === "W" ? -1 : 1),
  };
}
```

## Restored

The garbled fix goes to the operator for a repeat, and the map is back on dry land.
