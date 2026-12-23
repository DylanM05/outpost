---
id: state-locking
title: Protect remote IaC state with TTL locks and fencing tokens
system: Drift vault
symbol: equipment
scene: tests
skills: infra-as-code
---

## Briefing

Concurrent deployments can overwrite each other’s changes. This simulated backend uses an expiring lease and increasing tokens to reject stale writes. Lock behavior varies across backends. Do not assume that a Terraform state lock expires automatically.

## Concept

A worker can pause until its lock expires. If another worker acquires the lock, the first worker may still try to write. A fresh token on each acquisition lets the backend reject that stale write, even when both workers use the same owner name.

## Objective

Implement `StateBackend()` with four methods.
- `acquire_lock(owner, now, ttl)`:
  - Requires `ttl > 0` (else `ValueError`).
  - If no active lock exists OR the existing lock has expired (`now >= lock_expires`), grants a new lock to `owner` with `expires = now + ttl` and a new strictly increasing integer `token` (`1, 2, 3, ...`), returning `token`.
  - If another (or even the same) lock is still active (`now < lock_expires`), returns `None`!
- `write_state(token, new_state, now)`:
  - Succeeds ONLY if a lock is currently held, `token == active_token`, AND `now < lock_expires`!
  - Otherwise raises `PermissionError("lock invalid or expired")`.
  - On success, saves a shallow copy of `new_state` and increments `self.version`.
- `release_lock(token)`:
  - Releases the lock iff `token == active_token` (returning `True`), else returns `False`.
- `read_state()` -> returns `(self.version, dict(self.state))`.

## Hints

1. Check `now < self._lock["expires"]` in `write_state` so a paused process whose lock already expired cannot write even if nobody else has acquired a new lock yet!

## Starter: guided

```diff
-        if self._lock is not None and now < self._lock["expires"]:
+        # At the expiry instant, can a new writer acquire the lock?
+        if self._lock is not None and now <= self._lock["expires"]:
```

## Starter: standard

```python
class StateBackend:
    def __init__(self):
        pass

    def acquire_lock(self, owner, now, ttl):
        pass

    def write_state(self, token, new_state, now):
        pass

    def release_lock(self, token):
        pass

    def read_state(self):
        pass
```

## Starter: challenge

```python
```

## Checks

```python
expect("a new backend starts at version zero", lambda: get("StateBackend")().read_state(), (0, {}))

def _lock_flow():
    b = get("StateBackend")()
    t1 = b.acquire_lock("alice", now=100, ttl=30)
    blocked = b.acquire_lock("bob", now=110, ttl=30)
    b.write_state(t1, {"vpc": "v1"}, now=115)
    # Lock expires at 130 -> bob takes over with token 2!
    t2 = b.acquire_lock("bob", now=130, ttl=30)
    if t2 is None:
        return "bob was blocked at time 130 when alice's lock expired"
    # Alice's stale token must be rejected!
    stale_blocked = False
    try:
        b.write_state(t1, {"vpc": "corrupt"}, now=135)
    except PermissionError:
        stale_blocked = True
    b.write_state(t2, {"vpc": "v2"}, now=135)
    rel = b.release_lock(t2)
    return (t1, blocked, t2, stale_blocked, rel, b.read_state())
expect("enforces mutual exclusion, TTL expiration, and monotonic write fencing", _lock_flow, (
    1,
    None,
    2,
    True,
    True,
    (2, {"vpc": "v2"}),
))
```

## Hidden checks

```python
def _expired_self_write():
    b = get("StateBackend")()
    t1 = b.acquire_lock("alice", now=10, ttl=5)
    try:
        b.write_state(t1, {"a": 1}, now=15)  # exact expiry!
        return False
    except PermissionError:
        return b.release_lock(999) is False
expect("rejects writes after lock TTL even before another client acquires", _expired_self_write, True)
def _bad_ttl():
    try:
        get("StateBackend")().acquire_lock("a", now=0, ttl=0)
    except ValueError:
        return True
    return False
check("a lock needs a positive ttl", _bad_ttl)
```

## Solution

```python
class StateBackend:
    def __init__(self):
        self.state = {}
        self.version = 0
        self._next_token = 0
        self._lock = None

    def acquire_lock(self, owner, now, ttl):
        if ttl <= 0:
            raise ValueError("ttl must be positive")
        if self._lock is not None and now < self._lock["expires"]:
            return None
        self._next_token += 1
        self._lock = {"owner": owner, "token": self._next_token, "expires": now + ttl}
        return self._next_token

    def write_state(self, token, new_state, now):
        if self._lock is None or self._lock["token"] != token or now >= self._lock["expires"]:
            raise PermissionError("lock invalid or expired")
        self.state = dict(new_state)
        self.version += 1

    def release_lock(self, token):
        if self._lock is not None and self._lock["token"] == token:
            self._lock = None
            return True
        return False

    def read_state(self):
        return (self.version, dict(self.state))
```

## Restored

The drift vault now guards shared infrastructure state with TTL leases and strict write-token fencing.
