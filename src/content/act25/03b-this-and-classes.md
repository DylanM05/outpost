---
id: this-and-classes
language: javascript
title: Build classes with private fields, getters, and bound callbacks
system: Closure deck
symbol: instrument
scene: tests
skills: js-closures-classes
---

## Briefing

One of JavaScript's sharpest edges is dynamic `this` binding: if you pass `station.record` directly as a callback (`events.forEach(station.record)`), `this` becomes `undefined` in strict mode! JavaScript classes combine **private `#fields`**, **getters**, and **arrow methods** (or `.bind(this)`) to keep methods safe when detached.

## Concept

`new Tank(5)` creates an object and runs the class's `constructor`. Inside the class, `this` is that object. A field that starts with `#` is private to the class, and a `get` method is read like a property, without parentheses:

```javascript
class Tank {
  #liters = 0;
  constructor(liters) { this.#liters = liters; }
  get level() { return this.#liters; }
}
new Tank(5).level; // 5
```

A detached method loses the receiver supplied by a call like `bank.charge(5)`. An arrow field captures the instance during construction. Binding the method in the constructor also preserves the receiver.

## Objective

Implement `class BatteryBank`:
- Constructor `constructor(capacity)` (throw `new RangeError("capacity must be positive")` if `capacity <= 0`).
- Private fields `#capacity` and `#charge` (starting at `0`).
- Getter `get level()` -> returns `#charge`.
- Getter `get percent()` -> returns `Math.round((#charge / #capacity) * 100)`.
- `charge = (amount) => { ... }` (arrow class field OR bound in constructor so passing `bank.charge` as a detached callback STILL works!):
  - If `amount < 0`, throw `new RangeError("amount must be non-negative")`.
  - Adds `amount` clamped to `#capacity` and returns `#charge`.
- `drain = (amount) => { ... }` (safe when detached!):
  - If `amount < 0`, throw `new RangeError("amount must be non-negative")`.
  - Subtracts `amount` clamped at `0` and returns `#charge`.

## Hints

1. What is `this` when `bank.charge` is stored in a variable and called without `bank.` in front?
2. An arrow function keeps the `this` of the place where it was written. A class field is written in the instance.
3. Bound the new charge with `Math.min` when charging and `Math.max` when draining.

## Starter: guided

```javascript
class BatteryBank {
  #capacity;
  #charge = 0;

  constructor(capacity) {
    if (typeof capacity !== "number" || capacity <= 0) {
      throw new RangeError("capacity must be positive");
    }
    this.#capacity = capacity;
  }

  get level() {
    return this.#charge;
  }

  get percent() {
    return Math.round((this.#charge / this.#capacity) * 100);
  }

  charge = (amount) => {
    if (typeof amount !== "number" || amount < 0) {
      throw new RangeError("amount must be non-negative");
    }
    this.#charge = Math.min(this.#capacity, this.#charge + amount);
    return this.#charge;
  };

  // Compare how charge and drain get their receiver when called separately.
  drain(amount) {
    if (typeof amount !== "number" || amount < 0) {
      throw new RangeError("amount must be non-negative");
    }
    this.#charge = Math.max(0, this.#charge - amount);
    return this.#charge;
  }
}
```

## Starter: standard

```javascript
class BatteryBank {
  constructor(capacity) {
  }
}
```

## Starter: challenge

```javascript
```

## Checks

```javascript
expect("calling the methods on the bank updates the percentage", () => {
  const bank = new (get("BatteryBank"))(80);
  bank.charge(60);
  bank.drain(20);
  return [bank.level, bank.percent];
}, [40, 50]);

expect("detached callbacks keep their bank and clamp the charge", () => {
  const Bank = get("BatteryBank");
  const b = new Bank(100);
  const chargeFn = b.charge;
  const drainFn = b.drain;
  const levels = [30, 45, 50].map((n) => chargeFn(n)); // clamps at 100
  const peak = b.level;
  levels.push(drainFn(25));
  return { levels, peak, level: b.level, percent: b.percent };
}, { levels: [30, 75, 100, 75], peak: 100, level: 75, percent: 75 });
```

## Hidden checks

```javascript
expectThrows("rejects negative drain amount", () => new (get("BatteryBank"))(50).drain(-1), "RangeError");

expect("clamps drain at 0", () => {
  const b = new (get("BatteryBank"))(50);
  b.charge(10);
  return b.drain(99);
}, 0);
expectThrows("rejects non-positive capacity", () => new (get("BatteryBank"))(0), "RangeError");
expectThrows("rejects negative charge amount", () => new (get("BatteryBank"))(50).charge(-5), "RangeError");
```

## Solution

```javascript
class BatteryBank {
  #capacity;
  #charge = 0;

  constructor(capacity) {
    if (typeof capacity !== "number" || capacity <= 0) {
      throw new RangeError("capacity must be positive");
    }
    this.#capacity = capacity;
  }

  get level() {
    return this.#charge;
  }

  get percent() {
    return Math.round((this.#charge / this.#capacity) * 100);
  }

  charge = (amount) => {
    if (typeof amount !== "number" || amount < 0) {
      throw new RangeError("amount must be non-negative");
    }
    this.#charge = Math.min(this.#capacity, this.#charge + amount);
    return this.#charge;
  };

  drain = (amount) => {
    if (typeof amount !== "number" || amount < 0) {
      throw new RangeError("amount must be non-negative");
    }
    this.#charge = Math.max(0, this.#charge - amount);
    return this.#charge;
  };
}
```

## Restored

The closure deck now builds encapsulated classes whose methods stay safely bound even when passed as callbacks.
