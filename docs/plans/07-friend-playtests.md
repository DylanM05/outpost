# Friend playtests: check-in guide

**Goal:** find out whether Outpost actually takes a beginner from zero to job-ready, using Dylan and two friends, with no analytics and no backend. Dylan asks; the game doesn't collect anything.

**Spec:** [README.md](README.md) (feature 7). This guide involves no code. Changes it triggers go through the other plans.

## Ground rules

- Keep each check-in to 10 minutes, by text or voice. Ask open questions first and leading ones last.
- Watch for these two words: **bored** (too easy, or too many steps for one idea) and **lost** (a jump that wasn't taught). Both are bugs in the curriculum, not in the learner.
- Ask about what they *did*, not what they think. "Show me the last mission you skipped" beats "Was it hard?"
- Log each answer the same day in `~/Documents/outpost-playtests/playtest-log.md`. This is **outside the repo**, because the repo is public on GitHub. Record date, who, where they are (act and mission id), quotes, and any change it suggests.
- Dylan plays too. As learner #1, he logs his own no-help pass rate weekly once plan 04 exists.

## Schedule

| When | What |
|---|---|
| Day 1–2 | **First-run check:** did they get past installing or opening it and the first mission without help? |
| Weekly (pick a fixed day) | **Regular check-in**, 10 minutes, questions below |
| At each region finale or independent mission | **Milestone check:** could they do it without hints? |
| One week after a finale | **Transfer check:** give them one small unfamiliar problem outside the game (see below) |
| Week 6 | **Review:** read the whole log and decide what to change |

## Questions

**Regular check-in** (ask in this order):
1. Where are you now? (act and mission title)
2. How many sessions did you play this week, and roughly how long each?
3. Was there a moment you felt lost? Which mission, and what did you do: hint, easier starter, gave up, or asked someone?
4. Was there a moment you felt bored or rushed? Which mission?
5. Did you use AI or search anything outside the game? For what? (No judgement. It tells us what the game didn't explain.)
6. What's one thing you can do now that you couldn't last week?

**Milestone check:**
1. Did you pass the independent mission? How many submissions, and did you open hints?
2. Could you explain your solution to me in two sentences? (Ask them to actually do it.)

**Transfer check:** one small problem in a plain editor or Python REPL, outside Outpost, 15 minutes max. Use a problem that needs only what they've finished. For example, after Act I: "Write a function that returns the longest word in a sentence." Note whether they solved it, how long it took and where they got stuck.

**If they stop playing:** "No pressure. What made you stop?" Then log the last mission they finished. Drop-off points are the most valuable data you'll get.

## What each answer should change

| Signal | Likely cause | Action |
|---|---|---|
| Lost at the same mission (2+ people, or once for Dylan) | A concept used before it was taught | Add a teaching step before it. Check the mission's Concept section against earlier missions |
| Lost on a new mission type (review/tests) | The format wasn't explained | Strengthen the type's first-appearance mission (plans 02/03) |
| Bored for 3+ missions in a row | Too many steps for one idea | Merge missions or move them to an optional side trip (plan 01) |
| Passes in game, fails the transfer check | Starters or hints doing too much | Push no-help mode and blind replays (plan 04). Add maintenance calls for that skill |
| Uses AI or search for the same thing repeatedly | A missing explanation | Add it to the Concept section or the docs panel |
| Stops after a long session | A mission too big for 30 minutes | Split it with checkpoints (README rule 2) |
| Can solve but can't explain | Pattern-matching, not understanding | Add an Explain-it prompt there (plan 05) |

## Week-6 review

Read the log and answer these:
1. Where did each person stop or slow down?
2. Which three changes would have helped the most people?
3. Did anyone pass a transfer check? If no one did, fix no-help mode and transfer practice before adding any new content.

Record the answers at the bottom of the log, and turn the top three changes into tasks in the relevant plan.

## Privacy

The log stays outside the repo, and friends are listed by initials only. Only the *changes* it leads to go into the repo, written without names.
