# Outpost

A self-hosted programming game. You restore an outpost called Kestrel Ridge by writing real code in the browser.

There are six paths: Python, JavaScript, TypeScript, SQL, Go and C. All of them start unlocked, and each keeps its own progress. Player code runs in the browser, never on the server.

## Quick start

You need **Node.js 22.15+** and **Docker** (or Podman).

```sh
git clone <repo-url> outpost && cd outpost
npm install      # also copies the Python and C runtimes into public/
npm run vm       # builds the Linux machine for terminal missions (~2 min, needs Docker)
npm run dev      # http://localhost:5173
```

`npm run vm` is optional. Without it, editor missions still work and terminal missions show a "machine isn't installed" message. Rerun it only when `vm/` or the relay stages of the `Dockerfile` change, then restart `npm run dev`.

## Self-host

```sh
docker compose up -d --build   # http://localhost:8080
```

The image builds the game and the Linux machine, then serves it all as static files with nginx. On ARM hosts, Docker Desktop and OrbStack emulate the 32-bit x86 build stage.

You can use any static file server instead if it:

- serves `.mjs` as JavaScript and `.wasm` as `application/wasm`
- returns a real 404 for missing files under `/vm/`, not the game's page

See [deploy/nginx.conf](deploy/nginx.conf) for a working config.

## What's in it

Six paths of acts. Most follow Boot.dev's course order.

| Path | Covers |
| --- | --- |
| Python & Systems | Python basics, algorithms, Linux shell, Git, OOP, functional Python, data (Pandas, Polars), HTTP, SQL, Docker, cryptography, networking, OS internals, distributed systems, AI agents and more |
| JavaScript | Language core, async, web patterns, Node runtime internals |
| TypeScript | Type system, generics, typed async and events |
| SQL | Queries, joins, window functions, transactions, full-text search |
| Go | Basics, concurrency, HTTP clients, a CLI field guide |
| C | Pointers, memory, allocators, garbage collection |

Missions come in three kinds:

- **Code.** Run checks the examples. Submit adds hidden edge-case tests. Some code missions ask you to flag the bugs before fixing them, or to write tests that catch broken versions.
- **Predict.** Read a program and type exactly what it prints.
- **Terminal.** Use a real Linux shell. Check inspects what you changed on the machine.

Support adapts per skill. Solve cleanly and the next mission gives you less starter code. Struggle and it gives you more. No-help mode starts every mission from the Challenge starter and holds back hints until you've submitted twice. Blind replay lets you redo a finished region from fresh starters. Spaced maintenance calls bring back earlier skills over the following days and weeks.

[docs/CURRICULUM.md](docs/CURRICULUM.md) lists every course and what's still missing.

## Job-ready route

Not sure where to go? Follow the **Main road** in the Station Atlas: Python through Act IX, with Lab I and Job I, The weather post, on the way. It ends in **The open field**, where you plan, build, test and review a Python tool from a brief or your own idea, then ship it as `v1.0`. Everything else is an optional side trip, and Continue finishes the side trip you're in before taking you back to the road. Turn off **Follow the route** next to Support to continue in path order instead.

## Saving progress

There are no accounts. Progress lives in your browser, tied to the site address. Clearing site data deletes it.

Open **Progress → Download a backup** to save a JSON copy, and **Progress → Restore from a backup** to load it on another device or address. The game reminds you to back up. Files inside the terminal aren't in the backup. To keep them, choose **Download files** above the terminal. It saves a zip of `~/project`, with its Git history, or of your home folder.

## Development

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server |
| `npm test` | Runs every mission's solution and starter code. Terminal missions are skipped until `npm run vm` has run |
| `npm run typecheck` | Type-checks the app and tests |
| `npm run check` | Type-check, then tests |
| `npm run build` | Builds the static site into `dist/` |
| `npm run vm` | Builds the relay terminal's Linux image and boot snapshot |

### Optional environment variables

| Variable | Use |
| --- | --- |
| `PYODIDE_MIRROR` | Download Python packages from a mirror during `npm install`. Use the full package directory URL with a trailing slash |
| `OUTPOST_VM_DEBUG=1` | Show kernel boot messages when `npm run vm` fails |
| `OUTPOST_VM_TIMEOUT` | Seconds to wait for the VM boot (default 600) |
| `OUTPOST_GO` | Go executable for native Go tests (defaults to `go` on PATH) |
| `OUTPOST_TK_PYTHON` | Python with Tkinter, to run the maze desktop test |
| `OUTPOST_PYGAME_PYTHON` | Python with pygame-ce 2.5.7, to run the desktop game test |
| `OUTPOST_DATA_PYTHON` | Python with pandas 3.0.2, pyarrow 22.0.0 and polars 1.33.1, to run the data tests |

The desktop tests skip themselves when their Python variable is unset or Go is missing.

## How it works

- **Python** runs in [Pyodide](https://pyodide.org) inside a Web Worker. The runtime ships with the game, so a self-hosted copy works offline.
- **SQL** runs on SQLite inside the same Pyodide worker.
- **JavaScript and TypeScript** run in their own browser workers. TypeScript type-checks live with TypeScript 5.9.
- **Go** runs in [Yaegi](https://github.com/traefik/yaegi) compiled to WebAssembly (about 8.6 MB on first visit).
- **C** compiles with Clang to 32-bit WASI in the browser (about 28 MB on first visit).
- **The terminal** is a real Alpine Linux machine emulated by [v86](https://github.com/copy/v86). It has bash, Python, pytest and Git. A hidden agent on a second serial port sets up and checks each mission.

```
src/
  content/       missions (Markdown, one folder per act), parser, skill list
  python/        Python and SQL harness, worker and runner
  js/ ts/        JavaScript and TypeScript workers
  go/ c/         Go interpreter and C compiler workers
  relay/         terminal emulator, check library, saved files
  game/          save data, unlock rules, error explanations
  components/    the interface
vm/              Linux machine: guest files, check agent, build scripts
tests/           harness and content tests
docs/            guides and plans
```

## Docs

- [AUTHORING.md](docs/AUTHORING.md) explains how to write a mission
- [CURRICULUM.md](docs/CURRICULUM.md) tracks course coverage
- [ROADMAP.md](docs/ROADMAP.md) lists what's next
- [LEARNING.md](docs/LEARNING.md) covers the teaching approach and review rules
