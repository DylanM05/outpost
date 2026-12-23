# Curriculum coverage

The [public Boot.dev catalog](https://www.boot.dev/courses) listed 53 courses and projects on 17 December 2026. Each row links to the corresponding syllabus. Outpost uses its own setting, explanations, examples and checks.

The middle column identifies existing related missions. A dash means the corresponding sequence has yet to ship. Similar topics in another language do not establish coverage. Keep a row open until the chapter outcomes have playable exercises in the requested language or tool, the project is usable end to end where applicable, and its checks have been verified. Compare learning outcomes rather than lesson counts.

| Course or project | Related Outpost work | Remaining work |
| --- | --- | --- |
| [Python basics](https://www.boot.dev/courses/learn-python-beginners) | Acts 1–2 | Verify each chapter against the introductory missions |
| [Shell and Linux](https://www.boot.dev/courses/learn-linux) | Act 3, Tools I | The main road covers terminal, files, logs, scripts and basic security. Tools I adds advanced shell workflows and permissions |
| [Git foundations](https://www.boot.dev/courses/learn-git) | Act 4 | Verify the beginner sequence in a fresh repository |
| [Advanced Git](https://www.boot.dev/courses/learn-git-2) | Tools II, Act 4 | Tools II covers rebasing, conflict recovery, worktrees, history forensics and release depth. Act 4 covers conflict resolution, restoring a file from history, an annotated tag and recovery in a shared repository |
| [Python object design](https://www.boot.dev/courses/learn-object-oriented-programming-python) | Act 5 | Audit composition, inheritance and practice projects |
| [Functional Python](https://www.boot.dev/courses/learn-functional-programming-python) | Acts 2, 6 and 46 | All nine chapter topics have exercises. The wind farm adds streaming transformations, recursive folds, closures, currying, decorator factories, sum types and a sensor monitor. |
| [Algorithms and structures](https://www.boot.dev/courses/learn-data-structures-and-algorithms-python) | Acts 2 and 6 | Compare complexity and structure exercises chapter by chapter |
| [Advanced algorithms](https://www.boot.dev/courses/learn-data-structures-and-algorithms-python-2) | Act 6 | Check missing structures, graph problems and independent applications |
| [Relational queries](https://www.boot.dev/courses/learn-sql) | Acts 28–30 and 34 | Audit every SQL chapter and add missing query practice |
| [JavaScript](https://www.boot.dev/courses/learn-javascript) | Acts 25–27 and 35 | Verify core language chapters separately from framework exercises |
| [TypeScript](https://www.boot.dev/courses/learn-typescript) | Acts 31–33 | Audit advanced type features and project tooling |
| [Go](https://www.boot.dev/courses/learn-golang) | Acts 36–37 | Verify against the full chapter objectives and add local module tooling practice |
| [C](https://www.boot.dev/courses/learn-c) | Acts 38–39 and downloadable practice builds | Verify chapter outcomes and expand local debugging practice |
| [C memory management](https://www.boot.dev/courses/learn-memory-management-c) | Acts 39–40 cover ownership, runtime objects, arenas, reference counting and mark-and-sweep | Verify depth against the individual chapter objectives |
| [AI-assisted development](https://www.boot.dev/courses/learn-ai-coding) | Test design starts with [Prove the interlock](../src/content/act1/05e-prove-the-interlock.md) and [Prove the panel count](../src/content/act1/10e-prove-the-panel-count.md). Act II covers the [snow line](../src/content/act2/02e-prove-the-snow-line.md), [loading order](../src/content/act2/03e-prove-the-loading-order.md) and [duplicate check](../src/content/act2/06e-prove-the-duplicate-check.md) before pytest in Act V. Job I follows Act V and Job II follows SQL I. | Field jobs cover reading unfamiliar code, writing regression tests and adding small features. The Agentic work path (Acts 55–57) covers briefs, context, limits, verification, diff review, parallel work and permissions with a scripted practice agent. |
| [Python text analysis](https://www.boot.dev/courses/build-bookbot-python) | Act 41, The logbook | Setup, analysis and CLI report implemented. Tested with Pyodide and local Python 3. |
| [Python arcade project](https://www.boot.dev/courses/build-asteroids-python) | Act 44, The ice channel | Setup, surfaces, movement, collisions, scoring and a playable loop implemented. Tested the same inputs under Pyodide and desktop pygame-ce. |
| [Python agent project](https://www.boot.dev/courses/build-ai-agent-python) | Act 15 | Connect tools, validation, model responses and a complete task loop |
| [Python site builder](https://www.boot.dev/courses/build-static-site-generator-python) | Acts 13 and 43 | Recursive rendering, Markdown, templates, relative links, asset copying and local publication implemented. External hosting remains optional. |
| [Python maze project](https://www.boot.dev/courses/build-maze-solver-python) | Acts 2, 20 and 42 | Seeded generation, recursive search, stroke replay and a desktop Tkinter project implemented and tested. |
| [Python web clients](https://www.boot.dev/courses/learn-http-clients-python) | Act 7 | The settlement bridge stages paginated sync, authenticated orders and signed webhook retries |
| [Python crawler](https://www.boot.dev/courses/build-web-scraper-python) | Act 11 | Audit the crawler against a full command-line scraping project |
| [Go web clients](https://www.boot.dev/courses/learn-http-clients-golang) | Act 47, The coastal relay | All ten chapter topics have exercises, including DNS with an injected resolver, JSON, methods, URL encoding, HTTPS, errors and live curl and jq practice. The download uses a local HTTPS server. |
| [TypeScript web clients](https://www.boot.dev/courses/learn-http-clients-typescript) | Act 32 | Complete the transport, parsing and application sequence |
| [Go field guide CLI](https://www.boot.dev/courses/build-pokedex-cli-golang) | Act 48, The tide pools | Interactive Go command loop, time-based cache, site navigation, specimen lookup and a first-sighting journal implemented. Tested with WASI input and native Go over loopback HTTPS. |
| [TypeScript field guide CLI](https://www.boot.dev/courses/build-pokedex-cli-typescript) | — | Build the same project using typed asynchronous commands |
| [Go feed aggregator](https://www.boot.dev/courses/build-blog-aggregator-golang) | — | Persist feeds, subscriptions and posts with SQL and migrations |
| [TypeScript feed aggregator](https://www.boot.dev/courses/build-blog-aggregator-typescript) | — | Build a typed PostgreSQL-backed subscription service |
| [Go web servers](https://www.boot.dev/courses/learn-http-servers-golang) | — | Build handlers, persistence, authentication and an API |
| [TypeScript web servers](https://www.boot.dev/courses/learn-http-servers-typescript) | — | Build a typed Express and database service |
| [Go wire protocol](https://www.boot.dev/courses/learn-http-protocol-golang) | — | Parse and write HTTP messages, bodies and streamed responses in Go |
| [Go crawler](https://www.boot.dev/courses/build-web-scraper-golang) | — | Implement URL normalization, parsing and bounded crawling in Go |
| [TypeScript crawler](https://www.boot.dev/courses/build-web-scraper-typescript) | — | Implement and test a bounded asynchronous crawler |
| [Go messaging](https://www.boot.dev/courses/learn-pub-sub-rabbitmq-golang) | — | Practice RabbitMQ routing, acknowledgements, retries and consumers |
| [TypeScript messaging](https://www.boot.dev/courses/learn-pub-sub-rabbitmq-typescript) | — | Build typed RabbitMQ publishers and consumers |
| [Go delivery pipeline](https://www.boot.dev/courses/learn-ci-cd-github-docker-golang) | — | Test, build, package and deploy a Go service |
| [TypeScript delivery pipeline](https://www.boot.dev/courses/learn-ci-cd-github-docker-typescript) | — | Test, build, package and deploy a Node service |
| [Containers](https://www.boot.dev/courses/learn-docker) | Act 8 | Add hands-on builds, networks, volumes and Compose |
| [Kubernetes](https://www.boot.dev/courses/learn-kubernetes) | Act 12 | Add resource manifests, service discovery and rollout labs |
| [AWS](https://www.boot.dev/courses/learn-aws) | Act 22 | Verify service-by-service coverage and add practical configuration labs |
| [Go file delivery](https://www.boot.dev/courses/learn-file-servers-s3-cloudfront-golang) | — | Build a Go upload and caching service with S3 and CloudFront workflows |
| [TypeScript file delivery](https://www.boot.dev/courses/learn-file-servers-s3-cloudfront-typescript) | — | Build the typed upload and distribution workflows |
| [Go observability](https://www.boot.dev/courses/learn-logging-observability-golang) | — | Add structured logs, metrics, traces, dashboards and alerting |
| [Go cryptography](https://www.boot.dev/courses/learn-cryptography-golang) | — | Use standard libraries for defensive cryptography and key management |
| [Go web security](https://www.boot.dev/courses/learn-web-security-golang) | — | Practice defensive input handling, access control and regression tests |
| [TypeScript web security](https://www.boot.dev/courses/learn-web-security-typescript) | — | Build and verify secure application boundaries in TypeScript |
| [Retrieval and generation](https://www.boot.dev/courses/learn-retrieval-augmented-generation) | Act 15 | Implement search, ranking, evaluation and grounded answers end to end |
| [Pandas](https://www.boot.dev/courses/learn-pandas) | Act 45, The dispatch desk | Exercises cover the nine public chapter topics, from data formats and cleaning through joins, cohorts and lazy Polars queries. Includes a working Pandas CLI and PyArrow Parquet reads. |
| [Power BI](https://www.boot.dev/courses/learn-power-bi) | — | Build data models, measures, visual reports and refresh workflows |
| [First independent build](https://www.boot.dev/courses/build-personal-project-1) | The open field after Act IX covers choosing, planning, building, testing, reviewing and releasing a project | Covered |
| [Second independent build](https://www.boot.dev/courses/build-personal-project-2) | — | Add a second portfolio cycle with testing, release and feedback |
| [Capstone](https://www.boot.dev/courses/build-capstone-project) | Act 9 | Act 9 adds stats to a supplied broker and asks learners to [test quiet hours](../src/content/act9/03b-prove-quiet-hours.md) before a live migration. The open field covers the independent build. Demo review remains open |
| [Programming careers](https://www.boot.dev/courses/learn-job-search) | Act 54, The hiring desk | Project write-up, matching evidence to an advert, mixed screens and a take-home exercise. Applications and follow-up remain open |
