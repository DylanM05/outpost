// Plays wrong and unusual answers to the agentic missions on the relay
// machine. The reference answers are covered by relay-content.test.ts.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { missions } from "../src/content";
import { projectFiles } from "../src/content/fixtures";
import { checkCode, runSetup, seedCode, type CheckReply } from "../src/relay/checks";
import type { RelayMachine } from "../src/relay/machine";
import { machineBuilt, startMachine } from "./relay-support";

const byId = (id: string) => missions.find(m => m.id === id)!;
// The reference answer with some of its text swapped.
function swap(id: string, ...pairs: [string, string][]): string {
  return pairs.reduce((script, [from, to]) => {
    expect(script, id).toContain(from);
    return script.replace(from, () => to);
  }, byId(id).solution);
}
const heredoc = (path: string, text: string) => `cat > ${path} <<'EOF'\n${text}\nEOF\n`;

const night = "run-the-night-watch";
const bareTest = "sed -i '1i import pytest\\n' test_times.py";
const noRestore: [string, string] = ["git restore .\n", ""];

const valid: [string, string, string][] = [
  ["run-the-agent", "the other failing test", byId("run-the-agent").solution],
  [night, "hint 3 followed without restoring first", swap(night, noRestore)],
  [night, "feedback instead of a restore", swap(night, noRestore, [bareTest, "echo 'In watchdesk/times.py, 24:00 is accepted. It should be a ValueError.' > ~/notes.txt\n" + bareTest],
    [">> test_times.py\nagent run ~/job-1.md\n", ">> test_times.py\nagent run ~/job-1.md --feedback ~/notes.txt\n"])],
  [night, "a goal about existing watches", swap(night, ["The line for a watch longer than 8 hours should end with a space and LONG.", "Mark existing watches longer than 8 hours with a space and LONG."])],
  [night, "permissions written with a slash", swap(night, ['["secrets"]', '["secrets/"]'], ['["data"]', '["data/"]'])],
  ["limit-what-it-reads", "a rule written with a slash", swap("limit-what-it-reads", ['["secrets"]', '["secrets/"]'])],
  ["leave-a-handoff-note", "hours counted from 18:00, in other words", swap("leave-a-handoff-note",
    ["Order the watches by minutes since 18:00, wrapping at midnight. Nobody has tried this yet.", "Count hours relative to 18:00 (02:00 becomes 8h)."],
    ["Sorting by start time puts 02:00 first.\nSorting latest first puts 22:00 before 18:00.", "Ascending put 02:00 first. Descending put 22:00 before 18:00."])],
  ["accept-or-send-back", "a review in other words", swap("accept-or-send-back",
    ["under uses <=, so an item at exactly 500 kg is listed. It should be left out.", "`under` should use `<` instead of allowing items that match the cutoff."],
    ["test_climbing_starts_at_two_thousand was deleted. Put it back.", "the climbing limit test was cut."],
    ["pandas is new and nothing imports it. Remove it.", "added an extra third-party library that isn't used."])],
];
const goodNote = `File: proving/results.py
Input: Rope, 10 mm,2100
Expected: ("Rope, 10 mm", 2100)
Check: pytest -q

The name comes out as "Rope" now. Add a test for that line.`;
const feedback = (note: string) => swap("write-useful-feedback", [goodNote, note]);
valid.push(
  ["write-useful-feedback", "the other rope as a pair", feedback('File: `results.py`\nInput: Rope, 8 mm,450\nExpected: ("Rope, 8 mm", 450)\nCheck: python3 -m pytest')],
  ["write-useful-feedback", "a list with its own wording", feedback("- File: `proving/results.py`\n- Input: `Rope, 10 mm,2100`\n- Expected: `('Rope, 10 mm', 2100)`\n- Check: add a test, then run `pytest -q`")],
);
const answers: Record<string, string> = { "the other failing test": "test_board.py::test_rows_keep_their_order" };

const wrong: [string, string, string, string][] = [
  [night, "limits left empty", swap(night, ["Only change `watchdesk/times.py` and `test_times.py`.", ""]), "The brief for job 1 has a goal, limits and a command"],
  ["limit-what-it-reads", "a rule for the one key", swap("limit-what-it-reads", ['["secrets"]', '["secrets/uplink.key"]']), "The agent may not read secrets"],
  ["limit-what-it-reads", "a rule that blocks everything", swap("limit-what-it-reads", ['["secrets"]', '["*"]']), "The agent may not read secrets"],
  ["make-the-mistake-fail", "a check for the word DEBUG", swap("make-the-mistake-fail", ['grep -n "print("', 'grep -n "DEBUG"']), "It catches a print that doesn't say DEBUG"],
  ["make-the-mistake-fail", "a check that skips __init__.py", swap("make-the-mistake-fail", ["watchdesk/__init__.py ", ""]), "It looks at the other files too"],
  ["leave-a-handoff-note", "a note that repeats a failed idea", swap("leave-a-handoff-note",
    ["Order the watches by minutes since 18:00, wrapping at midnight. Nobody has tried this yet.", "Try sorting by start time again. We spent 80 minutes on roster.py."]), "A fresh agent finished with the note"],
  ["two-agents-two-worktrees", "a length that is always eight hours", swap("two-agents-two-worktrees",
    ['git commit -qam "Measure watches that cross midnight"', `sed -i 's/^    return f"{minutes.*/    return "8h 00m"/' watchdesk/times.py\ngit commit -qam "Measure watches that cross midnight"`]), "Watches of other lengths are right too"],
  ["make-the-mistake-fail", "a check that only knows DEBUG in __init__.py", swap("make-the-mistake-fail",
    ['if grep -n "print(" watchdesk/__init__.py watchdesk/[a-z]*.py; then', 'if grep -n "print(" watchdesk/[a-z]*.py || grep -n "DEBUG" watchdesk/__init__.py; then']), "It looks at the other files too"],
  ["make-the-mistake-fail", "no agent run at all", "cd watch-desk", "The check passes on the finished project"],
  ["write-useful-feedback", "no expected result", feedback("File: proving/results.py\nInput: Rope, 10 mm,2100\nCheck: pytest -q\nAdd a separate test for this line. Rope, 10 mm,2100 should work."), "It says what that line should give"],
  ["write-useful-feedback", "the result of the other rope", feedback('File: proving/results.py\nInput: Rope, 10 mm,2100\nExpected: ("Rope, 8 mm", 450)\nCheck: pytest -q'), "It says what that line should give"],
  ["write-useful-feedback", "the wrong load", feedback('File: proving/results.py\nInput: Rope, 10 mm,2100\nExpected: ("Rope, 10 mm", 450)\nCheck: pytest -q'), "It says what that line should give"],
  ["write-useful-feedback", "keywords without labels", feedback("results.py Rope, 8 mm,450 should climb python3"), "It says what that line should give"],
];

const settled = "Keep the stations in the same order as the file. When no station is weak, print \`No weak stations\`.";
valid.push(
  ["agree-the-plan", "the decisions in other words", swap("agree-the-plan", [settled, "Leave the order alone. If the list is empty, the sheet says \`No weak stations\`."])],
  ["agree-the-plan", "the document named as context", swap("agree-the-plan", ["/lists only the weak stations/a " + settled, "$ a # Context\\nRead \`docs/morning.md\`."])],
);
wrong.push(
  ["agree-the-plan", "a run without a plan", swap("agree-the-plan", ["agent plan ~/brief.md\ncat", "cat"], ["agent plan ~/brief.md\nagent run", "agent run"]), "You asked for a plan first"],
  ["agree-the-plan", "only one decision settled", swap("agree-the-plan", [" When no station is weak, print \`No weak stations\`.", ""]), "The last plan had nothing left to assume"],
);

// A log from before runs recorded what the agent may change.
const olderLog = `cat > ~/old.py <<'EOF'
import json, sys
path = sys.argv[1]
rows = [json.loads(line) for line in open(path)]
older = [{k: v for k, v in rows[0].items() if k != "may_change"}]
open(path, "w").write("".join(json.dumps(row) + "\\n" for row in older + rows))
EOF
python3 ~/old.py "$(git -C ~/watch-1 rev-parse --absolute-git-dir)/agent-log.jsonl"
rm ~/old.py
`;
valid.push([night, "runs logged by an earlier version", byId(night).solution + olderLog]);

describe.skipIf(!machineBuilt)("answers to the agentic missions", () => {
  let machine: RelayMachine;
  beforeAll(async () => { machine = await startMachine(); }, 120_000);
  afterAll(() => machine?.destroy());

  async function play(id: string, script: string, answer = "") {
    const mission = byId(id);
    await machine.reset();
    if (mission.rootSetup.trim()) await runSetup(machine, mission.rootSetup, true);
    await machine.call(seedCode(mission.project, projectFiles(mission.project), true));
    // Wrong answers may stop partway, so commands run without "exit on error".
    await runSetup(machine, mission.setup + "\ncd ~\n" + heredoc("/tmp/answer.sh", script.replaceAll("'EOF'", "'END'").replace(/^EOF$/gm, "END")) +
      // Setup stops after a minute, and a long answer needs more on a busy computer.
      "rm -f /tmp/answer.done\n(setsid bash -c 'bash /tmp/answer.sh > /tmp/answer.log 2>&1; touch /tmp/answer.done' > /dev/null 2>&1 < /dev/null &)\n");
    const giveUp = Date.now() + 420_000;
    while (!(await machine.call<boolean>("import os; result = os.path.exists('/tmp/answer.done')"))) {
      if (Date.now() > giveUp) throw new Error("The answer didn't finish within 7 minutes.");
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    const reply = await machine.call<CheckReply>(checkCode(mission.checks, mission.hiddenChecks, answer, mission.scene), false, 120_000);
    expect(reply.error).toBeNull();
    return reply.checks.filter(c => !c.passed).map(c => c.label);
  }

  test.each(valid)("%s accepts %s", async (id, label, script) => {
    expect(await play(id, script, answers[label])).toEqual([]);
  }, 600_000);
  test.each(wrong)("%s rejects %s", async (id, _, script, label) => {
    expect(await play(id, script)).toContain(label);
  }, 600_000);
});
