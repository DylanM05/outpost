// Tracks group regions into independent learning paths. The first region of
// every track is open from day one, so players can start on either path or
// jump back and forth freely without losing their place.
export type TrackId = "python" | "javascript" | "typescript" | "sql" | "go" | "c" | "agents";

export interface Track {
  id: TrackId;
  name: string;
  shortName: string;
  summary: string;
}

export const TRACKS: readonly Track[] = [
  {
    id: "python",
    name: "Python & Systems",
    shortName: "Python",
    summary: "Python fundamentals, Linux, Git, algorithms, backend APIs, distributed systems, and infrastructure.",
  },
  {
    id: "javascript",
    name: "JavaScript",
    shortName: "JS",
    summary: "Modern JavaScript from fundamentals and closures through async concurrency, APIs, and reactive apps.",
  },
  {
    id: "typescript",
    name: "TypeScript",
    shortName: "TS",
    summary: "Strict TypeScript: type annotations, narrowing, discriminated unions, type guards, generics, async APIs, state machines, and typed event logs.",
  },
  {
    id: "sql",
    name: "SQL & Databases",
    shortName: "SQL",
    summary: "Real SQLite SQL from SELECT, joins, and aggregations through window functions, CTEs, schemas, triggers, and indexes.",
  },
  {
    id: "go",
    name: "Go",
    shortName: "Go",
    summary: "Go from values and functions to interfaces, concurrency and backend services.",
  },
  {
    id: "c",
    name: "C",
    shortName: "C",
    summary: "Compile C programs and manage arrays, pointers, records and memory.",
  },
  {
    id: "agents",
    name: "Agentic work",
    shortName: "Agents",
    summary: "Brief coding agents, check their work and run several at once. Needs Python functions, the terminal, Git and pytest.",
  },
];

// Regions in play order within their track. Each region's missions live in
// src/content/<id>/, and a region opens once the previous region in the same
// track is done. A side project opens alongside the next main region.
export interface Region {
  id: string;
  track: TrackId;
  act: string;
  sideProject?: boolean;
  name: string;
  summary: string;
}

export const REGIONS: readonly Region[] = [
  { id: "act1", track: "python", act: "Act I", name: "Kestrel Ridge", summary: "Python fundamentals" },
  { id: "act2", track: "python", act: "Act II", name: "The survey office", summary: "Algorithms, sorting, and grid search" },
  { id: "act3", track: "python", act: "Act III", name: "The relay line", summary: "Linux terminal, files, and shells" },
  { id: "act41", track: "python", act: "Lab I", name: "The logbook", sideProject: true, summary: "Build a Python command-line report for text files" },
  { id: "act51", track: "python", act: "Tools I", name: "The field kit", sideProject: true, summary: "File management, permissions and process control" },
  { id: "act4", track: "python", act: "Act IV", name: "The archive", summary: "Git branches, history, and recovery" },
  { id: "act52", track: "python", act: "Tools II", name: "The collaboration desk", sideProject: true, summary: "Advanced Git collaboration, recovery and release workflows" },
  { id: "act5", track: "python", act: "Act V", name: "The workshop", summary: "Object-oriented design and pytest" },
  { id: "act44", track: "python", act: "Arcade", name: "The ice channel", sideProject: true, summary: "Program and play a Pygame rescue game with steering, collisions and scoring" },
  { id: "act50", track: "python", act: "Job I", name: "The weather post", sideProject: true, summary: "Read an unfamiliar project, fix a bug and add a feature" },
  { id: "act6", track: "python", act: "Act VI", name: "The deep survey", summary: "Functional tools, data structures, and DP" },
  { id: "act46", track: "python", act: "Wind", name: "The wind farm", sideProject: true, summary: "Compose functions, transform readings and route failures with Python sum types" },
  { id: "act42", track: "python", act: "Lab II", name: "The ice tunnels", sideProject: true, summary: "Draw, generate and solve a maze with Python and Tkinter" },
  { id: "act43", track: "python", act: "Lab III", name: "The field press", sideProject: true, summary: "Publish a tree of Markdown notes as a static site with Python" },
  { id: "act45", track: "python", act: "Lab IV", name: "The dispatch desk", sideProject: true, summary: "Clean shipment records, reconcile manifests and measure return visits with Pandas and Polars" },
  { id: "act7", track: "python", act: "Act VII", name: "The exchange", summary: "HTTP clients, SQLite, and web APIs" },
  { id: "act53", track: "python", act: "Job II", name: "The supply desk", sideProject: true, summary: "Trace a missing record through an unfamiliar web service, then extend it" },
  { id: "act8", track: "python", act: "Act VIII", name: "The grid", summary: "Containers, CI/CD, and web security" },
  { id: "act9", track: "python", act: "Act IX", name: "Your own outpost", summary: "Pub/sub architecture and capstone" },
  { id: "act49", track: "python", act: "Finale", name: "The open field", sideProject: true, summary: "Plan, build, test, review and ship a project of your own" },
  { id: "act54", track: "python", act: "Interview", name: "The hiring desk", sideProject: true, summary: "Present your project, practise mixed screens and explain your decisions" },
  { id: "act10", track: "python", act: "Act X", name: "The cipher room", summary: "Cryptography and authenticated channels" },
  { id: "act11", track: "python", act: "Act XI", name: "The wire room", summary: "HTTP/1.1 protocol, concurrency, and crawling" },
  { id: "act12", track: "python", act: "Act XII", name: "The cluster", summary: "Orchestration and distributed systems" },
  { id: "act13", track: "python", act: "Act XIII", name: "The engine room", summary: "Memory management, parsers, and VMs" },
  { id: "act14", track: "python", act: "Act XIV", name: "The storage vault", summary: "Storage engines, MVCC, and search" },
  { id: "act15", track: "python", act: "Act XV", name: "The signal tower", summary: "Tokenization, RAG, and AI agents" },
  { id: "act16", track: "python", act: "Act XVI", name: "The packet floor", summary: "IP routing, TCP/DNS, and traffic shaping" },
  { id: "act17", track: "python", act: "Act XVII", name: "The telemetry lab", summary: "Stream windows, columnar storage, and ETL" },
  { id: "act18", track: "python", act: "Act XVIII", name: "The iron room", summary: "OS scheduling, virtual memory, and inodes" },
  { id: "act19", track: "python", act: "Act XIX", name: "The ledger house", summary: "Double-entry ledgers, sagas, and order books" },
  { id: "act20", track: "python", act: "Act XX", name: "The observatory", summary: "2D geometry, spatial indexes, physics, and A*" },
  { id: "act21", track: "python", act: "Act XXI", name: "The media depot", summary: "Object storage, HTTP streaming, and CDNs" },
  { id: "act22", track: "python", act: "Act XXII", name: "The cloud foundry", summary: "Cloud IAM, VPCs, IaC plans, and autoscaling" },
  { id: "act23", track: "python", act: "Act XXIII", name: "The analytics hall", summary: "Tabular DataFrames, A/B stats, and forecasting" },
  { id: "act24", track: "python", act: "Act XXIV", name: "The protocol spire", summary: "WebSockets, Protobuf/gRPC, and GraphQL" },
  { id: "act25", track: "javascript", act: "JS I", name: "The script annex", summary: "JavaScript: arrays, closures, classes, and async" },
  { id: "act26", track: "javascript", act: "JS II", name: "The module bay", summary: "Fetch, Express routing, schemas, and reactive stores" },
  { id: "act27", track: "javascript", act: "JS III", name: "The runtime deck", summary: "Binary buffers, streams, testing, bundlers, and Proxies" },
  { id: "act35", track: "javascript", act: "JS IV", name: "The chart room", summary: "Lazy generators, regular expressions, and undo history" },
  { id: "act28", track: "sql", act: "SQL I", name: "The query vault", summary: "SQLite SELECT, filtering, aggregations, joins, and subqueries" },
  { id: "act29", track: "sql", act: "SQL II", name: "The ledger schema", summary: "Window functions, recursive CTEs, constraints, triggers, and indexes" },
  { id: "act30", track: "sql", act: "SQL III", name: "The transaction hall", summary: "Savepoints, FTS5 search, time-series windows, migrations, and pivots" },
  // Regions play in list order, so later acts sit with the rest of their track.
  { id: "act34", track: "sql", act: "SQL IV", name: "The records office", summary: "NULL-safe cleanup, calendar reports, and effective-dated history" },
  { id: "act31", track: "typescript", act: "TS I", name: "The type foundry", summary: "Strict annotations, narrowing, discriminated unions, generics, and utility types" },
  { id: "act32", track: "typescript", act: "TS II", name: "The dispatch station", summary: "Mapped and conditional types, async requests, and state machines" },
  { id: "act33", track: "typescript", act: "TS III", name: "The freight yard", summary: "Template literal types, typed events, and replayable ledgers" },
  { id: "act36", track: "go", act: "Go I", name: "The freight lift", summary: "Go functions, structs, slices, maps and pointers" },
  { id: "act37", track: "go", act: "Go II", name: "Signal works", summary: "Go packages, states, channels, locks and generics" },
  { id: "act47", track: "go", act: "Go III", name: "The coastal relay", summary: "Build and test a Go HTTP client for coastal forecasts" },
  { id: "act48", track: "go", act: "Go IV", name: "The tide pools", summary: "Build a command-line field guide with paged sites, a cache and a personal journal" },
  { id: "act38", track: "c", act: "C I", name: "The switchyard", summary: "C functions, arrays, pointers, structs, strings and bit flags" },
  { id: "act39", track: "c", act: "C II", name: "The train recorder", summary: "Tagged unions, stack lifetimes, heap ownership and resizing" },
  { id: "act40", track: "c", act: "C III", name: "The memory exchange", summary: "Runtime objects, arenas, reference counting and tracing collection" },
  { id: "act55", track: "agents", act: "Agents I", name: "The briefing room", summary: "Your role, clear briefs, runnable checks and the right context" },
  { id: "act56", track: "agents", act: "Agents II", name: "The proving ground", summary: "Test an agent's claims, review its diffs and give useful feedback" },
  { id: "act57", track: "agents", act: "Agents III", name: "The control room", summary: "Split work, isolate agents, set permissions and measure what helps" },
  { id: "act58", track: "agents", act: "Field work", name: "Beyond the ridge", sideProject: true, summary: "Optional: try your own coding agent on your own project and judge the result" },
];

export function regionMeta(id: string): Region {
  return REGIONS.find((r) => r.id === id) ?? REGIONS[0];
}

export function trackMeta(id: TrackId): Track {
  return TRACKS.find((t) => t.id === id) ?? TRACKS[0];
}

export function trackOfRegion(regionId: string): TrackId {
  return regionMeta(regionId).track;
}

export function regionsInTrack(track: TrackId): Region[] {
  return REGIONS.filter((r) => r.track === track);
}
