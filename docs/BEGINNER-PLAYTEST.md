# Beginner playtest kit

One live session of about 75 minutes with one beginner, plus a 20-minute follow-up a week later. Use the [playtest protocol](LEARNING.md#playtest-protocol) to see whether someone can solve and explain an unfamiliar problem after playing.

This kit is for a first session. For ongoing weekly check-ins with friends, use [plans/07-friend-playtests.md](plans/07-friend-playtests.md). Both logs go in the same place.

Three to five people will show you confusing steps and repeated obstacles. They can't prove that the game causes learning. Don't report the results as if they do.

## Before the session

**Privacy.** Keep filled sheets, notes and backup files in `~/Documents/outpost-playtests/`, never in the repo. Give each person an ID (P1, P2, ...) and keep the key between IDs and names somewhere else. Don't record names, emails, ages or screens.

**Consent.** Tell them out loud: you're testing the game, not them. They can stop at any time. You'll write notes without their name. If they don't agree, don't run the session.

**Machine.** Use your laptop so setup doesn't eat into play time.

1. Start the game: `npm run dev` (http://localhost:5173) or your self-hosted copy. Act I has no terminal missions, so `npm run vm` isn't needed.
2. Have Python 3 ready for the transfer task: IDLE, or a plain editor and a terminal running `python3`. Check that it runs `print(1 + 1)`.
3. Print or open the [observation sheet](#observation-sheet).

## Fresh save, without touching your own

Progress is stored per browser profile and per site address (`localStorage`, key `outpost.save`). Avoid **Erase all progress**. A new browser profile gives a clean save and leaves yours alone.

1. In your normal profile, open **Progress → Download a backup** first, just in case.
2. Create a separate browser profile named "Outpost playtest". A private window works too, but its save disappears when the window closes.
3. Open the game address in that profile. You should see **Choose your path**. If you see the control room instead, the profile already has a save. Stop and use a different profile.
4. Don't add `?debug=1` to the address. It unlocks every mission.
5. Never use **Restore from a backup** or clear site data in your normal profile during playtests. The onboarding screen also has a restore option, so leave it alone.

After the session, ask whether they want to keep playing. If they do, use **Progress → Download a backup** in the playtest profile and give them the file. Then delete the playtest profile, or clear site data for the game address in that profile only.

## In-game setup (participant does it)

Hand over the laptop after step 3 above. They make every choice. You write down what they chose.

1. **Choose your path:** Python. This is the only thing you may tell them, because the job-ready route is Python.
2. **How much have you coded?** Let them pick. Note the answer and whether they opened the optional three-question check.
3. **Meet your engineer:** keep the default callsign, so no real name ends up in the save.
4. **Start the first mission.** A tour opens automatically. Let them read it or press **Skip tour**. Don't explain it.
5. Leave the defaults alone: Support on Adaptive, **No help** off, **Follow the route** on.

## Facilitator script

Read these lines as written. Don't add encouragement or explanation.

> **Start.** "Thanks for helping. I'm here to find out where the game could teach more clearly. If something is confusing, that's a problem with the game, and it's exactly what I need to find. Please think out loud as you go. I'll mostly stay quiet and take notes. You can use anything the game offers, including hints. Play the way you would at home. We'll stop after about 45 minutes."

> **When they go quiet for 30 seconds or more:** "What are you thinking right now?"

> **When they ask you for help:** "What would you do if I weren't here?" If they're stuck for 5 minutes with no progress, say: "Feel free to use anything in the game." Still no progress after 3 more minutes: "Let's move on," and log a **rescue**.

> **When they ask if they did it right:** "What does the game tell you?"

> **At 45 minutes:** "Let's stop the game here. Finish the line you're typing."

Don't touch the keyboard or mouse. Don't point at the screen.

## Session timeline

| Minutes | What |
|---|---|
| 0–5 | Consent, script opening, setup choices |
| 5–50 | Play Act I from the first mission. Fill in the mission log |
| 50–65 | Transfer task outside the game |
| 65–75 | Questions |

## Transfer task

The problem is new and the setting has nothing to do with the game. They work in plain Python, outside Outpost, for up to 15 minutes. Allow docs.python.org. If they use search or AI, let them, and note it.

Pick the **tier** from the last group of Act I missions they **finished**. If they didn't reach any tier, skip the task and note why.

| Tier | Finished up to | Uses |
|---|---|---|
| A | Charge the cells | functions, arithmetic |
| B | Route the power | `if` / `elif` / `else` |
| C | Build the manifest | `for` loops over a list, counting |

None of these problems appears in a mission or maintenance call. Keep them that way, and don't add them to the game.

Hand them only the task text. Keep the checks for yourself.

**Tier A**

> Write a function `slices_left(pizzas, people, slices_each)`. Each pizza has 8 slices. Return how many slices are left after everyone eats `slices_each` slices.
>
> `slices_left(3, 5, 4)` returns `4`.

Checks: `slices_left(3, 5, 4) == 4`, `slices_left(1, 2, 4) == 0`, `slices_left(2, 0, 3) == 16`.

**Tier B**

> Write a function `ticket_price(age)`. Children under 5 go free. Ages 5 to 12 pay 7. Everyone 13 and over pays 12.
>
> `ticket_price(8)` returns `7`.

Checks: `ticket_price(8) == 7`, `ticket_price(4) == 0`, `ticket_price(5) == 7`, `ticket_price(12) == 7`, `ticket_price(13) == 12`, `ticket_price(40) == 12`.

**Tier C**

> Write a function `passing_average(scores)`. Return the average of the scores that are 50 or more. If no score is 50 or more, return 0.
>
> `passing_average([40, 60, 80])` returns `70.0`.

Checks: `passing_average([40, 60, 80]) == 70`, `passing_average([50, 49]) == 50`, `passing_average([10, 20]) == 0`, `passing_average([]) == 0`.

### Prompt ladder

Outside the game there are no hints, so you're the hint system. Go up one step only when they've made no progress for 3 minutes. Record the highest step used.

0. Nothing said.
1. "Tell me in your own words what the function should do."
2. "Try one of the examples by hand. What should come out?"
3. "Was there a mission that did something like this?"
4. Name the tool: "This needs a function that returns a value", "This needs an `if`" or "This needs a loop that keeps a total and a count."

### Rubric

| | 2 | 1 | 0 |
|---|---|---|---|
| **Works** | Passes every check | Passes the example, fails an edge check | Doesn't run or fails the example |
| **Support** | Step 0 | Step 1–2 | Step 3–4, or a solution copied from search or AI |
| **Explains** | Says in two sentences what the code does and why the edge case comes out right | Describes the code line by line but not why | Can't explain |

Record the time taken and the number of times they ran the code. Note any misconception in their own words, such as "thought `print` returns the value" or "used `<` where it needed `<=`".

Ask for the explanation after they finish: "Explain to me in two sentences how your function works. What does it do with [the edge check they're most likely to miss]?"

## Questions after play

Ask in this order. Open questions come first.

1. "Walk me through what you did today."
2. "Was there a moment you didn't know what to try next? What did you do?"
3. **Pacing.** "Were there parts that went too fast? Parts that dragged?" Ask them to name the mission.
4. **Repetition.** "Did any mission feel like one you'd already done? Was that useful or boring?"
5. **Support.** "When you used a hint or the lesson, did it help? Was there a time you wanted help but didn't take it? Why?"
6. "Did the difficulty feel worth it, or just frustrating?"
7. "Would you play again at home this week? What would stop you?"

If they mention the no-help label or the hint lock, ask: "Did that make you less willing to ask for help?" Don't bring it up yourself, because they won't see No help unless they turn it on.

## One-week follow-up

Book it for 6 to 8 days after the session. Allow 20 minutes. Use the same tier as the first transfer task, even if they've played further since. Use the same prompt ladder and rubric. Don't show them their first task again.

**Tier A:** `seats_free(buses, seats_per_bus, riders)`. Each bus has `seats_per_bus` seats. Return how many seats are empty after all `riders` sit down. Checks: `seats_free(2, 40, 65) == 15`, `seats_free(1, 30, 30) == 0`, `seats_free(3, 10, 0) == 30`.

**Tier B:** `shipping_cost(weight_kg)`. Up to and including 1 kg costs 5. Over 1 kg and up to and including 5 kg costs 9. Over 5 kg costs 15. Checks: `shipping_cost(0.5) == 5`, `shipping_cost(1) == 5`, `shipping_cost(1.5) == 9`, `shipping_cost(5) == 9`, `shipping_cost(5.1) == 15`.

**Tier C:** `count_between(temps, low, high)`. Return how many temperatures are at least `low` and at most `high`. Checks: `count_between([3, 10, 15, 22], 10, 20) == 2`, `count_between([10, 20], 10, 20) == 2`, `count_between([], 0, 5) == 0`.

Then ask:

1. "Did you play since last time? About how many times, and for how long?"
2. "What made you keep going, or stop?" If they stopped, ask which mission they last finished.
3. "Did anything from the game come back to you while doing this task?"

## Observation sheet

Copy one per participant into `~/Documents/outpost-playtests/`. Fill it in during the session.

```text
ID: P_    Session date: ____    Follow-up date: ____    Facilitator: ____
Outpost commit: ____ (git rev-parse --short HEAD)

SETUP
Experience answer: ____    Took placement check? Y / N    Suggested support: ____
Tour: read / skipped

MISSION LOG (one line per mission they opened)
Mission title | Min | Submits | Hints | Lesson opened? | Easier start? | Rescue? | Lost / bored? | Quote
_____________ | ___ | _______ | _____ | ______________ | _____________ | _______ | _____________ | _____

Last mission finished: ____
Moments they didn't know what to do next (time + what they did): ____

TRANSFER (session)               TRANSFER (follow-up)
Tier: A / B / C                  Tier: A / B / C
Minutes: __   Runs: __           Minutes: __   Runs: __
Works:    0 1 2                  Works:    0 1 2
Support:  0 1 2 (ladder step _)  Support:  0 1 2 (ladder step _)
Explains: 0 1 2                  Explains: 0 1 2
Used search / AI? Y / N          Used search / AI? Y / N
Misconceptions (their words):    Misconceptions (their words):

ANSWERS
Pacing: ____
Repetition: ____
Support / hints: ____
Difficulty worth it? ____
Played between sessions? ____   Why kept going / stopped: ____

CHANGES THIS SUGGESTS (mission + what to change)
____
```

Write down what you saw and what they said. Put your interpretation under "Changes this suggests", not in the log.

## Deciding what to fix

Wait until everyone has done both sessions. Then go through the sheets together.

1. List every mission marked lost, bored, rescue, or 2+ hints. Also list each transfer misconception.
2. Count how many participants hit each one.
   - **2 or more participants:** fix it.
   - **1 participant:** note it and watch for it in the next round. If it's a broken check, a wrong example or an unclear instruction, fix it anyway.
3. Look up each fix in the signal table in [plans/07-friend-playtests.md](plans/07-friend-playtests.md#what-each-answer-should-change). It maps signals such as "lost at the same mission" and "passes in game, fails transfer" to the plan that owns the change.
4. Treat the transfer results as the main result. If most participants passed in the game but scored 0 on **Works** or **Support** in the follow-up, fix starters, hints and practice before adding content. If most did well, report it as "these people solved this task", and nothing more.
5. Pick at most three changes. Write each as a task in the plan that owns it, with no names. Record the commit you tested, so the next round tests the changed version.
