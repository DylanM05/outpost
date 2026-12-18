---
id: ts-trace-uplink
language: typescript
kind: predict
title: Trace the uplink queue
system: Uplink queue
symbol: equipment
scene: console
skills: ts-async, reading-code
---

## Briefing

Two operators disagree about which update ran first. The status lamp changed before either queued callback finished.

## Objective

Predict all four lines in order. Each callback here runs once.

## Concept

Calling an async function starts its body immediately. Even an already resolved promise makes await pause the rest of that function. The continuation joins the microtask queue. A callback registered with then joins that same queue when its promise is ready.

## Hints

1. Write down both synchronous lines first.
2. The await continuation queues before the separate then callback.

## Program

```typescript
async function poll(): Promise<void> {
  console.log("poll");
  const count = await Promise.resolve(2);
  console.log(count + 1);
}
poll();
Promise.resolve("done").then(label => console.log(label));
console.log("ready");
```

## Output

```text
poll
ready
3
done
```

## Restored

The event log now distinguishes starting a read from receiving its answer.
