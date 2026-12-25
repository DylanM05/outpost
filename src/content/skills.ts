export const SKILLS = {
  output: { name: "Printing output", summary: "Run a program and show text with print()." },
  "reading-code": { name: "Reading code", summary: "Trace a program by hand and predict exactly what it prints." },
  "syntax-errors": { name: "Syntax errors", summary: "Read a SyntaxError and fix the line it points to." },
  variables: { name: "Variables and arithmetic", summary: "Store values, calculate with them, and format them with f-strings." },
  types: { name: "Types and conversion", summary: "Tell numbers and text apart, and convert between them with int(), float(), and str()." },
  functions: { name: "Functions", summary: "Define functions with parameters, return results, and build functions from other functions." },
  conditionals: { name: "Decisions", summary: "Choose between outcomes with if, elif, else, and, or, and not, including boundary cases." },
  loops: { name: "Loops", summary: "Repeat work with for and while, and keep track of state while looping." },
  lists: {
    name: "Lists",
    summary: "Build, search, and filter lists, work through them by position, slice them, and store grids as lists of lists.",
  },
  strings: { name: "Working with text", summary: "Clean, split, and compare strings to pull out the parts you need." },
  dictionaries: { name: "Dictionaries", summary: "Store, update, and loop over values by key." },
  sets: { name: "Sets", summary: "Remove duplicates and compare collections with set operations." },
  debugging: { name: "Debugging", summary: "Find why working-looking code gives wrong answers, and fix the cause." },
  errors: { name: "Handling errors", summary: "Use try and except to keep a program running when an operation fails." },
  complexity: {
    name: "Measuring work",
    summary: "Estimate how a program's work grows with its input, and replace loops that grow faster than they need to.",
  },
  searching: {
    name: "Searching",
    summary: "Find items in sorted data with binary search, reading only a handful of them.",
  },
  recursion: {
    name: "Recursion",
    summary: "Write functions that call themselves on a smaller part of the problem, with a base case that stops them, including on nested data.",
  },
  hashing: {
    name: "Hashing",
    summary: "Use sets and dictionaries as hash tables to replace searches with constant-time lookups, and choose keys that can be hashed.",
  },
  graphs: {
    name: "Grid search",
    summary: "Explore grids with flood fill and breadth-first search, count connected regions, and find and rebuild shortest routes.",
  },
  sorting: {
    name: "Sorting",
    summary: "Write simple sorts, know when each one is fast, and sort real records with sorted() and a key.",
  },
  shell: {
    name: "The command line",
    summary: "Run commands with arguments in a shell, keep values in shell variables, and reuse earlier commands from the history.",
  },
  filesystem: {
    name: "Files and folders",
    summary: "Find your way around the filesystem with pwd, ls, cd, and paths, and create, move, copy, and remove files and folders.",
  },
  "reading-files": {
    name: "Reading and searching files",
    summary: "Read files with cat, head, tail, and less, search inside them with grep, and track them down with find.",
  },
  programs: {
    name: "Running programs",
    summary: "Run Python programs from the terminal, write and edit them with nano, make them executable, and control them with environment variables and PATH.",
  },
  streams: {
    name: "Input and output",
    summary: "Give programs options and arguments, read exit codes, send output and errors to files, and connect programs with pipes, from the shell and from Python.",
  },
  permissions: {
    name: "Permissions",
    summary: "Read who owns a file and who may use it, change permissions with chmod, and act as root with sudo, sparingly.",
  },
  commits: {
    name: "Commits",
    summary: "Turn a folder into a Git repository, see what changed with status and diff, stage and commit changes, and keep files out with .gitignore.",
  },
  "git-history": {
    name: "Reading history",
    summary: "Read a repository's history with log, reflog, and bisect, name commits by their hashes, and look inside commits, trees, and blobs.",
  },
  "git-config": {
    name: "Configuring Git",
    summary: "Read and change Git's settings, and know which settings file wins when they disagree.",
  },
  branches: {
    name: "Branches",
    summary: "Create and switch branches, resolve merge and rebase conflicts, cherry-pick, squash, and work across worktrees.",
  },
  undoing: {
    name: "Undoing changes",
    summary: "Discard, unstage, stash, revert, reset, and recover work via reflog, knowing which operations are safe on shared history.",
  },
  remotes: {
    name: "Remotes",
    summary: "Connect repositories, fetch, pull, push branches and release tags, and share work through a shared repository.",
  },
  classes: {
    name: "Classes",
    summary: "Define classes with constructors and methods, make objects from them, and keep each object's data with it.",
  },
  encapsulation: {
    name: "Encapsulation and abstraction",
    summary: "Keep an object's data behind its methods, refuse bad changes with exceptions, and give a class a simple interface over its details.",
  },
  inheritance: {
    name: "Inheritance",
    summary: "Build child classes that reuse, extend, and override a parent's methods, and know when inheritance fits.",
  },
  polymorphism: {
    name: "Polymorphism",
    summary: "Treat different classes the same way through shared methods, and make objects print, compare, and sort with special methods.",
  },
  modules: {
    name: "Modules",
    summary: "Split a program into files, import from them, and write files that work as both a module and a program.",
  },
  testing: {
    name: "Testing",
    summary: "Write and run tests with pytest, test for errors, and let failing tests point to bugs.",
  },
  functional: {
    name: "Functional tools",
    summary: "Pass functions as values, write lambdas and comprehensions, avoid hidden mutations, and capture state in closures.",
  },
  "python-wrappers": {
    name: "Function transformations",
    summary: "Compose processing steps, bind parameters and wrap functions with decorators.",
  },
  "python-variants": {
    name: "Sum types and matching",
    summary: "Represent distinct outcomes as alternatives and handle every case with structural pattern matching.",
  },
  "linear-structures": {
    name: "Stacks, queues, and linked lists",
    summary: "Build stacks, queues, and linked lists from scratch, and pick the structure whose ends fit the work.",
  },
  trees: {
    name: "Trees and tries",
    summary: "Build and traverse binary search trees and prefix tries for ordered lookups and prefix search.",
  },
  heaps: {
    name: "Heaps and priority queues",
    summary: "Build a binary min-heap and use heapq to pull the highest-priority item in logarithmic time.",
  },
  "shortest-paths": {
    name: "Weighted graphs and shortest paths",
    summary: "Represent networks with adjacency lists, traverse them with DFS, and find lowest-cost routes with Dijkstra's algorithm.",
  },
  "dynamic-programming": {
    name: "Dynamic programming",
    summary: "Eliminate repeated work with memoization and tables, and recognize when exact search becomes intractable.",
  },
  http: {
    name: "HTTP and JSON",
    summary: "Parse and serialize JSON, dissect URLs and query strings, work with HTTP methods, headers, and status codes, and handle pagination and retries.",
  },
  sql: {
    name: "SQL and databases",
    summary: "Design relational tables with constraints, write parameterized CRUD, aggregation, and join queries, index lookups, and keep updates atomic with transactions.",
  },
  "api-design": {
    name: "Building APIs",
    summary: "Route HTTP requests to handlers, validate JSON bodies, return accurate status codes, connect endpoints to SQLite storage, and verify webhooks.",
  },
  auth: {
    name: "Authentication and authorization",
    summary: "Hash passwords with salt, issue and verify signed tokens, parse Bearer headers, and enforce ownership and role rules.",
  },
  config: {
    name: "Configuration and secrets",
    summary: "Load and validate configuration from environment variables, fail fast on missing secrets, and scrub sensitive fields from logs.",
  },
  containers: {
    name: "Containers and deployment",
    summary: "Structure Dockerfiles for layer caching and non-root execution, validate service topologies, and expose health and readiness probes.",
  },
  observability: {
    name: "Logs, metrics, and CI",
    summary: "Emit structured JSON logs with request IDs, compute error rates and latency percentiles, and run dependency-ordered CI pipelines.",
  },
  security: {
    name: "Web security basics",
    summary: "Prevent path traversal, XSS, unsafe CORS, and brute-force abuse with strict validation, security headers, and rate limiting.",
  },
  reliability: {
    name: "Backups and incident response",
    summary: "Apply transactional database migrations, verify checksummed backups, and diagnose and repair production outages from telemetry.",
  },
  architecture: {
    name: "Planning, architecture, and pub/sub",
    summary: "Scope features against constraints, design event-driven pub/sub brokers with dead-letter queues, review generated code critically, and evolve live systems without breaking contracts.",
  },
  encoding: {
    name: "Bytes and encoding",
    summary: "Convert between text, raw bytes, binary, hex, and Base64, and combine byte streams with bitwise XOR and Hamming distance.",
  },
  "symmetric-crypto": {
    name: "Symmetric cryptography",
    summary: "Encrypt and decrypt with XOR, stream ciphers, key derivation, PKCS#7 padding, and CBC mode while avoiding nonce reuse and ECB leaks.",
  },
  "asymmetric-crypto": {
    name: "Hashing, key exchange, and AEAD",
    summary: "Use cryptographic hashes, Merkle trees, Diffie-Hellman key exchange, RSA modular math, Encrypt-then-MAC channels, and key rotation.",
  },
  "http-protocol": {
    name: "HTTP/1.1 wire protocol",
    summary: "Frame raw TCP byte streams into lines, parse HTTP/1.1 request lines, headers, Content-Length and chunked bodies, and serialize compliant wire responses.",
  },
  concurrency: {
    name: "Concurrency and coordination",
    summary: "Schedule cooperative tasks, enforce budgets and cancellation, coordinate bounded channels and worker pools, and avoid races and deadlocks with ordered locks.",
  },
  crawling: {
    name: "Web crawling and HTML parsing",
    summary: "Normalize URLs, parse HTML links safely, enforce same-origin and page limits, and crawl graphs concurrently without loops.",
  },
  orchestration: {
    name: "Orchestration and reconciliation",
    summary: "Write declarative control loops, schedule pods onto nodes with resource limits, manage rolling updates and rollbacks, and isolate services and secrets by namespace.",
  },
  "distributed-systems": {
    name: "Distributed systems",
    summary: "Route traffic with consistent hashing, coordinate leader leases with fencing tokens, enforce quorum reads/writes, compare vector clocks, and compact commit logs.",
  },
  "memory-management": {
    name: "Memory and garbage collection",
    summary: "Manage heap memory with bump arenas and coalescing free lists, track reference counts, spot cycles, and reclaim unreachable objects with mark-and-sweep and copying GC.",
  },
  parsing: {
    name: "Lexers, parsers, and ASTs",
    summary: "Tokenize source text, parse operator precedence and blocks into ASTs with recursive descent, and evaluate lexical scopes and closures.",
  },
  "bytecode-vm": {
    name: "Compilers and virtual machines",
    summary: "Fold constants, compile ASTs with jump backpatching into flat stack bytecode, and execute programs on a stack-based virtual machine.",
  },
  "storage-engines": {
    name: "Database storage engines",
    summary: "Build CRC-checked write-ahead logs, transactional crash recovery, Bloom filters, LSM-tree SSTables and compaction, LRU buffer pools, B-Trees, and MVCC snapshot isolation.",
  },
  "search-indexing": {
    name: "Full-text search and ranking",
    summary: "Build inverted and positional indexes for boolean and exact-phrase search, and rank matching documents with BM25.",
  },
  "tokenization-context": {
    name: "Tokenization and context windows",
    summary: "Perform byte-pair encoding merges, split documents into overlapping chunks, and pack prompts within strict token budgets.",
  },
  "vector-rag": {
    name: "Embeddings and RAG retrieval",
    summary: "Compute cosine similarity, search metadata-filtered vector indexes, fuse hybrid rankings with RRF, and audit grounded citations.",
  },
  "agent-loops": {
    name: "Tool-calling agents and guardrails",
    summary: "Validate tool schemas, run step-capped ReAct loops with repeat breakers, enforce permission sandboxes and injection delimiters, and evaluate agent suites.",
  },
  "ip-routing": {
    name: "IP addressing, CIDR, and routing",
    summary: "Convert IPv4 addresses to 32-bit integers, match CIDR subnets, route packets with longest-prefix match, and track stateful NAT mappings.",
  },
  "transport-protocols": {
    name: "DNS and transport protocols",
    summary: "Encode RFC 1035 DNS names, cache records with TTLs, compute Internet checksums, reassemble out-of-order TCP streams, and model AIMD congestion windows.",
  },
  "traffic-engineering": {
    name: "Load balancing and resilience",
    summary: "Shape traffic with token buckets, balance across healthy nodes with smooth weighted round-robin, isolate faults with circuit breakers, and schedule backoff retries.",
  },
  "stream-processing": {
    name: "Event streams and windowing",
    summary: "Aggregate event-time streams with tumbling and session windows, enforce watermarks for late data, and join time-series records with ASOF semantics.",
  },
  "analytical-storage": {
    name: "Columnar storage and sketches",
    summary: "Compress columns with dictionary and run-length encoding, prune row groups with min/max zone maps, and estimate stream frequencies and samples in bounded memory.",
  },
  "data-pipelines": {
    name: "ETL pipelines and anomaly detection",
    summary: "Coerce schemas with dead-letter routing, deduplicate CDC upserts, schedule minimal DAG backfills, and detect rolling Z-score anomalies.",
  },
  "cpu-scheduling": {
    name: "CPU scheduling and deadlock avoidance",
    summary: "Schedule processes with Round-Robin, SRTF, and MLFQ, prevent priority inversion with inheritance, and check safe execution sequences with Banker's algorithm.",
  },
  "virtual-memory": {
    name: "Virtual memory and paging",
    summary: "Translate multi-level virtual addresses with permission checks, evict pages with the Clock algorithm, and isolate forked memory using Copy-on-Write.",
  },
  "os-filesystems": {
    name: "Inode filesystems and allocators",
    summary: "Allocate contiguous extents via disk bitmaps, separate directory links from reference-counted inodes, split and coalesce binary buddy blocks, and resolve symlinks safely.",
  },
  "financial-ledgers": {
    name: "Double-entry ledgers and money math",
    summary: "Eliminate floating-point money drift with integer minor units, split amounts without losing pennies, enforce balanced double-entry journals, and reconcile statements.",
  },
  "event-sourcing": {
    name: "Event sourcing and sagas",
    summary: "Enforce optimistic concurrency on append-only event streams, accelerate replay with snapshots, guard retries with idempotency keys, and roll back failed workflows via compensating sagas.",
  },
  "matching-engines": {
    name: "Order books and settlement",
    summary: "Match bids and asks by strict price-time priority, handle partial fills and cancellations, compute spreads and VWAP, and settle trades atomically.",
  },
  "spatial-geometry": {
    name: "2D geometry and raycasting",
    summary: "Compute vector projections and segment distances, detect AABB/circle collisions, rasterize Bresenham lines, and intersect 2D rays with segments and grids.",
  },
  "spatial-indexing": {
    name: "Spatial hashing and Quadtrees",
    summary: "Partition 2D space with uniform spatial hash grids and recursive Quadtrees for fast broad-phase range and radius queries.",
  },
  "simulation-pathfinding": {
    name: "Fixed-step physics and A* pathfinding",
    summary: "Advance bounded 2D bodies with deterministic fixed timesteps, compute A* heuristic paths around obstacles, and steer agents with collision avoidance.",
  },
  "object-storage": {
    name: "Object storage and signed uploads",
    summary: "Deduplicate content-addressed blobs, assemble multipart uploads, issue and verify time-limited HMAC presigned URLs, and apply lifecycle tiering rules.",
  },
  "http-streaming": {
    name: "Byte-range streaming and media",
    summary: "Parse HTTP Range headers into 206/416 responses, sniff MIME types safely from magic bytes, and generate adaptive HLS playlists.",
  },
  "cdn-caching": {
    name: "CDN edge caching and invalidation",
    summary: "Enforce Cache-Control freshness and s-maxage precedence, invalidate objects by surrogate tags, and coalesce concurrent misses with an origin shield.",
  },
  "cloud-iam-vpc": {
    name: "Cloud IAM and VPC networking",
    summary: "Evaluate explicit-deny-wins IAM policies, enforce stateful VPC security group rules, and carve non-overlapping CIDR subnets.",
  },
  "infra-as-code": {
    name: "Infrastructure as Code and drift",
    summary: "Order declarative resource graphs, compute create/update/replace/destroy plans, detect live drift, and guard state with distributed locks.",
  },
  "cloud-runtime": {
    name: "Autoscaling, queues, and serverless",
    summary: "Scale replica pools with cooldown hysteresis, deliver messages with SQS visibility timeouts and DLQs, and route serverless invocations across warm containers.",
  },
  "tabular-wrangling": {
    name: "Tabular DataFrames and joins",
    summary: "Filter and aggregate structured datasets, perform inner and left hash joins, impute missing data, and reshape tables with pivot and melt.",
  },
  "applied-statistics": {
    name: "Descriptive stats and A/B testing",
    summary: "Compute quantiles, IQR fences, Pearson correlation, two-proportion Z-tests, and bootstrap confidence intervals while spotting Simpson's paradox.",
  },
  "forecasting-cohorts": {
    name: "Regression, forecasting, and cohorts",
    summary: "Fit ordinary least squares regression lines with R-squared, smooth time series with EWMA, and construct retention cohort matrices.",
  },
  websockets: {
    name: "WebSocket handshakes and framing",
    summary: "Compute RFC 6455 Sec-WebSocket-Accept handshakes, encode and unmask binary frames, and route real-time broadcasts across presence rooms.",
  },
  "protobuf-grpc": {
    name: "Protobuf binary encoding and gRPC",
    summary: "Encode LEB128 varints and ZigZag signed integers, serialize tagged Protobuf messages, frame gRPC payloads, and enforce RPC deadlines.",
  },
  "graphql-batching": {
    name: "GraphQL execution and DataLoader",
    summary: "Parse nested GraphQL selection sets, resolve fields with depth limits and partial errors, and eliminate N+1 queries with DataLoader batching.",
  },
  "js-fundamentals": {
    name: "JavaScript fundamentals and arrays",
    summary: "Master JavaScript strict equality, let/const scoping, template literals, destructuring, spread immutability, and map/filter/reduce pipelines.",
  },
  "js-closures-classes": {
    name: "JavaScript closures, classes, and patterns",
    summary: "Build stateful closure factories, ES6 classes with private state, throttling and memoization wrappers, and immutable deep-merge helpers.",
  },
  "js-async": {
    name: "JavaScript event loop and async/await",
    summary: "Trace microtask vs. macrotask scheduling, compose Promises with async/await and retries, and bound async concurrency pools.",
  },
  "js-web-apis": {
    name: "JavaScript HTTP, routing, and middleware",
    summary: "Build URLs with URLSearchParams, wrap fetch with typed error handling, match Express-style route parameters, and compose async middleware chains.",
  },
  "js-validation-auth": {
    name: "JavaScript runtime validation and caching",
    summary: "Compose Zod-style runtime schema validators, encode/verify Base64URL JWT payloads, and cache API responses with LRU TTL eviction.",
  },
  "js-reactive-ui": {
    name: "Reactive stores, signals, and rendering",
    summary: "Build immutable state stores with selectors, reactive computed signals, XSS-safe virtual DOM HTML rendering, and client-side hash routers.",
  },
  "js-streams-buffers": {
    name: "JavaScript binary buffers and event streams",
    summary: "Encode and decode binary frames with ArrayBuffer, DataView, and Uint8Array, build safe EventEmitters, and pipe async generator streams.",
  },
  "js-testing-tooling": {
    name: "JavaScript test runners, mocks, and module loaders",
    summary: "Build mini describe/it test runners, method spies and mocks, CommonJS circular-safe module loaders, and topological dependency bundlers.",
  },
  "js-patterns-perf": {
    name: "JavaScript Proxies and priority schedulers",
    summary: "Intercept object operations with ES6 Proxy traps and validation guards, freeze deep structures, and schedule concurrent tasks by priority.",
  },
  "sql-queries": {
    name: "SQL SELECT, filtering, and expressions",
    summary: "Project and alias columns, filter rows with WHERE, IN, BETWEEN, LIKE, and IS NULL, and transform values with CASE and COALESCE.",
  },
  "sql-aggregations": {
    name: "SQL grouping and aggregations",
    summary: "Summarize rows with GROUP BY, COUNT, SUM, AVG, conditional CASE sums, and post-aggregation HAVING filters while handling NULLs accurately.",
  },
  "sql-joins": {
    name: "SQL joins, subqueries, and set operations",
    summary: "Combine normalized tables with INNER, LEFT, anti-, and self-joins, write correlated EXISTS subqueries, and diff datasets with UNION/INTERSECT/EXCEPT.",
  },
  "sql-windows-ctes": {
    name: "SQL window functions and recursive CTEs",
    summary: "Rank groups with ROW_NUMBER/RANK/DENSE_RANK, compute running totals and LAG deltas, structure multi-stage WITH pipelines, and traverse graphs with WITH RECURSIVE.",
  },
  "sql-schema-dml": {
    name: "SQL schemas, constraints, upserts, and triggers",
    summary: "Enforce relational integrity with PRIMARY/FOREIGN KEY, UNIQUE, and CHECK constraints, automate audits with views and triggers, and write ON CONFLICT upserts.",
  },
  "sql-indexes-transactions": {
    name: "SQL query plans, covering indexes, and JSON",
    summary: "Read EXPLAIN QUERY PLAN output, design composite and partial covering indexes for equality-before-range seeks, and query JSON documents with json_extract and json_each.",
  },
  "sql-transactions": {
    name: "SQL transactions, savepoints, and safe migrations",
    summary: "Control atomic changes with BEGIN, SAVEPOINT, ROLLBACK TO, COMMIT, RETURNING, STRICT tables, generated columns, and zero-loss table-rebuild migrations.",
  },
  "sql-time-series": {
    name: "SQL time-series, moving averages, and intervals",
    summary: "Compute rolling window moving averages, collapse contiguous gaps-and-islands streaks, and detect overlapping temporal intervals.",
  },
  "sql-fulltext-analytics": {
    name: "SQL FTS5 search, FILTER pivots, and cohorts",
    summary: "Build trigger-synced FTS5 full-text indexes ranked by BM25, pivot aggregates with FILTER (WHERE ...), and compute retention cohort tables in pure SQL.",
  },
  "ts-fundamentals": {
    name: "TypeScript annotations, interfaces, and strict nulls",
    summary: "Annotate functions, interfaces, readonly properties, and fixed-length tuples while handling null and undefined safely under strictNullChecks.",
  },
  "ts-narrowing-unions": {
    name: "Discriminated unions, exhaustiveness, and type guards",
    summary: "Model states with literal and discriminated unions, enforce exhaustiveness with never, and narrow unknown inputs with user-defined type predicates.",
  },
  "ts-generics-utilities": {
    name: "TypeScript generics, keyof constraints, and utility types",
    summary: "Write reusable generic functions and Result<T, E> containers constrained with extends and keyof, and transform object shapes with Partial, Pick, Omit, Record, and Readonly.",
  },
  "ts-shapes": {
    name: "Mapped and conditional types",
    summary: "Transform record fields, preserve value types and extract payloads with infer.",
  },
  "ts-async": {
    name: "Typed asynchronous requests",
    summary: "Convert promises, handle rejection and preserve input order across concurrent reads.",
  },
  "ts-transitions": {
    name: "Typed state machines",
    summary: "Model legal states and transitions with discriminated unions and reject stale replies.",
  },
  "ts-labels": {
    name: "Template literal types",
    summary: "Construct and parse structured labels while preserving literal types.",
  },
  "ts-events": {
    name: "Typed event tuples",
    summary: "Pair tags with payloads, validate incoming tuples and apply a typed event.",
  },
  "ts-replay": {
    name: "Event replay",
    summary: "Rebuild state in order and handle duplicate receipts across batches.",
  },
  "sql-data-cleaning": {
    name: "SQL NULL logic and record cleanup",
    summary: "Avoid the NOT IN NULL trap, keep the latest row per key, and normalize messy text before grouping.",
  },
  "sql-dates": {
    name: "SQL date arithmetic and calendar reports",
    summary: "Shift and format dates with date() and strftime(), generate a calendar with a recursive CTE, and report quiet days as zero.",
  },
  "sql-history": {
    name: "SQL effective-dated history",
    summary: "Join each event to the version in effect at that time and record changes without overwriting the past.",
  },
  "js-iterators": {
    name: "JavaScript iterators and generators",
    summary: "Write lazy generator pipelines, stop early without reading extra input, and page through async sources with for await.",
  },
  "js-regex": {
    name: "JavaScript regular expressions",
    summary: "Anchor patterns, read named groups, and avoid the shared lastIndex of global and sticky regexes.",
  },
  "js-history": {
    name: "Undo and redo history",
    summary: "Keep applied and undone actions on two stacks, clear redo on a new action, and merge small edits into one step.",
  },
  "go-http": {
    name: "HTTP messages in Go",
    summary: "Build requests, choose methods, manage headers and inspect response status.",
  },
  "go-json": {
    name: "Go JSON encoding",
    summary: "Convert between wire data and typed Go values and detect malformed responses.",
  },
  "go-urls": {
    name: "Names and URLs in Go",
    summary: "Resolve hostnames, inspect URLs and encode paths and query parameters.",
  },
  "go-client": {
    name: "Go HTTP clients",
    summary: "Handle transport failures, release response bodies and test clients with local fixtures.",
  },
  "http-cli": {
    name: "HTTP from the shell",
    summary: "Send requests with curl and inspect JSON responses with jq.",
  },
  "go-repl": {
    name: "Interactive Go programs",
    summary: "Read commands from a stream, interpret arguments and write results until exit or end of input.",
  },
  "go-cache": {
    name: "Caching in Go",
    summary: "Store responses by key, expire stale data and protect shared state.",
  },
  "go-guide": {
    name: "Field guide state",
    summary: "Connect page navigation, data retrieval, specimen details and a persistent in-session journal.",
  },
  "go-values": {
    name: "Go values and control flow",
    summary: "Read typed values, format messages and choose a branch at the right boundary.",
  },
  "go-functions": {
    name: "Go functions and errors",
    summary: "Define function signatures, unpack several results and handle errors before using values.",
  },
  "go-structs": {
    name: "Go structs and methods",
    summary: "Group related fields, attach behavior to values and use interfaces to accept different implementations.",
  },
  "go-collections": {
    name: "Go loops, slices and maps",
    summary: "Process a stream in order, build a new slice and separate missing keys from zero readings.",
  },
  "go-pointers": {
    name: "Go pointers",
    summary: "Distinguish copies from shared state, check for nil and update a value through a pointer.",
  },
  "go-packages": {
    name: "Go packages and imports",
    summary: "Follow a module path, import a package with an alias and call exported functions.",
  },
  "go-states": {
    name: "Go named constants",
    summary: "Represent states and flags with typed constants, iota and guarded transitions.",
  },
  "go-channels": {
    name: "Go channels",
    summary: "Send and receive values, detect closure and finish a pipeline without leaving a blocked sender.",
  },
  "go-sync": {
    name: "Go synchronization",
    summary: "Protect shared state with mutexes and wait for concurrent work to finish.",
  },
  "go-generics": {
    name: "Go type parameters",
    summary: "Write reusable functions over slices and constrain keys to comparable values.",
  },
  "c-values": {
    name: "C types and arithmetic",
    summary: "Read formatted output and choose the correct numeric types for whole and fractional measurements.",
  },
  "c-control": {
    name: "C control flow",
    summary: "Compose functions with early returns, loops and careful boundary conditions.",
  },
  "c-arrays": {
    name: "C arrays and strings",
    summary: "Use explicit lengths, stay within capacity and leave space for a string terminator.",
  },
  "c-records": {
    name: "C structs and pointers",
    summary: "Distinguish a copy of a record from its address and update the caller’s data safely.",
  },
  "c-bits": {
    name: "C enumerations and flags",
    summary: "Model distinct states with an enum and use bit masks to read and change independent settings.",
  },
  "c-heap": {
    name: "Dynamic allocation",
    summary: "Allocate enough bytes for a value, check allocation failures and resize buffers safely.",
  },
  "c-ownership": {
    name: "Memory ownership",
    summary: "Separate owned and borrowed data, transfer ownership and release every owned allocation exactly once.",
  },
  "c-objects": {
    name: "Runtime objects",
    summary: "Construct tagged values, maintain a collection and release owned storage while preserving borrowed children.",
  },
  "c-arenas": {
    name: "Arena allocation",
    summary: "Reserve aligned storage from a shared buffer and reset a group of allocations together.",
  },
  "c-references": {
    name: "Reference counting",
    summary: "Share an object across owners, replace references and destroy a chain when its last owner leaves.",
  },
  "c-tracing": {
    name: "Tracing collection",
    summary: "Walk from live roots, stop at visited objects and reclaim unreachable cycles.",
  },
  "python-cli": {
    name: "Python command-line tools",
    summary: "Accept file paths as arguments and communicate through output, diagnostics and exit codes.",
  },
  "python-text": {
    name: "Python text analysis",
    summary: "Read UTF-8 documents, count words and letters and rank results with predictable tie breaking.",
  },
  "python-canvas": {
    name: "Drawing with Tkinter",
    summary: "Turn cell coordinates into lines and display a working maze in a desktop canvas.",
  },
  "python-maze": {
    name: "Maze generation and solving",
    summary: "Carve a connected maze using a seeded search, then backtrack through passages to find the exit.",
  },
  "python-html": {
    name: "HTML rendering",
    summary: "Model HTML as a tree, escape text and attributes and render children recursively.",
  },
  "python-markdown": {
    name: "Markdown parsing",
    summary: "Identify blocks and inline spans and turn them into structured document nodes.",
  },
  "python-publish": {
    name: "Static site generation",
    summary: "Build nested pages from a template, preserve assets and check the published output.",
  },
  "python-pygame": {
    name: "Pygame surfaces and controls",
    summary: "Draw on a surface, read held keys, handle events and present frames on a clock.",
  },
  "python-motion": {
    name: "Game movement and collisions",
    summary: "Move objects with elapsed time, bound a player and detect contact between moving objects.",
  },
  "python-game": {
    name: "Game state",
    summary: "Spawn objects, resolve encounters, update scoring and manage the end of a run.",
  },
  "data-intake": {
    name: "Record formats",
    summary: "Read, convert and validate dates, CSV fields, JSON documents and Parquet columns.",
  },
  "data-frames": {
    name: "Pandas tables",
    summary: "Inspect labeled Series and DataFrames, select rows and calculate columns.",
  },
  "data-quality": {
    name: "Cleaning and integration",
    summary: "Repair invalid values, deduplicate records and validate joins without losing unmatched rows.",
  },
  "data-models": {
    name: "Analytical models",
    summary: "Define the meaning of a row, aggregate measures and pivot summaries.",
  },
  "data-events": {
    name: "Event analysis",
    summary: "Sequence events and measure conversion, return visits and changes over time.",
  },
  "data-polars": {
    name: "Polars expressions",
    summary: "Build and run column expressions and lazy queries with Polars.",
  },
  interviewing: {
    name: "Showing your work",
    summary: "Present a project, choose a technique without being told which, and explain a decision and its trade-off.",
  },
  "agent-briefs": {
    name: "Briefing agents",
    summary: "Decide what to hand to a coding agent, then state the goal, the limits and a check that proves it's done.",
  },
  "agent-context": {
    name: "Agent context",
    summary: "Give an agent the files and project notes it needs, and keep stale or irrelevant material out.",
  },
  "agent-verification": {
    name: "Checking agent work",
    summary: "Test what an agent claims, reproduce faults first and catch tests that were weakened to pass.",
  },
  "agent-review": {
    name: "Reviewing agent changes",
    summary: "Read a diff for scope, wrong assumptions and invented APIs, then give feedback or start over.",
  },
  "agent-workflow": {
    name: "Running an agent workflow",
    summary: "Split and isolate work, limit what agents may do, and improve the process from measured results.",
  },
} as const;

export type SkillId = keyof typeof SKILLS;

export function isSkillId(value: string): value is SkillId {
  return Object.hasOwn(SKILLS, value);
}
