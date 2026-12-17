---
id: deep-clone-merge
language: javascript
title: Deep-merge nested plain objects safely without prototype pollution
system: Stream rail
symbol: controller
scene: tests
skills: js-closures-classes
---

## Briefing

Shallow spread replaces whole nested objects. A recursive merge needs to handle untrusted keys carefully. Assigning to `__proto__` can change the prototype of a fresh result, and merging into inherited objects in place can affect unrelated objects too.

## Concept

Spread copies only the outer object. Copy nested data as you descend so editing the result leaves both inputs intact. Check keys before reading or writing the destination, including on recursive calls.

## Objective

Write `deepMerge(target, source)`:
- Helper `isPlainObject(v)`: `v !== null && typeof v === "object" && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype`.
- Returns a **brand-new** object without mutating `target` or `source`!
- First deep-clone plain objects and arrays from `target`. Skip the forbidden keys below in both inputs, including nested objects.
- For each own key `k` of `source`:
  - **Security guard:** skip `"__proto__"`, `"constructor"`, and `"prototype"` completely!
  - If BOTH `result[k]` and `source[k]` are plain objects: recursively set `result[k] = deepMerge(result[k], source[k])`.
  - If the source value is an array, replace the old array. Recursively copy its contents so editing a nested object in the result leaves the input unchanged.
  - Else if `isPlainObject(source[k])`: deep-clone `source[k]` (`deepMerge({}, source[k])`).
  - Else: assign primitive `source[k]`.

## Hints

1. Use `Object.keys(obj)` so you only iterate own enumerable keys, and explicitly skip `const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);`.

## Starter: guided

```javascript
const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

function isPlainObject(val) {
  return (
    val !== null &&
    typeof val === "object" &&
    !Array.isArray(val) &&
    Object.getPrototypeOf(val) === Object.prototype
  );
}

function cloneValue(val) {
  // Check which array changes when the merged tags are edited.
  if (Array.isArray(val)) return val;
  if (isPlainObject(val)) return deepMerge({}, val);
  return val;
}

function deepMerge(target, source) {
  const result = {};
  if (isPlainObject(target)) {
    for (const key of Object.keys(target)) {
      if (FORBIDDEN.has(key)) continue;
      result[key] = cloneValue(target[key]);
    }
  }
  if (isPlainObject(source)) {
    for (const key of Object.keys(source)) {
      if (FORBIDDEN.has(key)) continue;
      const incoming = source[key];
      if (isPlainObject(result[key]) && isPlainObject(incoming)) {
        result[key] = deepMerge(result[key], incoming);
      } else {
        result[key] = cloneValue(incoming);
      }
    }
  }
  return result;
}
```

## Starter: standard

```javascript
function deepMerge(target, source) {
}
```

## Starter: challenge

```javascript
```

## Checks

```javascript
expect("deep-merges nested objects without mutating inputs", () => {
  const base = { net: { host: "a", port: 80 }, tags: ["v1"] };
  const patch = { net: { port: 443, tls: true }, tags: ["v2"] };
  const merged = get("deepMerge")(base, patch);
  merged.net.host = "mutated";
  merged.tags.push("extra");
  return { baseHost: base.net.host, basePort: base.net.port, patchTags: patch.tags, merged };
}, {
  baseHost: "a",
  basePort: 80,
  patchTags: ["v2"],
  merged: { net: { host: "mutated", port: 443, tls: true }, tags: ["v2", "extra"] },
});

expect("blocks prototype pollution keys cleanly", () => {
  const malicious = JSON.parse('{"__proto__":{"polluted":true},"safe":1}');
  const out = get("deepMerge")({}, malicious);
  return { safe: out.safe, polluted: out.polluted !== undefined || ({}).polluted !== undefined || Object.hasOwn(out, "__proto__") };
}, { safe: 1, polluted: false });
```

## Hidden checks

```javascript
expect("copies objects nested inside arrays from both inputs", () => {
  const base = { a: [{ n: 1 }] };
  const patch = { b: [{ n: 2 }] };
  const merged = get("deepMerge")(base, patch);
  merged.a[0].n++;
  merged.b[0].n++;
  return [base.a[0].n, patch.b[0].n];
}, [1, 2]);
expect("replaces primitive with nested object cleanly", () => get("deepMerge")({ a: 1 }, { a: { x: 2 } }), { a: { x: 2 } });
expect("skips constructor and prototype keys", () => Object.keys(get("deepMerge")({}, { constructor: "bad", prototype: "bad", ok: 1 })), ["ok"]);
```

## Solution

```javascript
const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

function isPlainObject(val) {
  return (
    val !== null &&
    typeof val === "object" &&
    !Array.isArray(val) &&
    Object.getPrototypeOf(val) === Object.prototype
  );
}

function cloneValue(val) {
  if (Array.isArray(val)) return val.map(cloneValue);
  if (isPlainObject(val)) return deepMerge({}, val);
  return val;
}

function deepMerge(target, source) {
  const result = {};
  if (isPlainObject(target)) {
    for (const key of Object.keys(target)) {
      if (FORBIDDEN.has(key)) continue;
      result[key] = cloneValue(target[key]);
    }
  }
  if (isPlainObject(source)) {
    for (const key of Object.keys(source)) {
      if (FORBIDDEN.has(key)) continue;
      const incoming = source[key];
      if (isPlainObject(result[key]) && isPlainObject(incoming)) {
        result[key] = deepMerge(result[key], incoming);
      } else {
        result[key] = cloneValue(incoming);
      }
    }
  }
  return result;
}
```

## Restored

The stream rail now merges nested JavaScript configs immutably with built-in prototype-pollution defense.
