---
id: go-module-path
kind: code
language: go
title: Resolve a module import path
system: Signal library
symbol: instrument
scene: tests
skills: go-packages
---

## Briefing

Several station services have a directory named clock. The build sheet must tell a new operator exactly which one to import.

## Objective

Write `func importPath(module, dir string) string`. The module is a nonempty path without a trailing slash. The directory is either `"."` for the module root or a clean relative path with no leading or trailing slash. Return the full Go import path. For example, `importPath("ridge.dev/relay/v2", "internal/meter")` gives `"ridge.dev/relay/v2/internal/meter"`.

## Concept

On a machine with Go installed, `go mod init ridge.dev/relay` creates a go.mod file whose module line gives the base import path. Packages below that directory append their relative path. The package at the root uses the base path unchanged. `go mod tidy` reconciles requirements with imports, and `go test ./...` runs tests below the current directory.

Outpost runs this path calculation in memory. It does not fetch dependencies or run those shell commands.

## Hints

1. The dot identifies the current directory.
2. A nested directory needs one slash between the module and the relative path.

## Starter: guided

```diff
-    if dir == "." {
+    // Which value in the build sheet means the root directory?
+    if dir == "" {
```

## Starter: standard

```go
package main

func importPath(module, dir string) string {
    return ""
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Keep the version in the path", importPath("ridge.dev/relay/v2", "internal/meter"), "ridge.dev/relay/v2/internal/meter")
expect("Use the root package directly", importPath("ridge.dev/relay", "."), "ridge.dev/relay")
```

## Hidden checks

```go
expect("Short module", importPath("ridge","clock"), "ridge/clock")
expect("Dotted directory name", importPath("ridge.dev/tools","a.b"), "ridge.dev/tools/a.b")
```

## Solution

```go
package main

func importPath(module, dir string) string {
    if dir == "." {
        return module
    }
    return module + "/" + dir
}
```

## Restored

The handover sheet lists an unambiguous import path for every service.
