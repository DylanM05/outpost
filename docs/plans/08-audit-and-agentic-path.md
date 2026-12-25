# Audit follow-up and the agentic path

Written 22 December 2026, after a review of all 919 campaign missions and 337 maintenance calls.
It follows the global rules in [README.md](README.md): no locked progress, 30-minute sessions, no backend, no AI calls.

## Job-ready route changes

The review found a sound order with gaps in everyday work. Each gap gets the smallest mission that closes it.

| Gap | Where it goes |
| --- | --- |
| Lists of records, and splitting one job into functions | Act I, before the assessment |
| Moving and deleting files | Act III |
| Writing a file from Python | Lab I |
| Acting on review comments, a conflict with an updated `main`, revert and stash | Act IV. Revert and stash move from Tools II |
| Virtual environments, `@property`, dataclasses with type hints, fixtures and parametrize | Act V |
| Choosing a technique without being told which | Act VI |
| A real request to a real server, and waiting between retries | Act VII |
| Enough SQL for a junior screen | SQL I joins the route after Act VII, with two new missions |
| A web service someone else wrote | **Job II, The supply desk** (`act53`), after SQL I |
| Writing a CI workflow, and an outage with no signposts | Act VIII |
| Talking about your work and passing a screen | **The hiring desk** (`act54`), after The open field |

SQL I sits in another track, so the route no longer follows `regions.ts` order there. The briefing pager follows the route's own order.

## The agentic path

Track id `agents`, name **Agentic work**. It teaches the learner's side of working with a coding agent: deciding what to hand over,
briefing, choosing context, setting limits, checking claims, reviewing diffs, splitting work and improving the workflow from evidence.
Act XV teaches how to build an agent loop, tool validation and evals. This path uses those ideas and doesn't rebuild them.

It opens from day one like every path, but it needs Python functions, the terminal, Git and pytest. The path says so everywhere it's
offered, and the route recommends it as a side trip after Job I.

### The practice agent

Outpost has no model to call, so the terminal missions use `agent`, a scripted stand-in. The first mission says plainly that it's scripted.
It reads a brief with fixed headings and edits a real Git repository. What it does depends on the brief in ways that match how real coding
agents tend to behave:

- Without a check it can run, it makes the obvious first attempt and reports success.
- With a check command under `Done when`, it runs the command, reads the failure and tries again.
- Without limits, it also changes files nobody asked about.
- With project notes, it follows the commands and conventions in them, including wrong ones.

It never calls the network. Its answers are the same every time, so checks can grade the learner's work and not the agent's luck.

### Regions

| Region | Name | Teaches |
| --- | --- | --- |
| `act55` Agents I | The briefing room | The loop, your role, briefs, checks, limits, context and project notes |
| `act56` Agents II | The proving ground | Testing claims, reading diffs, weakened tests, invented APIs, feedback and starting over |
| `act57` Agents III | The control room | Splitting work, worktrees, permissions, untrusted text, measuring and improving the workflow |
| `act58` Field work | Beyond the ridge | Optional. Planning and judging one run of the learner's own agent on their own project |

Field work was added on 23 December 2026. Outpost makes no AI calls and can't see the learner's project, so it only checks that their
record is complete and agrees with itself. It earns no skill evidence, and nothing depends on it.

Tools and product features change quickly. Missions teach practices that hold across tools, and name a product only as an example.

## Keeping it current

The lessons were checked against published guidance on 23 December 2026. [AGENTIC-SOURCES.md](../AGENTIC-SOURCES.md) lists each source, what the
lessons take from it and which claims carry a date. That check added four missions: a plan before code (`agree-the-plan`), a second reviewer
(`weigh-a-second-review`), unattended runs (`leave-it-running`) and where a rule belongs (`put-the-rule-where-it-holds`). The practice agent
gained `agent plan`.

## Older saves

Inserting missions between existing ones locked work that returning learners could already open. `CATALOG_VERSION` in
`src/content/route.ts` marks which arrangement a save has seen. The first time an older save loads, `parseSave` works out which moved
missions the old order had opened and stores them in `keptOpen`. New saves follow the current order. Raise the version and add a table
whenever a mission is inserted or moved, and check it with `tests/old-saves.test.ts`.
