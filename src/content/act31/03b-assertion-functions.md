---
id: ts-assertion-functions
kind: code
language: typescript
title: Narrow types by throwing with TypeScript assertion functions (asserts val is T)
system: Guard gate
symbol: instrument
scene: tests
skills: ts-narrowing-unions
---

## Briefing

The station directory sometimes omits the host and sometimes stores a missing port as `null`. Catch both cases before the client tries to connect to a URL like `https://ridge.local:null`.

## Objective

Define `interface EndpointConfig { host?: string | null; port?: number | null; }` and implement two functions.

1. `assertDefined<T>(val: T | null | undefined, label: string): asserts val is T` throws an `Error` for `null` or `undefined`. Include the supplied label in the message, as in `Missing required value: host`. Accept every other value, including `0`.
2. `buildEndpointUrl(cfg: EndpointConfig): string` calls `assertDefined` on the host and then the port, using their field names as labels. Return a URL in the form `https://ridge.local:8443`.

## Concept

After an assertion function returns, TypeScript trusts its signature. If the implementation forgets to check for `null`, the compiler still treats the value as defined. Run the code with a missing field and with an explicit `null` to check that the signature tells the truth.

## Hints

1. Read a field that is absent from an object. Which value do you get? How does it differ from a field set to `null`?
2. A test like `if (!val)` also rejects `0` and the empty string. Compare against each missing value explicitly.
3. Once both assertions pass, use a template literal to put the host and port on either side of the colon.

## Starter: guided

```typescript
interface EndpointConfig {
  host?: string | null;
  port?: number | null;
}

function assertDefined<T>(val: T | null | undefined, label: string): asserts val is T {
  // A missing property and an explicit null both mean the value is absent.
  if (val === undefined) {
    throw new Error(`Missing required value: ${label}`);
  }
}

function buildEndpointUrl(cfg: EndpointConfig): string {
  assertDefined(cfg.host, "host");
  assertDefined(cfg.port, "port");
  return `https://${cfg.host}:${cfg.port}`;
}
```

## Starter: standard

```typescript
// Define EndpointConfig, assertDefined<T>(...): asserts val is T, and buildEndpointUrl(cfg)
```

## Starter: challenge

```typescript
```

## Checks

```javascript
expectType(
  "assertDefined narrows nullable values for subsequent lines",
  "function _check(x: string | null): number { assertDefined(x, 'x'); return x.length; }",
);

expect("builds URL when host and port are present", () =>
  get("buildEndpointUrl")({ host: "ridge.local", port: 8443 }),
  "https://ridge.local:8443",
);

expectThrows(
  "throws descriptive Error when host is missing",
  () => get("buildEndpointUrl")({ port: 443 }),
  /Missing required value: host/,
);

expectThrows(
  "throws descriptive Error when port is null",
  () => get("buildEndpointUrl")({ host: "ridge.local", port: null }),
  /Missing required value: port/,
);
```

## Hidden checks

```javascript
expectThrows("assertDefined rejects null directly", () => get("assertDefined")(null, "station"), /Missing required value: station/);
expectThrows("assertDefined rejects undefined directly", () => get("assertDefined")(undefined, "station"), /Missing required value: station/);

expect("allows falsy-but-defined values like 0 or empty string in assertDefined", () => {
  const assertDefined = get("assertDefined");
  assertDefined(0, "zero");
  assertDefined("", "empty");
  assertDefined(false, "flag");
  return true;
}, true);
```

## Solution

```typescript
interface EndpointConfig {
  host?: string | null;
  port?: number | null;
}

function assertDefined<T>(val: T | null | undefined, label: string): asserts val is T {
  if (val === null || val === undefined) {
    throw new Error(`Missing required value: ${label}`);
  }
}

function buildEndpointUrl(cfg: EndpointConfig): string {
  assertDefined(cfg.host, "host");
  assertDefined(cfg.port, "port");
  return `https://${cfg.host}:${cfg.port}`;
}
```

## Restored

Guard gate assertion functions online — missing configuration values fail loudly at runtime while narrowing cleanly at compile time.
