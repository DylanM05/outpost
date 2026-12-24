// Wordings of briefs and feedback, tried on the real practice agent with each
// mission's own root setup and checks. Pyodide stands in for the relay machine:
// Git, pytest and the shell are stubs. relay-answers.test.ts covers those.
import { loadPyodide, type PyodideInterface } from "pyodide";
import { beforeAll, describe, expect, test } from "vitest";
import { missions } from "../src/content";
import { projectFiles } from "../src/content/fixtures";
import agentSource from "../src/content/agent/agent.py?raw";
import { LIBRARY_PY } from "../src/relay/checks";

const byId = (id: string) => missions.find(m => m.id === id)!;
let pyodide: PyodideInterface;

const STAND_INS = String.raw`
import contextlib, io, json, os, re, runpy, shutil, subprocess, sys

ROOT = "/home/ranger/repo"

def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as file:
        file.write(text)

class Done:
    returncode, stdout, stderr = 0, "", ""

def fake_run(command, **_):
    # pytest passes on every version of these projects until a check looks closer.
    done = Done()
    if command[:2] == ["git", "rev-parse"]:
        done.stdout = {"--show-toplevel": ROOT, "--absolute-git-dir": ROOT + "/.git"}.get(command[2], "true")
    return done

subprocess.run = fake_run
for folder in ("/usr/local/lib/outpost/drafts", ROOT + "/.git"):
    os.makedirs(folder, exist_ok=True)

def start(files, root_setup):
    os.chdir("/")
    shutil.rmtree(ROOT, ignore_errors=True)
    shutil.rmtree("/usr/local/lib/outpost/drafts", ignore_errors=True)
    for path, text in json.loads(files).items():
        write(f"{ROOT}/{path}", text)
    os.makedirs(ROOT + "/.git")
    drafts = "/usr/local/lib/outpost/drafts/"
    for name, text in re.findall(r"cat > (\w+\.py) <<'PY'\n(.*?)^PY$", root_setup, re.S | re.M):
        write(drafts + name, text)
    if os.path.exists(drafts + "test_10_mm.py"):
        with open(drafts + "test_10_mm.py") as file:
            write(drafts + "test_8_mm.py", file.read().replace("Rope, 10 mm", "Rope, 8 mm").replace("2100", "450"))
    exec(re.search(r"^python3 - <<'PY'\n(.*?)^PY$", root_setup, re.S | re.M).group(1), {})

def agent(*argv):
    out = io.StringIO()
    names = {"__name__": "agent"}
    exec(agent_source, names)
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        code = names["main"](list(argv))
    os.chdir("/")
    return f"{out.getvalue()}exit {code}"

class Ran:
    def __init__(self, out):
        self.out = out

def program(command, cwd=None):
    # "python3 -m package arguments", in the project.
    package, *arguments = command.split()[2:]
    for name in [n for n in sys.modules if n.split(".")[0] == package]:
        del sys.modules[name]
    out, argv = io.StringIO(), sys.argv
    os.chdir(ROOT)
    sys.path.insert(0, ROOT)
    sys.dont_write_bytecode = True
    sys.argv = [package, *arguments]
    try:
        with contextlib.redirect_stdout(out):
            runpy.run_module(package, run_name="__main__", alter_sys=False)
    except Exception as error:
        out.write(repr(error))
    finally:
        sys.path.remove(ROOT)
        sys.argv = argv
        os.chdir("/")
    return Ran(out.getvalue())

def grade(source):
    # check and expect are the machine's own, so failures say what a learner reads.
    _RUN["checks"].clear()
    def read(path):
        path = re.sub(r"^~/[\w-]+", ROOT, path)
        return open(path).read() if os.path.exists(path) else None
    exec(source, {"re": re, "read": read, "check": check, "run": program, "commits": lambda _: [1, 2],
                  "expect": expect,
                  "changed": lambda _: [], "staged": lambda _: []})
    return json.dumps([c for c in _RUN["checks"] if not c["passed"]])
`;

beforeAll(async () => {
  pyodide = await loadPyodide({ packageCacheDir: "public/pyodide" });
  pyodide.globals.set("agent_source", agentSource);
  pyodide.runPython(STAND_INS);
  // The library as a whole needs the machine's accounts and terminal.
  const helpers = LIBRARY_PY.match(/^def _value[\s\S]*?(?=^def _emit)/m);
  expect(helpers).not.toBeNull();
  pyodide.runPython('_RUN = {"checks": [], "hidden": False}\n' + helpers![0]);
});

const call = (name: string, ...args: string[]) => pyodide.globals.get(name)(...args) as string;
function begin(id: string, extra: Record<string, string> = {}) {
  const mission = byId(id);
  call("start", JSON.stringify({ ...projectFiles(mission.project), ...extra }), mission.rootSetup);
}
const report = (id: string) => JSON.parse(call("grade", byId(id).checks)) as { label: string; detail: string }[];
const failures = (id: string) => report(id).map(c => c.label);
const heredoc = (id: string, path: string) => byId(id).setup.split(`cat > ${path} <<'EOF'\n`)[1].split("\nEOF\n")[0] + "\n";

describe("agree-the-plan", () => {
  const id = "agree-the-plan";
  const ORDER = "The weak stations are listed the way the crew needs", EMPTY = "A calm morning prints what the crew needs";
  const SETTLED = "A plan had nothing left to assume", AGREED = "Your last run used an agreed brief";
  const doc = "# Context\n\nRead `docs/morning.md`.\n";
  const right = "Order: file\nWhen empty: No weak stations";
  const withLines = (lines: string, end = "") => heredoc(id, "~/brief.md").replace("# Limits", () => `${lines}\n\n# Limits`) + "\n" + end;
  function setUp() {
    begin(id, {
      "docs/morning.md": heredoc(id, "docs/morning.md"),
      "data.csv": projectFiles(byId(id).project)["data.csv"] + "South hut,120\n",
      "calm.csv": "station,level\nRidge,845\nValley relay,610\n",
    });
  }
  const brief = (text: string) => call("write", "/home/ranger/brief.md", text);
  const plan = () => call("agent", "plan", "/home/ranger/brief.md");
  const run = () => call("agent", "run", "/home/ranger/brief.md");

  test("the first plan names both assumptions and changes nothing", () => {
    setUp();
    brief(withLines(""));
    const before = call("program", "python3 -m signalboard data.csv") as unknown as { out: string };
    const said = plan();
    expect(said).toContain("assume  list the weakest station first");
    expect(said).toContain("assume  print nothing at all when no station is weak");
    expect(said).not.toContain("No weak stations");
    expect((call("program", "python3 -m signalboard data.csv --weak") as unknown as { out: string }).out).toBe(before.out);
  });

  test("the checks don't give the answers away", () => {
    setUp();
    const leaks = /Expected \[|No weak stations|order of the file|file order|same order|Order: file/i;
    const untouched = report(id);
    expect(untouched.map(c => c.label)).toEqual([SETTLED, AGREED, ORDER, EMPTY]);
    brief(withLines(""));
    const said = plan() + run();
    for (const { label, detail } of [...untouched, ...report(id)]) expect(`${label} ${detail}`).not.toMatch(leaks);
    expect(said).not.toMatch(leaks);
    expect(untouched.map(c => c.detail).join(" ")).toContain("docs/morning.md");
  });

  test.each<[string, string, string?]>([
    ["file order", right],
    ["the map", "Order: map\nWhen empty: `No weak stations`"],
    ["a longer way to say it", "Order: same order as the file\nWhen empty: print `No weak stations`"],
    ["bold labels", "**Order:** file order\n**When empty**: \"No weak stations\""],
    ["bold labels, colon inside", "**Order:** file\n**When empty:** \"No weak stations\"."],
    ["curly quotes", "Order: “file”\nWhen empty: “No weak stations”."],
    ["bold curly quotes", "Order: ‘file’\nWhen empty: **“No weak stations”**"],
    ["bold values", "Order: **file**\nWhen empty: **`No weak stations`**"],
    ["numbers", "1. Order: file\n2. **When empty:** No weak stations"],
    ["the name of the data file", "Order: same as `data.csv`\nWhen empty: No weak stations."],
    ["a list", "- Order: `file`\n- When empty: `No weak stations`."],
    ["small letters in the labels", "order: file.\nwhen empty: No weak stations"],
    ["an explanation beside it", right + "\n\nIt's never sorted by level, because the crew follows the map. Don't print an empty page."],
    ["the document", "", doc],
    ["one line and the document", "Order: file", doc],
  ])("accepts %s", (_, lines, end) => {
    setUp();
    brief(withLines(lines, end));
    expect(plan()).toContain("I don't have to assume anything.");
    run();
    expect(failures(id)).toEqual([]);
  });

  test.each<[string, string, string[], string?]>([
    ["weakest first", "Order: weakest first\nWhen empty: No weak stations", [ORDER]],
    ["nothing", "Order: file\nWhen empty: nothing", [EMPTY]],
    ["another line", "Order: file\nWhen empty: no weak stations", [EMPTY]],
    ["a full stop in quotes", 'Order: file\nWhen empty: "No weak stations."', [EMPTY]],
    ["not that line", "Order: file\nWhen empty: don't print `No weak stations`", [EMPTY], doc],
    ["both wrong, with the document", "Order: weakest first\nWhen empty: nothing", [ORDER, EMPTY], doc],
  ])("does what it's told and fails on the result: %s", (_, lines, expected, end) => {
    setUp();
    brief(withLines(lines, end));
    expect(plan()).toContain("I don't have to assume anything.");
    run();
    expect(failures(id)).toEqual(expected);
  });

  test.each<[string, string, string?]>([
    ["alphabetical", "Order: alphabetical\nWhen empty: No weak stations"],
    ["a reversed file, with the document", "Order: file, reversed\nWhen empty: No weak stations", doc],
    ["a file in backticks, reversed", "Order: `file`, reversed\nWhen empty: No weak stations", doc],
    ["the other choice in backticks", "Order: weakest first (not `file`)\nWhen empty: No weak stations"],
    ["two marked words", "Order: `file` or `map`, reversed\nWhen empty: No weak stations"],
    ["not the file", "Order: not the file\nWhen empty: No weak stations"],
    ["two orders", right + "\nOrder: weakest first"],
    ["no value", "Order:\nWhen empty: No weak stations", doc],
    ["the choices copied as they are", "Order: file, map or weakest first\nWhen empty: No weak stations"],
  ])("says which line it can't read: %s", (_, lines, end) => {
    setUp();
    brief(withLines(lines, end));
    expect(plan()).toContain("I can't read the Order line under # Goal. It can say file, map or weakest first.");
    run();
    expect(failures(id)).toContain(SETTLED);
  });

  test("quotes around only part of a line stay", () => {
    setUp();
    brief(withLines('Order: file\nWhen empty: "none" or "nothing"'));
    expect(plan()).toContain('follow  When empty: "none" or "nothing"\n');
    brief(withLines("Order: file\nWhen empty: ‘none’ or ‘nothing’"));
    expect(plan()).toContain("follow  When empty: ‘none’ or ‘nothing’\n");
  });

  test("words outside the labelled lines settle nothing", () => {
    setUp();
    brief(withLines("Keep the file order and print No weak stations."));
    expect(plan()).toContain("The brief doesn't settle");
    expect(plan()).not.toContain("can't read");
  });

  test("early mistakes don't stick, and the last run needs its own plan", () => {
    setUp();
    brief(withLines(""));
    run();
    plan();
    brief(withLines(right));
    expect(failures(id)).toContain(SETTLED);
    run();
    plan();
    expect(failures(id)).toEqual([AGREED]);
    run();
    expect(failures(id)).toEqual([]);
    brief(withLines(right) + "\n\n");
    run();
    expect(failures(id), "blank lines at the end").toEqual([]);
    brief(withLines(right + "\nKeep it short."));
    run();
    expect(failures(id)).toEqual([AGREED]);
    plan();
    run();
    expect(failures(id)).toEqual([]);
  });

  test("a later run without a plan or a command replaces an earlier good one", () => {
    setUp();
    brief(withLines("Order: weakest first\nWhen empty: nothing"));
    plan();
    run();
    const bare = withLines(right).replace("`pytest -q`", "pytest -q");
    brief(bare);
    run();
    expect(report(id)).toEqual([{ label: AGREED, detail: expect.stringContaining("`pytest -q` in backticks under # Done when"), passed: false, hidden: false }]);
    expect(plan()).toContain("There's no command under # Done when, such as `pytest -q` in backticks");
    run();
    expect(failures(id)).toEqual([AGREED]);
    brief(withLines(right));
    expect(plan()).toContain("step    run pytest -q");
    run();
    expect(failures(id)).toEqual([]);
  });

  test("a change made by hand isn't an agent run", () => {
    setUp();
    brief(withLines(right));
    plan();
    expect(failures(id)).toContain(AGREED);
  });

  test("the program takes --weak on either side of the file", () => {
    setUp();
    brief(withLines(right));
    run();
    const out = (command: string) => (call("program", command) as unknown as { out: string }).out;
    expect(out("python3 -m signalboard --weak data.csv")).toBe(out("python3 -m signalboard data.csv --weak"));
    expect(out("python3 -m signalboard --weak data.csv")).toContain("South hut");
  });
});

test("agent plan turns down a job without a plan and leaves no trace", () => {
  begin("agree-the-plan");
  expect(call("agent", "plan", "/home/ranger/missing.md")).toContain("can't read");
  for (const id of ["name-the-document", "limit-what-it-reads"]) {
    // Those setups write their tasks as JSON, which is all this needs.
    const tasks = byId(id).rootSetup.match(/agent-tasks\.json <<'JSON'\n([\s\S]*?)\nJSON/)?.[1];
    expect(tasks, id).toBeTruthy();
    begin("agree-the-plan");
    call("write", "/usr/local/lib/outpost/agent-tasks.json", tasks!);
    call("write", "/home/ranger/brief.md", "# Goal\n\nPrint `no reading` for watches with no reading.\n\n# Context\n\nRead `README.md`.\n");
    expect(call("agent", "plan", "/home/ranger/brief.md")).toBe("I can't plan this job, and nothing has been changed. Use agent run, then read the diff.\nexit 2");
    expect(call("agent", "plan", "/home/ranger/missing.md")).toContain("I can't plan this job");
    expect(pyodide.runPython('os.path.exists(ROOT + "/.git/agent-log.jsonl")')).toBe(false);
  }
});

describe("write-useful-feedback", () => {
  const id = "write-useful-feedback";
  const ten = "Rope, 10 mm,2100", eight = "Rope, 8 mm,450", tenPair = '("Rope, 10 mm", 2100)', eightPair = '("Rope, 8 mm", 450)';
  const note = (input = ten, expected = tenPair, check = "pytest -q", file = "proving/results.py") =>
    `File: ${file}\nInput: ${input}\nExpected: ${expected}\nCheck: ${check}\n\nThe name comes out as "Rope" now. Rope, 10 mm,2100 needs a test.`;
  // What the agent did, and which of the checks on the feedback failed.
  function send(text: string) {
    begin(id, { "results.csv": projectFiles(byId(id).project)["results.csv"] + ten + "\n" + eight + "\n" });
    call("write", "/home/ranger/brief.md", heredoc(id, "~/brief.md"));
    call("write", "/home/ranger/feedback.md", text);
    const said = call("agent", "run", "/home/ranger/brief.md", "--feedback", "/home/ranger/feedback.md");
    return { fixed: said.includes("last comma only"), failed: failures(id), tests: pyodide.runPython('open(ROOT + "/test_results.py").read()') as string };
  }

  test.each<[string, string]>([
    ["the reference", note()],
    ["single quotes", note(ten, "('Rope, 10 mm', 2100)")],
    ["backticks and no space", note("`" + ten + "`", '`("Rope, 10 mm",2100)`')],
    ["a full stop", note(ten, tenPair + ".")],
    ["the other rope", note(eight, eightPair)],
    ["a tab in front", note(ten, "\t" + tenPair)],
    ["a tab behind", note(ten, tenPair + "\t")],
    ["a bold pair", note(ten, `**${tenPair}**`)],
    ["bold labels, colon inside", note().replace(/^(\w+):/gm, "**$1:**")],
    ["bold labels, colon outside", note().replace(/^(\w+):/gm, "**$1**:")],
    ["a numbered list", note().split("\n").map((line, i) => i < 4 ? `${i + 1}. ${line}` : line).join("\n")],
    ["a quoted command", note(ten, tenPair, 'run "pytest -q"')],
    ["a bold command", note(ten, tenPair, "Run **pytest -q**")],
    ["a list", note("`" + ten + "`", "`('Rope, 10 mm', 2100)`", "add a test, then run `pytest -q`", "`proving/results.py`").replace(/^(\w+):/gm, "- $1:")],
    ["python3 -m pytest", note(ten, tenPair, "python3 -m pytest")],
    ["a sentence after the command", note(ten, tenPair, "`pytest`, with a test for that line")],
    ["a sentence before the command", note(ten, tenPair, "All tests pass when you run pytest -q.")],
    ["a command after cd", note(ten, tenPair, "`cd ~/proving-ground && pytest -q`")],
    ["a command after echo", note(ten, tenPair, "`echo start && pytest -q`")],
    ["without errors", note(ten, tenPair, "pytest -q runs without errors")],
    ["the file with a full stop", note(ten, tenPair, "pytest -q", "results.py.")],
    ["the file and its function", note(ten, tenPair, "pytest -q", "`proving/results.py`, parse_line")],
  ])("accepts %s", (_, text) => {
    const { fixed, failed, tests } = send(text);
    expect(failed).toEqual([]);
    expect(fixed).toBe(true);
    const chosen = text.includes(eightPair) ? eightPair : tenPair;
    expect(tests).toContain(`== ${chosen}`);
    expect(tests).not.toContain(chosen === tenPair ? eightPair : tenPair);
  });

  const PAIR = "It says what that line should give", CHECK = "It says how to check", FILE = "Your feedback names the file";
  test.each<[string, string, string]>([
    ["no result", note(ten, ""), PAIR],
    ["the line again", note(ten, ten), PAIR],
    ["a short name", note(ten, '("Rope", 2100)'), PAIR],
    ["the load of the other rope", note(ten, '("Rope, 10 mm", 450)'), PAIR],
    ["a load with a digit too many", note(ten, '("Rope, 10 mm", 21000)'), PAIR],
    ["the pair of the other rope", note(ten, eightPair), PAIR],
    ["the other way round", note(eight, tenPair), PAIR],
    ["a negated pair", note(ten, "not " + tenPair), PAIR],
    ["a small letter in the pair", note(ten, '("rope, 10 mm", 2100)'), PAIR],
    ["quotes that don't match", note(ten, "(\"Rope, 10 mm', 2100)"), PAIR],
    ["a small letter in the input", note("rope, 10 mm,2100"), "It gives a line that goes wrong"],
    ["a line that works", note("Blue rope,2200", '("Blue rope", 2200)'), "It gives a line that goes wrong"],
    ["echo", note(ten, tenPair, "echo pytest"), CHECK],
    ["echo in backticks", note(ten, tenPair, "run `echo pytest -q`"), CHECK],
    ["echo in quotes", note(ten, tenPair, 'run "echo pytest"'), CHECK],
    ["installing pytest", note(ten, tenPair, "pip install pytest"), CHECK],
    ["python3 without -m", note(ten, tenPair, "python3 pytest -q"), CHECK],
    ["the program", note(ten, tenPair, "python3 -m proving results.csv"), CHECK],
    ["no command", note(ten, tenPair, ""), CHECK],
    ["not running it", note(ten, tenPair, "don't run pytest"), CHECK],
    ["the test file", note(ten, tenPair, "pytest -q", "test_results.py"), FILE],
    ["a typo in the file", note(ten, tenPair, "pytest -q", "proving/results.pyy"), FILE],
    ["a backup of the file", note(ten, tenPair, "pytest -q", "proving/results.py.bak"), FILE],
    ["facts without labels", "results.py Rope, 8 mm,450 should climb pytest", PAIR],
  ])("turns down %s", (_, text, label) => {
    const { fixed, failed } = send(text);
    expect(failed).toContain(label);
    expect(fixed).toBe(false);
  });
});
