#!/bin/sh
# Runs inside nginx, both before rollout and in the live container.
set -eu
base=http://127.0.0.1
get() { wget -T 10 -qO- "$base$1"; }
file() {
  wget -T 15 -S -O /dev/null "$base$1" 2>/tmp/outpost-headers || return 1
  grep -qi "Content-Type: $2" /tmp/outpost-headers
}
nginx -t
page=$(get /)
echo "$page" | grep -q '<title>Outpost</title>'
entry=$(echo "$page" | sed -n 's/.*src="\(\/assets\/[^"]*\.js\)".*/\1/p')
test -n "$entry"
file "$entry" 'application/javascript'
file /pyodide/pyodide.mjs 'application/javascript'
file /pyodide/pyodide.asm.wasm 'application/wasm'
file /clang/bin/clang.wasm.gz 'application/'
state=$(get /vm/manifest.json | sed -n 's/.*"state": "\(state-[a-f0-9]*\.bin\.zst\)".*/\1/p')
test -n "$state"
file "/vm/$state" 'application/'
file /vm/fs.json 'application/json'
if get /vm/nonexistent-outpost-file >/dev/null; then exit 1; fi
echo "Outpost, runtime assets and relay snapshot are available."
