# Outpost

A self-hosted programming game. You bring an outpost called Kestrel Ridge back online by writing real code in the browser.

There are seven paths: Python, JavaScript, TypeScript, SQL, Go, C and Agentic work. They all start unlocked and each one keeps its own progress. Player code runs in the browser, never on the server.

## Quick start

You need Node.js 22.15+ and Docker (or Podman).

```sh
git clone <repo-url> outpost && cd outpost
npm install      # also copies the Python and C runtimes into public/
npm run vm       # builds the Linux machine for terminal missions (~2 min, needs Docker)
npm run dev      # http://localhost:5173
```

`npm run vm` is optional. Without it the editor missions still work, the terminal missions just show a "machine isn't installed" message. You only need to run it again when `vm/` or the relay stages of the `Dockerfile` change, then restart `npm run dev`.

## Self-host

```sh
docker compose up -d --build   # http://localhost:8080
```

The image builds the game and the Linux machine, then serves it all as static files with nginx. On ARM hosts, Docker Desktop and OrbStack emulate the 32-bit x86 build stage.

You can use any static file server instead, as long as it:

- serves `.mjs` as JavaScript and `.wasm` as `application/wasm`
- returns a real 404 for missing files under `/vm/`, not the game's page

There’s a working config in [deploy/nginx.conf](deploy/nginx.conf).

## Automatic updates

Forgejo checks each branch push, including the terminal missions and downloadable programs. After a merge, Forgejo reuses the tested image when the files match exactly. If it cannot verify a match, it rebuilds and tests `main` before deploying. Failed health checks trigger rollback. See [verification, deployment and recovery](deploy/README.md).

## Whats in it

Seven paths of acts, most of them follow Boot.dev's course order.

| Path | Covers |
| --- | --- |
| Python & Systems | Python basics, algorithms, Linux shell, Git, OOP, functional Python, data (Pandas, Polars), HTTP, SQL, Docker, cryptography, networking, OS internals, distributed systems, AI agents and more |
| JavaScript | Language core, async, web patterns, Node runtime internals |
| TypeScript | Type system, generics, typed async and events |
| SQL | Queries, joins, window functions, transactions, full-text search |
| Go | Basics, concurrency, HTTP clients, a CLI field guide |
| C | Pointers, memory, allocators, garbage collection |
| Agentic work | Briefing coding agents, giving them context and limits, checking their work, reviewing diffs, running several at once, measuring what helps |

Mission kinds:

- code, Run checks the examples and Submit adds hidden edge-case tests. Some code missions have you flag the bugs before you fix them, or write tests that catch broken versions
- predict, you read a program and type exactly what it prints
- terminal, you use a real Linux shell and Check looks at what you changed on the machine

Support adapts per skill. Solve it cleanly and the next mission gives you less starter code, struggle and it gives you more. No-help mode starts every mission from the Challenge starter and holds back hints until youve submitted twice. Blind replay lets you redo a finished region from fresh starters. Spaced maintenance calls bring earlier skills back over the next few days and weeks.

[docs/CURRICULUM.md](docs/CURRICULUM.md) lists every course and whats still missing.

## Job-ready route

Follow the Main road in the Station Atlas for 354 missions across 15 stops. It covers Python through Act IX, with Lab I after Linux, Job I after object-oriented design, then SQL I and Job II after web APIs. In The open field you plan, build, test and review a Python tool from a brief or your own idea, then ship it as `v1.0`. The road ends at The hiring desk with your project write-up, mixed interview problems and a take-home exercise.

Linux and Git essentials stay in Acts III and IV. Tools I opens after Linux for more shell practice. Tools II opens after Git for advanced collaboration and recovery. Both are optional. Continue finishes the side trip you're in before it takes you back to the road. To follow path order instead, turn off Follow the route next to Support.

## Agentic work

Three acts about working with coding agents: deciding what to hand over, writing briefs, checking claims, reviewing diffs, giving feedback, running agents side by side and measuring whether a change to your workflow helped. The terminal missions use `agent`, a scripted practice agent that edits a real Git repo. Theres no model behind it, so it works offline and needs no API key.

You need Python functions, the terminal, Git and pytest first. After Job I is a good time to start.

## Saving progress

There are no accounts. Progress lives in your browser and is tied to the site address, so clearing site data deletes it.

Backups:

- Progress → Download a backup saves a JSON copy
- Progress → Restore from a backup loads it on another device or address
- the game reminds you to back up

Files inside the terminal arent in the backup. To keep them, use Download files above the terminal. It saves a zip of `~/project` with its Git history, or of your home folder if theres no project.

## Development

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server |
| `npm test` | Runs every mission's solution and starter code. Terminal missions are skipped until `npm run vm` has run |
| `npm run test:ui` | Runs headless desktop, tablet and phone checks. Install Chromium once with `npx playwright install --only-shell chromium`, then run `npm run build` before testing |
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

The desktop tests skip themselves if their Python variable isnt set or Go is missing.

## How it works

- Python runs in [Pyodide](https://pyodide.org) inside a Web Worker. The runtime ships with the game, so a self-hosted copy works offline
- SQL runs on SQLite inside that same Pyodide worker
- JavaScript and TypeScript run in their own browser workers, TypeScript type-checks live with TypeScript 5.9
- Go runs in [Yaegi](https://github.com/traefik/yaegi) compiled to WebAssembly (about 8.6 MB on first visit)
- C compiles with Clang to 32-bit WASI in the browser (about 28 MB on first visit)
- the terminal is a real Alpine Linux machine emulated by [v86](https://github.com/copy/v86). It has bash, Python, pytest and Git, and a hidden agent on a second serial port sets up and checks each mission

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

- [AUTHORING.md](docs/AUTHORING.md) is how to write a mission
- [CURRICULUM.md](docs/CURRICULUM.md) tracks course coverage
- [ROADMAP.md](docs/ROADMAP.md) is whats next
- [LEARNING.md](docs/LEARNING.md) covers the teaching approach and review rules
