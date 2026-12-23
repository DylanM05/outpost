# Sources for the Agentic work path

Checked on **23 December 2026**. Check again in **March 2027**, and whenever a major coding agent changes how it asks for permission,
reads project notes or runs unattended.

The lessons teach habits that several independent sources agree on. Product names, commands and settings appear only as examples.

## Guidance

| Source | Date | What the lessons take from it |
| --- | --- | --- |
| [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices), Anthropic | Read 23 Dec 2026 | Checks the agent can run, evidence, short notes, read against enforced rules, two corrections and then a fresh start, five questions before an unattended run |
| [Rethinking Claude Code best practices](https://claude.dev/blog/rethinking-claude-code-best-practices/), Lydia Hallie | 16 Dec 2026 | Layers of approval, deny rules for what can't be undone, sandbox, old instructions that hold new models back |
| [Codex best practices](https://learn.chatgpt.com/guides/best-practices), OpenAI | Read 23 Dec 2026 | Goal, context, constraints and done-when; plan first; skills for repeated work |
| [Rethinking skills and prompts for GPT-6 Astra](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra), OpenAI | 11 Sep 2026 | Define completion first, load guidance only when it's needed, prune old rules |
| [Agent pull requests are everywhere](https://blog.github.com/ai-and-ml/generative-ai/agent-pull-requests-are-everywhere-heres-how-to-review-them/), GitHub | 7 May 2026 | Weakened checks block a merge, review your own agent's work first |
| [Agentic Engineering Patterns](https://simonwillison.net/guides/agentic-engineering-patterns/), Simon Willison | From 23 Feb 2026 | Test first, run the program for real, never hand others code you haven't read |
| [Agentic code review](https://addyosmani.com/blog/agentic-code-review/), Addy Osmani | 15 Jun 2026 | Review is the bottleneck, a reviewer's findings are signals and not verdicts |
| [Agents Rule of Two](https://ai.meta.com/blog/practical-ai-agent-security/), Meta | 31 Oct 2025 | At most two of untrusted text, private access, and changing or sending |
| [The lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/), Simon Willison | 16 Jun 2025 | The three things a leak needs. Read through search summaries only |

## Figures quoted in lessons

| Lesson | Claim | Source and limits |
| --- | --- | --- |
| `choose-who-does-it` | 50% against 67% on a quiz, 52 engineers | [Anthropic, 29 Jan 2026](https://www.anthropic.com/research/AI-assistance-coding-skills). Small, one library, a chat assistant and not an agent. The usage patterns had 2 to 7 people each and show no cause |
| `write-it-down-once` | Notes cost up to about a fifth more, with no significant gain in jobs solved | [Gloaguen et al., version 3](https://arxiv.org/html/2602.11988v3). Python only, one run for each task. Human-written notes beat generated ones (p = 0.038) |
| `gate-the-agent-command` | People caught about 14% of planted commands, a classifier 89% | Anthropic, August 2026, reported in the post above. The vendor ran it, and planted commands don't show how often real ones appear |

## Where sources disagree

- **Reminders to run tests.** OpenAI says its newest model tests without being told, and reminders can cause extra runs. Anthropic still calls the check command
  the most useful line in the notes. The lessons ask for a check that decides when the job is done, which both support.
- **Fresh sessions.** Larger context windows and automatic summaries make running out of room rare. Both vendors still advise one session for each piece of work.
- **People approving changes.** Anthropic merges some small changes with no human review. The lessons keep a person on every merge, because learners don't have the
  checks that make that safe.

## Not covered

Cloud agents, schedules, connecting outside tools (MCP) and teams of agents. They change fast and can't be practised offline, so the lessons name the habit
(limits, least access, someone who signs off) and leave the setup to each tool's documentation.
