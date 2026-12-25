# Learning strategy

Outpost should help learners solve unfamiliar problems with documentation available, then explain and maintain their solutions. Completing content and developing that capability are related but different outcomes.

## Evidence and design choices

Retrieval practice and spacing are the basis for maintenance calls. Roediger and Karpicke's experiments found benefits of retrieval for delayed retention of prose material. Cepeda and colleagues found that useful spacing depends on the intended retention interval. These findings motivate the design; neither establishes that Outpost's exact schedule improves programming ability.

Sources:
- Roediger & Karpicke (2006), [Test-Enhanced Learning](https://doi.org/10.1111/j.1467-9280.2006.01693.x).
- Cepeda et al. (2008), [Spacing Effects in Learning: A Temporal Ridgeline of Optimal Retention](https://escholarship.org/uc/item/0kp5q19x).

The intervals and thresholds below are product hypotheses to test with learners. Do not describe them as a scientifically optimal algorithm or a mastery guarantee.

## Implemented: maintenance calls

Outpost has **988 campaign missions across 58 regions** in seven independent tracks. Python & Systems has 694 missions, Go has 77, C has 53, SQL & Databases has 48, JavaScript has 44, TypeScript has 36 and Agentic work has 36. The last two agentic missions are an optional exercise with the learner's own agent. Learners judge it themselves, and it earns no skill evidence. There are 370 maintenance tasks for 122 skills. The 337 browser tasks cover 78 Python, 12 JavaScript, 12 SQL and 9 TypeScript skills. The 33 terminal tasks cover 11 skills: pipelines, permissions, reading files, running programs, modules, testing, commits, branches, remotes, Git history and undoing changes. Each terminal pool has three variants. Returning to an unfinished call restores its files. A new round starts with a fresh workspace, even when a variant repeats. A prerequisite mission unlocks each pool so calls do not require concepts the player has not encountered.

The first call becomes due one day after the prerequisite's first completion. Old saves use their original completion timestamps. Passing the capstone can unlock calls through restored prerequisites, but those automatic restorations do not themselves count as skill evidence.

Calls appear in a separate queue, oldest due first, without naming the target concept in the problem. They use fixed Challenge support, an empty editor for creation tasks, and existing code for debugging/modification tasks. They do not show the teaching lesson. Documentation and Run remain available. Hints are available immediately and never remove earlier achievements.

After completion:
- A pass with no hints and at most two submissions advances the next gap to 3, then 7, then 21 days. Further clean successes keep the gap at 21 days.
- A hinted pass or a pass after three or more submissions resets the next gap to one day and clears the independent baseline for the next retention assessment.
- Each completed call advances to the next task for that skill. The rotation starts over after three tasks, or four for dictionaries, asynchronous JavaScript, SQL joins, and TypeScript narrowing. The saved task ID determines where to resume when a pool grows.
- Failed or abandoned attempts stay available, with drafts, hints and attempt counts preserved. They are not silently marked complete.
- Dates are measured from actual completion. Returning late does not create a backlog of missed repetitions.
- The global support choice does not change review difficulty; a player can request hints or return to teaching missions instead.

Run is formative feedback and is not counted as Submit. Consequently, independent evidence here means no recorded hints and few submissions, not a closed-book exam or proof that no external solution was used. The game uses the device clock and local saves, and is not a credentialing system.

## Implemented: adaptive support

Heavy scaffolding helps beginners but slows down learners who are past it (the expertise-reversal effect), so support fades per skill instead of staying at one global level.

- Onboarding sets the starting level for every skill.
- A **clean solve** (no hints, at most two submissions) gives the next mission for each of its skills one level less support: Guided, then Standard, then Challenge.
- A **struggle** (two or more hints, or four or more submissions before passing) gives the next mission one level more support. Anything in between leaves the level alone.
- Each distinct code mission can reduce support once. Repeating the same solve cannot move a learner straight from Guided to Challenge. Inspections and predictions never reduce support. Only skills used in the learner’s own code can move support. Support is about how much code you're given to write, and tracing a program cleanly in a predict mission says little about writing one. Terminal missions have no starter code, so they don't move it either. A terminal repair completed without hints demonstrates the skill at any support setting, including on existing saves.
- The briefing opens on **Objective** at every support level. For regular missions, **Lesson** is always available. Guided players also see a **Read lesson** shortcut under the objective. Standard players see it until they restore the mission. Assessments use **Reference** instead of **Lesson**. Maintenance calls have only **Objective** and **Hints**.
- A mission with several skills uses the most supportive of their levels, so it's never harder to start than its least-practiced part. A mission's own completions don't count toward its level, so a replay starts where the original did.
- Missions restored by passing the final mission don't count either way.
- The briefing says when and why the level moved ("You solved Restore power without help, so this mission gives you less to start from"). The Skills panel shows which skills have moved.
- After three failed submissions, a mission offers a more complete starting point for that mission only. Switching replaces the player's code, and undo in the editor brings it back. A switched mission still records the level it was finished at, so a Guided finish counts as practice.
- The Support menu defaults to Adaptive. Choosing a fixed level overrides adaptation for every mission, and choosing Adaptive again returns to the per-skill levels.

The thresholds are guesses to tune in playtesting. A typo or one failed test never moves the level: it takes a whole mission's outcome.

## Feedback on retries

The first failed submission shows the usual results. The second points to a visible discrepancy. The third offers a way to trace it. Running a program does not advance this count. Hidden tests stay private. On a fourth unsuccessful submission, the Objective tab offers a short, optional practice question when one matches the language and skill. It explains each answer and returns the learner to the same draft. It awards no XP and changes no saved evidence. No-help mode and blind replays omit these prompts.

## No-help mode and blind replay

Turn on **No help** beside Support to practise with Challenge starters. Existing drafts stay in place, but a mission you'd already started with help doesn't count as a no-help pass until you reset its code (if you hadn't used hints or the solution) or replay it. Lessons start closed and you can open them at any time. Hints unlock after two submissions. Reference solutions, easier starters and diagnostic scans are unavailable. Turning the mode off brings back your support choices. Maintenance calls keep their usual rules.

**Show timer** counts time while the page is visible. It starts over when you switch missions or reload. There is no time limit.

After finishing a region's code and prediction missions, choose **Blind replay this region** in the briefing. You get fresh Challenge starters, including any code you need to repair. Earlier inspection verdicts and Explain it answers stay hidden until you pass each mission again. Terminal workspaces stay out of the replay. Closing the tab or restoring a backup resumes the run. **End replay** restores your previous drafts, hints, attempt counts, inspection verdicts and support choices, and discards replay drafts. Completed missions stay unlocked throughout.

**Skills** shows the latest no-help pass for each mission in the clean count, plus the last five replays. A clean pass takes at most two submissions with no hints or reference solution. Each replay counts only the first pass on each mission.

## Practice on the job-ready route

The job-ready route has 354 missions across 15 stops. Each stop ends with an independent mission and an optional **Explain it** question. The questions ask learners to reason about a decision in their work, such as which test catches a boundary error or what happens if a delivery is retried. Several practice checkpoints also ask learners to explain a choice before they reach the next assessment. A wrong choice or an explanation marked Partly or I missed it appears under **Explanations to revisit** in Skills. A correct retry clears the reminder unless the learner still marks their explanation incomplete. Skipping or missing a question has no effect on progress, evidence or support.

Terminal missions have no adaptive starters, so the main road introduces commands where learners use them. Act III includes creating a report directory and installing a Python command. Act IV includes a refused push, a review comment, a conflict with an updated `main`, stash and revert. Learners recover a single file and tag the repair before the shared history assessment. Tools I opens after Act III with 11 optional shell missions. Tools II opens after Act IV with 18 optional Git missions.

In Act II learners combine individual flight legs before planning a whole survey. Act VI changes an unlimited supply problem into one with finite stock before asking learners to optimize for cargo value.

Act VII builds one settlement bridge in three steps. Each step supplies a working reference version of the earlier work. Learners sync the catalog, serve authenticated orders and then independently handle signed deliveries that may arrive twice. In Act VIII they diagnose the outage before repairing the supplied service. Act IX adds live counts to a working v1 broker. Learners write regression tests for quiet hours across midnight, the end boundary and an emergency override. The final change request leaves the migration design and order of work to the learner. Its explanation asks them to weigh a duplicate alert against a lost one.

A save with an earlier assessment pass keeps its progress through the new practice missions. These restorations grant no independent skill evidence. An existing draft of an assessment stays accessible while the new practice remains available.

Act IX and The open field have different goals. In Act IX the learner changes a running service while preserving earlier behaviour. In The open field the learner chooses the project, works from a plan and releases a tagged commit. For the named briefs, Check first exercises a command and later checks the data across separate invocations. Submit varies the inputs. An original project keeps its own interface, so the learner checks its saved data manually.

SQL I sits in the SQL path and is also a stop on the road, after Act VII. Someone who chooses SQL first finishes SQL I before Continue takes them to the road. The hiring desk closes the road. Its screens never name the technique, and its take-home exercise leaves one question open for the learner to decide and write down.

## The agentic path

The path teaches the person's side of working with a coding agent. Its terminal missions use a scripted practice agent (`src/content/agent/agent.py`), and the first of them says so. The script reacts to the parts of a brief in ways that match common agent behaviour: without a check it stops at its first idea, without limits it changes other files, and it follows project notes even when they're wrong. Checks grade the learner's brief, review and final repository.

It can't show how much a real model varies from run to run, how it reads loose wording, or when it ignores a limit. The lessons say this, and the last mission suggests small jobs for practising with a real agent. The path has no maintenance calls yet.

## Keeping terminal work

Terminal files stay in this browser. **Download files** above the relay terminal saves a zip to your computer. It holds `~/project` with its Git history and tags when that folder exists, and your home folder otherwise. Caches and shell history are left out, and the zip can be up to 5 MB.

## Implemented: optional pre-submit confidence calibration

On Standard, Challenge, predict, assessment, and maintenance submissions, players see an optional three-choice toggle (`Unsure`, `Fairly sure`, `Certain`) beside Submit. Leaving it unset never blocks submitting, and clicking an active option clears it.

When a rating is chosen, the submission outcome (pass or fail) is recorded in `confidenceLog` alongside the rating. Once at least one rating exists, the Skills dialog displays a **Calibration** card showing pass rates per confidence level and a brief reflective note (for instance, flagging overconfidence when `Certain` submissions frequently fail, or underconfidence when `Unsure` submissions usually pass). Confidence is never used for unlocks, support changes, or skill evidence, and is framed strictly as a private self-check rather than a grade. Old saves without `confidenceLog` remain compatible.

## Skill evidence

- **Recognized** means the learner predicted output. For Reading code itself, an unaided prediction demonstrates the skill.
- **Practiced** includes inspection, guided code, hints, viewing the solution or a heavily retried maintenance attempt.
- **Demonstrated:** completed a related mission at Standard or Challenge without hints. Unaided terminal work qualifies at any support level. Maintenance additionally requires at most two submissions.
- **Retained:** a clean maintenance success at least seven elapsed days after earlier independent evidence. A supported maintenance result clears that baseline; later independent evidence establishes a new one.

Retained records a historical achievement. It does not expire or imply permanent mastery. Calls continue after retention is recorded. A project earns evidence for the work the learner does. Writing the three stats queries in the supplied broker demonstrates SQL. The supplied routing and authentication earn no credit.

Campaign restoration never depends on waiting days for a review. The earlier proposal to require every skill to be retained before game completion would create a calendar gate and currently cannot work for skills without review pools. Keep world completion and learning evidence distinct. Design any eventual graduation requirement around a broader independent project and delayed transfer assessment, informed by playtesting.

## Next changes, in order

1. Playtest the review loop and adaptive support, and expand review coverage based on observed gaps. Add variants before repeated exposure becomes answer memorization.
2. Strengthen the read → modify → make progression. This release includes two maintenance tasks with existing code; the campaign still needs a deliberate modification stage for each major concept.
3. Evaluate pre-submit confidence calibration during playtests to ensure the optional toggle stays unobtrusive and helpful.
4. Validate transfer before expanding into a local development environment.

## Playtest protocol

Use the [beginner playtest kit](BEGINNER-PLAYTEST.md) for the script, transfer problems, scoring rubric and observation sheet. Recruit three to five beginners or tutorial-dependent learners for an initial usability study. This sample can reveal confusing instructions and recurring obstacles, but cannot establish causal learning gains.

Observe a teaching sequence, then offer an unfamiliar application problem. Record whether it was solved, hints and submissions used, misconceptions, and whether the learner can explain the result. Invite them back about a week later with a new problem assessing the same skill. Do not reuse a reviewed task as the only outcome measure.

Ask whether they knew what to try next and whether the difficulty felt productive. Check that the no-hints label does not discourage help seeking. Use findings to revise tasks, scaffolding, and scheduling. Completion rate, minutes played, and streaks are insufficient outcome measures on their own.
