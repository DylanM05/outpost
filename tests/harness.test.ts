import { loadPyodide, type PyodideInterface } from "pyodide";
import { beforeAll, describe, expect, test } from "vitest";
import { explainError } from "../src/game/errors";
import { HARNESS_PY, type RunResult } from "../src/python/harness";

let pyodide: PyodideInterface;

beforeAll(async () => {
  pyodide = await loadPyodide();
  pyodide.runPython(HARNESS_PY);
});

function run(code: string, checks = "", hidden = "", setup = "", subject = ""): RunResult {
  const runMission = pyodide.globals.get("run_mission");
  try {
    return JSON.parse(runMission(code, checks, hidden, setup, subject)) as RunResult;
  } finally {
    runMission.destroy();
  }
}

test("captures printed output", () => {
  expect(run('print("one")\nprint("two")').stdout).toBe("one\ntwo\n");
});

test("reports syntax errors with the line number and runs no checks", () => {
  const result = run('print("ok")\nprint("broken)\n', 'check("never runs", lambda: True)');
  expect(result.error).toMatchObject({ phase: "syntax", type: "SyntaxError", line: 2 });
  expect(result.checks).toEqual([]);
  expect(result.stdout).toBe("");
});

test("reports runtime errors on the learner's line, keeping earlier output", () => {
  const result = run('print("before")\nx = 1 / 0\n');
  expect(result.error).toMatchObject({ phase: "runtime", type: "ZeroDivisionError", line: 2 });
  expect(result.stdout).toBe("before\n");
});

test("explains a missing function instead of raising KeyError", () => {
  const result = run("", 'expect("f()", lambda: get("f")(), 1)');
  expect(result.checks[0]).toMatchObject({ passed: false, detail: "main.py doesn't define f yet." });
});

test("points errors raised inside learner functions at main.py", () => {
  const code = "def f(items):\n    return items[5]\n";
  const result = run(code, 'expect("f([])", lambda: get("f")([]), 1)');
  expect(result.checks[0].detail).toBe("IndexError on line 2: list index out of range");
});

test("nudges toward return when a function only prints", () => {
  const result = run("def f():\n    print(3)\n", 'expect("f()", lambda: get("f")(), 3)');
  expect(result.checks[0].detail).toContain("uses return, not print");
});

test("compares types, so a list is not accepted for a tuple", () => {
  const result = run("def f():\n    return [1, 2]\n", 'expect("f()", lambda: get("f")(), (1, 2))');
  expect(result.checks[0]).toMatchObject({ passed: false, detail: "Expected (1, 2), got [1, 2]." });
});

test("treats whole-number floats and ints as equal", () => {
  const result = run("def f():\n    return 24\n", 'expect("f()", lambda: get("f")(), 24.0)');
  expect(result.checks[0].passed).toBe(true);
});

test("marks hidden checks and their telemetry", () => {
  const result = run("def f():\n    return 1\n", 'expect("a", lambda: get("f")(), 1)', 'expect("b", lambda: get("f")(), 1)');
  expect(result.checks.map((c) => c.hidden)).toEqual([false, true]);
  expect(result.events.map((e) => e.data.hidden)).toEqual([false, true]);
});

test("tracked lists count reads by index, slice, and iteration", () => {
  const checks = `
data = tracked([4, 8, 15, 16, 23, 42])
expect_within("first", lambda: get("first")(data), 4, data, 1)
expect_within("total", lambda: get("total")(data), 108, data, 6)
expect_within("sliced", lambda: get("sliced")(data), 108, data, 6)
expect_within("has", lambda: get("has")(data), True, data, 3)
`;
  const code = [
    "def first(items):\n    return items[0]",
    "def total(items):\n    return sum(items)",
    "def sliced(items):\n    return sum(items[:3]) + sum(items[3:])",
    "def has(items):\n    return 15 in items",
  ].join("\n");
  const result = run(code, checks);
  expect(result.checks.map((c) => c.passed)).toEqual([true, true, true, true]);
  expect(result.events.map((e) => e.data.looks)).toEqual([1, 6, 6, 3]);
});

test("a right answer over budget fails with the read count", () => {
  const checks = `
data = tracked(list(range(100)))
expect_within("find(99)", lambda: get("find")(data, 99), 99, data, 10, "Try halving.")
`;
  const result = run("def find(items, x):\n    return items.index(x)", checks);
  expect(result.checks[0]).toMatchObject({
    passed: false,
    detail: "Right answer, but it read 100 items. The budget for 100 items is 10. Try halving.",
  });
  expect(result.events[0]).toMatchObject({ kind: "work", data: { size: 100, looks: 100, budget: 10, passed: false } });
});

test("long values are shortened in failure messages", () => {
  const result = run("def f():\n    return list(range(1000))", 'expect("f()", lambda: get("f")(), [])');
  expect(result.checks[0].detail.length).toBeLessThan(200);
  expect(result.checks[0].detail).toContain("…");
});

test("long answers show the first difference even when both ends match", () => {
  const result = run("", `
prefix = "north " * 40
suffix = " ridge" * 40
expect("route", lambda: prefix + "east" + suffix, prefix + "west" + suffix)
`);
  const detail = result.checks[0].detail;
  expect(detail).toMatch(/Expected ….*west.*…, got ….*east.*…/);
  expect(detail.length).toBeLessThan(260);
});

test("caps runaway output", () => {
  const result = run('for i in range(100000):\n    print("spam")\n');
  expect(result.stdoutTruncated).toBe(true);
  expect(result.stdout.length).toBe(20_000);
});

test("doesn't let output printed during checks reach the console", () => {
  const result = run('def f():\n    print("inside")\n    return 1\nprint("top level")\n', 'expect("f()", lambda: get("f")(), 1)');
  expect(result.stdout).toBe("top level\n");
});

test("recorded lists keep one frame per swap, skipping the halfway state", () => {
  const checks = `
data = tracked([3, 1, 2], record=True)
expect_sorted("sort", lambda: get("sort_in_place")(data), data, [1, 2, 3])
`;
  const code = `
def sort_in_place(a):
    a[0], a[1] = a[1], a[0]
    a[1], a[2] = a[2], a[1]
`;
  const result = run(code, checks);
  expect(result.checks[0]).toMatchObject({ passed: true });
  expect(result.events[0]).toMatchObject({ kind: "sort", data: { frames: [[3, 1, 2], [1, 3, 2], [1, 2, 3]] } });
});

test("in-place sort checks explain a returned copy and an over-budget sort", () => {
  const checks = `
data = tracked([2, 1])
expect_sorted("copy", lambda: get("copy_sort")(data), data, [1, 2])
big = tracked(list(range(50)))
expect_sorted("slow", lambda: get("slow_sort")(big), big, list(range(50)), 60, "Stop early.")
`;
  const code = `
def copy_sort(a):
    return sorted(a)

def slow_sort(a):
    for _ in range(len(a)):
        for i in range(len(a) - 1):
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
`;
  const [copy, slow] = run(code, checks).checks;
  expect(copy.passed).toBe(false);
  expect(copy.detail).toContain("this sort has to change the list it was given");
  expect(slow).toMatchObject({ passed: false });
  expect(slow.detail).toMatch(/^Sorted correctly, but it read 4,900 items\. The budget for 50 items is 60\. Stop early\.$/);
});

test("uses() finds names in code but not in comments or strings", () => {
  const checks = `
check("sorted", lambda: uses("sorted"))
check("sort", lambda: uses("sort"))
`;
  const [sortedCheck, sortCheck] = run('# never call sort()\nlabel = "sort"\nx = sorted([2, 1])', checks).checks;
  expect(sortedCheck.passed).toBe(true);
  expect(sortCheck.passed).toBe(false);
});

test("recursive checks record each call with its depth and result", () => {
  const code = "def total(xs):\n    if not xs:\n        return 0\n    return xs[0] + total(xs[1:])\n";
  const result = run(code, 'expect_recursive("total([5, 6])", "total", ([5, 6],), 11)');
  expect(result.checks[0]).toMatchObject({ passed: true });
  expect(result.events[0]).toMatchObject({
    kind: "calls",
    data: {
      total: 3,
      calls: [
        { depth: 0, call: "total([5, 6])", result: "11", error: false },
        { depth: 1, call: "total([6])", result: "6", error: false },
        { depth: 2, call: "total([])", result: "0", error: false },
      ],
    },
  });
});

test("a right answer without recursion fails, and runaway recursion is explained", () => {
  const loop = run("def total(xs):\n    return sum(xs)\n", 'expect_recursive("total([1])", "total", ([1],), 1)');
  expect(loop.checks[0].passed).toBe(false);
  expect(loop.checks[0].detail).toContain("total never called itself");

  const runaway = run("def down(n):\n    if n == 0:\n        return 0\n    return down(n - 2)\n", 'expect_recursive("down(3)", "down", (3,), 0)');
  expect(runaway.checks[0].detail).toBe(
    "RecursionError on line 4: the function kept calling itself and never reached a base case that stops it.",
  );
  expect(runaway.events[0].data).toMatchObject({ error: expect.any(String) });
  expect((runaway.events[0].data.calls as unknown[]).length).toBe(60);
});

test("compared numbers count comparisons through copies and slices", () => {
  const checks = `
data = compared([5, 1, 4, 2, 3])
expect_comparisons("sort", lambda: get("my_sort")(data), [1, 2, 3, 4, 5], 5, 4, "Fewer.")
`;
  const code = `
def my_sort(items):
    items = items[:]
    for i in range(1, len(items)):
        j = i
        while j > 0 and items[j - 1] > items[j]:
            items[j - 1], items[j] = items[j], items[j - 1]
            j -= 1
    return items
`;
  const result = run(code, checks);
  expect(result.checks[0]).toMatchObject({ passed: false });
  expect(result.checks[0].detail).toMatch(/^Right answer, but it made \d+ comparisons\. The budget for 5 items is 4\. Fewer\.$/);
  expect(result.events[0]).toMatchObject({ kind: "work", data: { unit: "comparisons", budget: 4, passed: false } });
});

test("accept= approves any right answer and describes one when it fails", () => {
  const checks = `
expect("pair", lambda: get("pair")(), "two numbers adding up to 5", accept=lambda p: sum(p) == 5)
expect("bad", lambda: get("bad")(), "two numbers adding up to 5", "Try again.", accept=lambda p: sum(p) == 5)
`;
  const [good, bad] = run("def pair():\n    return (2, 3)\n\ndef bad():\n    return (1, 1)\n", checks).checks;
  expect(good).toMatchObject({ passed: true, detail: "" });
  expect(bad).toMatchObject({ passed: false, detail: "Got (1, 1), which isn't two numbers adding up to 5. Try again." });
});

test("strings in a tracked list count the letters iterated over", () => {
  const checks = `
words = tracked(["tea", "eat"])
expect_within("keys", lambda: get("keys")(words), [("a", "e", "t"), ("a", "e", "t")], words, 7)
expect_within("first", lambda: get("first")(words), "tea", words, 1)
`;
  const code = "def keys(words):\n    return [tuple(sorted(w)) for w in words]\n\ndef first(words):\n    return words[0]\n";
  const [keys, first] = run(code, checks).checks;
  expect(keys).toMatchObject({ passed: false, detail: "Right answer, but it read 8 items. The budget for 2 items is 7." });
  expect(first).toMatchObject({ passed: true });
});

test("tracked grids count cell reads and remember the order cells were read", () => {
  const checks = `
grid = tracked_grid(["ab", "cd"])
expect_grid("scan", lambda: get("scan")(grid), "acbd", grid, budget=3)
`;
  const code = "def scan(grid):\n    out = ''\n    for c in range(2):\n        for r in range(2):\n            out += grid[r][c]\n    return out\n";
  const result = run(code, checks);
  expect(result.checks[0]).toMatchObject({ passed: false, detail: "Right answer, but it read 4 cells. The budget for 4 cells is 3." });
  expect(result.events[0]).toMatchObject({
    kind: "grid",
    data: { rows: ["ab", "cd"], order: [[0, 0], [1, 0], [0, 1], [1, 1]], result: "acbd", looks: 4 },
  });
  expect(result.events[1]).toMatchObject({ kind: "work", data: { unit: "cell reads", looks: 4, budget: 3 } });
});

test("non-finite floats like inf and nan serialize to valid JSON", () => {
  const result = run("def broken():\n    return float('inf')\n", 'expect("broken()", lambda: get("broken")(), 0)');
  expect(result.error).toBeNull();
  expect(result.checks[0].passed).toBe(false);
  expect(result.events[0].data.got).toBe("inf");
});

test("the recursion trace preserves keyword arguments", () => {
  const result = run("def down(n):\n    return down(n=n-1) if n else 0", 'expect_recursive("down(1)", "down", (1,), 0)');
  expect(result.checks[0].passed).toBe(true);
  expect(result.events[0].data.calls).toMatchObject([{ call: "down(1)" }, { call: "down(n=0)" }]);
});

test("CLI checks launch fresh scripts with distinct files, streams and exit codes", () => {
  const code = [
    "import sys",
    "from pathlib import Path",
    "if __name__ == '__main__':",
    "    if len(sys.argv) != 2: sys.exit('need one path')",
    "    path = Path(sys.argv[1])",
    "    if not path.exists(): sys.exit(3)",
    "    print(path.read_text(encoding='utf-8'))",
    "    print(sys.argv[0], file=sys.stderr)",
  ].join("\n");
  const checks = String.raw`expect("file", lambda: run_cli(["logs/a b"], {"logs/a b": "Café"}), (0, "Café\n", "main.py\n"))
expect("no carryover", lambda: run_cli(["logs/a b"]), (3, "", ""))
expect("usage", lambda: run_cli([]), (1, "", "need one path\n"))`;
  const result = run(code, checks, "", "python-cli");
  expect(result.error).toBeNull();
  expect(result.checks).toHaveLength(3);
  expect(result.checks.filter(row => !row.passed)).toEqual([]);
});

test("a failed command restores the working directory and streams for later checks", () => {
  const code = "import sys\nif len(sys.argv) > 1: raise ValueError('no signal')\nprint('ok')";
  const checks = String.raw`expect("failure", lambda: run_cli(["bad"]), (0, "", ""))
expect("recovery", lambda: run_cli([]), (0, "ok\n", ""))`;
  const result = run(code, checks, "", "python-cli");
  expect(result.checks[0].detail).toContain("no signal");
  expect(result.checks[1].passed).toBe(true);
  expect(run("print('ready')").stdout).toBe("ready\n");
});

test("plot checks import a guarded desktop program and preserve long visible drawings", () => {
  const code = "def line(c, i): c.create_line(i, 0, i, 10, fill='#ffc35b', width=4)\nif __name__ == '__main__': raise RuntimeError('desktop only')";
  const checks = "c = Plotter()\nfor i in range(82): get('line')(c, i)\nshow_plot(c)\nexpect('count', lambda: len(c.lines), 82)";
  const result = run(code, checks, checks, "python-canvas");
  expect(result.error).toBeNull();
  expect(result.checks.map(row => row.passed)).toEqual([true, true]);
  const strokes = result.events.filter(e => e.kind === "plot").flatMap(e => e.data.lines);
  expect(strokes).toHaveLength(82);
  expect(strokes.at(-1)).toEqual([81, 0, 81, 10, "#ffc35b", 4]);
});

test("commands can be checked against generated text and binary files before cleanup", () => {
  const code = "from pathlib import Path\nPath('site').mkdir()\nPath('site/data').write_bytes(Path('a').read_bytes())\nPath('site/x').write_text('café', encoding='utf-8')";
  const checks = String.raw`result = run_cli([], {"a": b"\x00\xff"}, ["site/data", "site/x", "missing"])
expect("status", lambda: result[:3], (0, "", ""))
check("contents", lambda: result[3] == {"site/data": b"\x00\xff", "site/x": "café".encode()})`;
  const runResult = run(code, checks, "", "python-cli");
  expect(runResult.error).toBeNull();
  expect(runResult.checks.map(row => row.passed)).toEqual([true, true]);
});

describe("test-writing missions", () => {
  const SUBJECT = "def is_cold(t):\n    return t <= 0\n";
  const tests = (body: string) => run(body, CHECKS, HIDDEN, "python-tests", SUBJECT);
  const CHECKS = 'caught(1, "t <= 0", "t < 0", "Version 1 is wrong at exactly 0.")';
  const HIDDEN = 'caught(2, "t <= 0", "t <= -5")';

  test("good tests pass on the working code and catch every broken version", () => {
    const r = tests("assert is_cold(0) == True\nassert is_cold(-3) == True\nassert is_cold(4) == False\n");
    expect(r.error).toBeNull();
    expect(r.checks.map((c) => [c.label, c.passed])).toEqual([
      ["Your tests use assert", true],
      ["Your tests call is_cold", true],
      ["Catch broken version 1", true],
      ["Catch broken version 2", true],
    ]);
  });

  test("a broken version that slips through names it and gives the hint, not the code", () => {
    const r = tests("assert is_cold(-10) == True\nassert is_cold(4) == False\n");
    const v1 = r.checks.find((c) => c.label === "Catch broken version 1")!;
    expect(v1.passed).toBe(false);
    expect(v1.detail).toBe("Your tests passed on broken version 1. What input would show it's wrong? Version 1 is wrong at exactly 0.");
    expect(v1.detail).not.toContain("t < 0");
  });

  test("a failing assert on the working code is the player's error", () => {
    const r = tests("assert is_cold(0) == True\nassert is_cold(5) == True\n");
    expect(r.error).toMatchObject({ phase: "runtime", type: "AssertionError", line: 2 });
    expect(r.error!.message).toBe("this test failed on the working code. A test should pass when the code is right, so check what you expected.");
    expect(r.checks).toEqual([]);
  });

  test("a test file that never finishes is stopped by the step limit", () => {
    const r = tests("while True:\n    pass\n");
    expect(r.error).toMatchObject({ type: "TimeoutError" });
    expect(r.error!.message).toContain("100,000 steps");
  });

  test.each(["except:", "except BaseException:", "except (ValueError, BaseException):"])(
    "%s cannot swallow the step limit", (handler) => {
      const r = tests(`for i in range(110000):\n    try:\n        x = i\n    ${handler}\n        pass\n`);
      expect(r.error).toMatchObject({ line: 4, message: expect.stringContaining("step limit") });
      expect(r.checks).toEqual([]);
    },
  );

  test("ordinary exception handlers can still run", () => {
    const r = tests("try:\n    assert is_cold(0)\nexcept ValueError:\n    pass");
    expect(r.error).toBeNull();
    expect(r.checks.every(c => c.passed)).toBe(true);
  });

  test("explains why an uncalled test function did not check the subject", () => {
    const r = tests("def test_cold():\n    assert is_cold(0)\n");
    expect(r.checks[1]).toMatchObject({ passed: false, detail: expect.stringContaining("call the function yourself") });
  });

  test("error help points back to the expected result and large loops", () => {
    expect(explainError("AssertionError")).toContain("expected answer");
    expect(explainError("TimeoutError")).toContain("too many times");
  });

  test("assert True alone fails the built-in checks", () => {
    const r = tests("assert True\n");
    expect(r.checks.find((c) => c.label === "Your tests call is_cold")!.passed).toBe(false);
  });

  test("defining the function yourself doesn't count as calling it", () => {
    const r = tests("def is_cold(t):\n    return True\nassert is_cold(0)\n");
    const call = r.checks.find((c) => c.label === "Your tests call is_cold")!;
    expect(call.passed).toBe(false);
    expect(call.detail).toBe("Don't define is_cold yourself: the working code is already loaded. Call it and check what it returns.");
  });

  test("a broken version that loops forever on the player's input counts as caught", () => {
    const r = run("assert is_cold(1) == False\n",
      'caught(1, "return t <= 0", "while t > 0:\\n        pass\\n    return True")', "", "python-tests", SUBJECT);
    expect(r.checks.find((c) => c.label === "Catch broken version 1")!.passed).toBe(true);
  });

  test("a broken version whose text isn't in the subject fails loudly for authors", () => {
    const bad = run("assert is_cold(0)\n", 'caught(1, "nope", "x")', "", "python-tests", SUBJECT);
    expect(bad.checks.at(-1)).toMatchObject({ passed: false, detail: 'Broken version 1 doesn\'t apply: "nope" must appear exactly once in the subject.' });
  });

  test.each([
    "def unused(): assert False",
    "if False: assert False",
    "if is_cold(5): assert False",
  ])("an assertion must actually run: %s", unused => {
    const r = tests(unused + "\n1 / is_cold(0)");
    expect(r.error).toBeNull();
    expect(r.checks[0]).toMatchObject({ passed: false, detail: expect.stringContaining("run") });
  });

  test("an assertion inside a called helper counts and reports the original line", () => {
    const body = "def check(t):\n    assert is_cold(t), 'expected cold'\ncheck";
    expect(tests(body + "(0)").checks.every(c => c.passed)).toBe(true);
    expect(tests(body + "(4)").error).toMatchObject({ type: "AssertionError", line: 2 });
  });

  test("a call alone needs an assertion", () => {
    expect(tests("is_cold(0)").checks[0]).toMatchObject({ passed: false, hidden: false });
  });

  test("only the working run prints and each version gets fresh state", () => {
    const r = tests("print(is_cold(0))\nassert is_cold(0)");
    expect(r.stdout).toBe("True\n");
    expect(r.checks.map(c => c.hidden)).toEqual([false, false, false, true]);
    expect(pyodide.runPython("sys.gettrace() is None")).toBe(true);
  });
});
