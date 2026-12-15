---
id: ts-dispatch-console
language: typescript
kind: code
title: Build a dispatch console that ignores stale replies
system: Switch house
symbol: controller
scene: tests
skills: ts-shapes, ts-async, ts-transitions
assessment: true
---

## Briefing

The ridge has one display and two relays. When the first relay comes back late, its stale reading replaces the second relay’s live report. Build the controller that decides what the crew sees.

## Objective

Implement a generic `createConsole<T>()` factory. Each console starts idle and owns its state. Use these public types and methods.

- `Payload<P>` extracts the value type from `{ payload: V }`, falling back to `never` for other shapes.
- `Display<T>` is a read-only union. The four possibilities are `{ status: "idle" }`, `{ status: "waiting"; ticket: number }`, `{ status: "ready"; value: T }` and `{ status: "failed"; reason: string }`.
- `current(): Display<T>` returns the current state. Never mutate a previously returned state.
- `poll(read: () => Promise<{ payload: T }>): Promise<void>` immediately sets waiting with a new ticket starting at 1, then calls read once. Every poll increments the ticket, even after cancellation. On success show ready with the payload. For a thrown or rejected Error show failed with its message. Use `"offline"` for other errors. Handle failures inside poll.
- `cancel(): void` switches a waiting console to idle. Otherwise leave the display unchanged.

Only the latest still-waiting poll can update the display. A cancelled or superseded request must never change it again, even on failure. Two consoles must operate independently.

## Concept

Keep the ticket counter and current display inside the factory. An async operation can pause while another method replaces the display. Check ownership at the moment a result would be published.

## Hints

1. Use a local constant for the ticket issued by this poll.
2. A helper can compare the live display with the ticket captured by the callback.
3. Construct the success or failure state first, then guard the single assignment that publishes it.

## Starter

```typescript
// Define Payload<P> and Display<T> here.
function createConsole<T>() {
  // Keep current, poll and cancel in this closure.
  throw new Error("Connect the dispatch board");
}
```

## Checks

```javascript
expectType("Expose a typed console and payload", "const _c = createConsole<number>(); const _d: Display<number> = _c.current(); const _v: Payload<{payload:number}> = 3; const _p: Promise<void> = _c.poll(async()=>({payload:_v})); _c.cancel();");
expectTypeError("Protect the returned display", "const _d = createConsole<string>().current(); _d.status = 'idle';",2540);
expectTypeError("Reject a reader for the wrong payload", "createConsole<number>().poll(async()=>({payload:'x'}));");
expect("Show idle, waiting and ready without changing old records", async()=>{
  const c=get("createConsole")(), idle=c.current();
  let calls=0;
  const job=c.poll(async()=>{calls++;return {payload:0};});
  const waiting=c.current();
  await job;
  return [idle,waiting,c.current(),calls];
},[{status:"idle"},{status:"waiting",ticket:1},{status:"ready",value:0},1]);
expect("Show the error message",async()=>{
  const c=get("createConsole")();
  await c.poll(async()=>{throw new Error("link lost");});
  return c.current();
},{status:"failed",reason:"link lost"});
expect("Keep the newer reading when an old reply arrives last",async()=>{
  let release;
  const c=get("createConsole")();
  const first=c.poll(()=>new Promise(resolve=>{release=resolve;}));
  await c.poll(async()=>({payload:"fresh"}));
  release({payload:"stale"});
  await first;
  return c.current();
},{status:"ready",value:"fresh"});
expect("An old success cannot end a newer wait", async()=>{
  const c=get("createConsole")();
  let release;
  const old=c.poll(async()=>({payload:1}));
  const fresh=c.poll(()=>new Promise(resolve=>{release=resolve;}));
  await old;
  const waiting=c.current();
  release({payload:2});
  await fresh;
  return [waiting,c.current()];
},[{status:"waiting",ticket:2},{status:"ready",value:2}]);
```

## Hidden checks

```javascript
expectType("Discard envelopes without a payload", "declare const _bad: Payload<{at:number}>; const _n: never = _bad;");
expectTypeError("Reject the wrong extracted type", "const _n: Payload<{payload:string}> = 9;",2322);
expectTypeError("Require a value for ready displays", "const _d: Display<number> = {status:'ready'};",2322);
expectTypeError("Protect the value as well as the tag", "declare const _d: Display<number>; if(_d.status==='ready') _d.value=3;",2540);
expect("Cancel, restart and ignore a late failure", async()=>{
  let reject;
  const c=get("createConsole")();
  const old=c.poll(()=>new Promise((_,fail)=>{reject=fail;}));
  c.cancel();
  const idle=c.current();
  const fresh=c.poll(async()=>({payload:false}));
  const waiting=c.current();
  await fresh;
  reject(new Error("old failure"));
  await old;
  c.cancel();
  return [idle,waiting,c.current()];
},[{status:"idle"},{status:"waiting",ticket:2},{status:"ready",value:false}]);
expect("Keep consoles independent and handle a synchronous throw",async()=>{
  const make=get("createConsole"),a=make(),b=make();
  const job=a.poll(async()=>({payload:2}));
  a.cancel();
  await b.poll(()=>{throw 0;});
  await job;
  return [a.current(),b.current()];
},[{status:"idle"},{status:"failed",reason:"offline"}]);
expect("A cancelled request cannot publish a late result",async()=>{
  const c=get("createConsole")();
  const job=c.poll(async()=>({payload:"cancelled"}));
  c.cancel();
  await job;
  return c.current();
},{status:"idle"});
expect("Non-Error rejections get the fallback reason",async()=>{
  const c=get("createConsole")();
  await c.poll(async()=>{throw "lost";});
  return c.current();
},{status:"failed",reason:"offline"});
```

## Solution

```typescript
type Payload<P> = P extends { payload: infer V } ? V : never;
type Display<T> = Readonly<
  | { status: "idle" }
  | { status: "waiting"; ticket: number }
  | { status: "ready"; value: T }
  | { status: "failed"; reason: string }
>;

function createConsole<T>() {
  let display: Display<T> = { status: "idle" };
  let issued = 0;
  function current(): Display<T> { return display; }
  function cancel(): void {
    if (display.status === "waiting") display = { status: "idle" };
  }
  async function poll(read: () => Promise<{ payload: T }>): Promise<void> {
    const ticket = ++issued;
    display = { status: "waiting", ticket };
    let next: Display<T>;
    try {
      const packet = await read();
      next = { status: "ready", value: packet.payload };
    } catch (error) {
      next = { status: "failed", reason: error instanceof Error ? error.message : "offline" };
    }
    if (display.status === "waiting" && display.ticket === ticket) display = next;
  }
  return { current, poll, cancel };
}
```

## Restored

Both relays reconnect. The oldest report arrives last, and the display keeps the fresh reading. Dispatch releases the morning crews.
