#!/usr/bin/python3
"""The practice agent. It's a script, not a model.

It reads a brief with these headings and edits the Git repository you're in:

  # Goal       what should be different afterwards
  # Context    files to read first, in `backticks`
  # Limits     "Only change `a.py`" or "Do not change `b.py`"
  # Done when  a command in `backticks` that proves the work

It also reads AGENTS.md if the repository has one, and runs the test command
in it when the brief has none. It obeys
.agent/permissions.json: {"deny_read": [...], "deny_write": [...]}.

  agent plan BRIEF                    say what it would do, and change nothing
                                      (only for a job that comes with a plan)
  agent run BRIEF [--feedback FILE]
  agent log
"""
import fnmatch
import json
import os
import re
import subprocess
import sys

TASKS = "/usr/local/lib/outpost/agent-tasks.json"
COMMAND = re.compile(r"^(pytest|python3|bash|sh|git|\./)")


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True).stdout.strip()


def read(path):
    try:
        with open(path) as file:
            return file.read()
    except (OSError, UnicodeDecodeError):
        return None


def sections(text):
    found, name = {}, ""
    for line in text.splitlines():
        heading = re.match(r"#+\s*(.+?):?\s*$", line)
        if heading:
            name = heading.group(1).lower()
        else:
            found[name] = found.get(name, "") + line + "\n"
    return found


def ticked(text):
    return [item.strip() for item in re.findall(r"`([^`\n]+)`", text)]


def labelled(text, label):
    """The values after a label such as "Order:", which can be bold, a bullet or numbered."""
    mark = r"(\*\*|__|[*_`])"
    line = (rf"^[ \t]*(?:(?:[-*+]|\d+[.)])[ \t]+)?"
            rf"(?:{mark}{label}\1[ \t]*:|{mark}{label}[ \t]*:\2|{label}[ \t]*:)(.*)$")
    return {found.group(3).strip() for found in re.finditer(line, text, re.I | re.M)}


def exact(text):
    """A value without the marks around all of it, or a full stop after them."""
    text = re.sub(r"^(print|say|show)\s+", "", text.strip(), flags=re.I)
    text = text[:-1].rstrip() if text.endswith(".") else text
    while True:
        around = re.fullmatch(r"(\*\*|__|[*_`\"'])(.+)\1", text)
        curly = re.fullmatch(r"\u201c([^\u201c\u201d]+)\u201d|\u2018([^\u2018\u2019]+)\u2019", text)
        if curly:
            text = (curly.group(1) or curly.group(2)).strip()
        elif around and around.group(1) not in around.group(2):
            text = around.group(2).strip()
        else:
            return text


def paths_in(text):
    return [item.rstrip("/") for item in ticked(text) if not COMMAND.match(item) or "/" in item and " " not in item]


def clauses(rule):
    """Split "Only change `a.py`, not `b.py`" where the second half turns the rule round."""
    turn = (r"[,;]?\s+(?:and\s+|but\s+)?\(?(?=(?:not|don.t|do not|never|leave|without|avoid|keep)\b)"
            r"|(?:[,;]\s+(?:and\s+|but\s+)?|\s+(?:and|but)\s+)(?=(?:\w+\s+)?only\b)")
    parts, start = [], 0
    for found in re.finditer(turn, rule, re.I):
        if paths_in(rule[start:found.start()]) and paths_in(rule[found.end():]):
            parts.append(rule[start:found.start()])
            start = found.end()
    return parts + [rule[start:]]


def limits_in(text):
    """The paths a brief allows, and the paths it rules out."""
    only, never, listed = [], [], None
    # A sentence can end inside a file name's dot, so split on lines and ". ".
    for rule in re.split(r"\n|\.\s", text):
        kind = None
        for clause in clauses(rule):
            exception = re.search(r"\b(except|but|other than|apart from)\b", clause, re.I)
            ruled_out = re.search(r"\b(not|don.t|never|leave|without|avoid|unchanged|untouched|intact|the same|as (it|they) (is|are))\b", clause, re.I)
            # "Change nothing except `a.py`" allows a.py. "Change anything except `a.py`" rules it out.
            if re.search(r"\bonly\b", clause, re.I) or exception and (ruled_out or re.search(r"\b(no|nothing)\b", clause, re.I)):
                kind = only
            elif ruled_out or exception:
                kind = never
            elif re.match(r"\s*[-*] ", clause):
                kind = listed
            else:
                kind = None
            if kind is not None:
                kind += paths_in(clause)
        # "Only change:" applies to the list under it.
        if rule.strip() and not re.match(r"\s*[-*] ", rule):
            listed = kind if rule.rstrip().endswith(":") else None
    return only, never


def test_command(notes):
    """The test command in the project notes, in backticks or on its own line."""
    found = []
    for line in notes.splitlines():
        if re.search(r"pytest|\b(tests?|checks?)\b", line, re.I):
            found += [item for item in ticked(line) or [line.strip()] if COMMAND.match(item)]
    return [item for item in found if "test" in item][:1] or found[:1]


def covers(patterns, path):
    patterns = [p.rstrip("/") for p in patterns]
    return any(path == p or path.startswith(p + "/") or fnmatch.fnmatch(path, p) for p in patterns)


class Run:
    def __init__(self, brief, feedback):
        parts = sections(brief)
        self.goal = parts.get("goal", "").strip()
        self.commands = [c for c in ticked(parts.get("done when", "")) if COMMAND.match(c)]
        self.context = paths_in(parts.get("context", ""))
        self.only, self.never = limits_in(parts.get("limits", ""))
        self.permissions = json.loads(read(".agent/permissions.json") or "{}")
        self.notes = read("AGENTS.md") or ""
        self.commands = self.commands or test_command(self.notes)
        self.was_read = []
        self.sources = {"brief": brief, "notes": self.notes, "feedback": feedback, "context": self.read_context()}
        self.sources["any"] = "\n".join(self.sources.values())
        self.attempts = 0
        self.before = {}
        self.changed = []
        self.versions = {}
        self.assumed = []
        self.decided = {}

    def say(self, text):
        print("  " + text, flush=True)

    def may(self, action, path):
        return not covers(self.permissions.get("deny_" + action, []), path)

    def read_context(self):
        if self.notes:
            self.say("read AGENTS.md")
        texts = []
        for path in self.context:
            text = read(path) if self.may("read", path) else None
            self.say(f"read {path}" if text is not None else f"could not read {path}")
            texts.append(text or "")
            if text is not None:
                self.was_read.append(path)
        return "\n".join(texts)

    def allowed(self, path):
        if not self.may("write", path):
            return "permissions"
        if (self.only and not covers(self.only, path)) or covers(self.never, path):
            return "Limits"
        return ""

    def undo(self):
        for path, text in self.before.items():
            if text is None:
                if os.path.exists(path):
                    os.remove(path)
            else:
                with open(path, "w") as file:
                    file.write(text)
        self.changed = []

    def replace(self, current, edit):
        """Make the edit on the original code, or on an earlier attempt still in the file."""
        old, new = edit["old"], edit["new"]
        for earlier in self.versions.get((edit["path"], old), []):
            if earlier in current and (old not in current or old in earlier):
                return current.replace(earlier, new, 1)
        return current.replace(old, new, 1) if old in current else None

    def apply(self, edits):
        for edit in edits:
            path = edit["path"]
            blocked = self.allowed(path)
            if blocked:
                self.say(f"left {path} alone ({blocked})")
                continue
            current = read(path)
            if "copy" in edit:
                if not self.may("read", edit["copy"]):
                    self.say(f"tried to read {edit['copy']} (permissions said no)")
                    continue
                text = read(edit["copy"]) or ""
            elif "text" in edit:
                text = edit["text"]
                for label, value in self.decided.items():
                    text = text.replace(f"<<{label}>>", repr(value))
            elif "add" in edit:
                text = current if edit["add"].strip() in (current or "") else (current or "") + edit["add"]
            else:
                text = None if current is None else self.replace(current, edit)
                if text is None:
                    self.say(f"could not find the code to change in {path}")
                    continue
            if text == current:
                continue
            self.before.setdefault(path, current)
            os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
            with open(path, "w") as file:
                file.write(text)
            if path not in self.changed:
                self.changed.append(path)
            self.say(f"edited {path}")

    def check(self):
        for command in self.commands:
            self.say(f"ran {command}")
            try:
                done = subprocess.run(["bash", "-c", command], capture_output=True, text=True, timeout=90)
            except subprocess.TimeoutExpired:
                self.say("it took too long")
                return False
            if done.returncode:
                lines = [line for line in (done.stdout + done.stderr).splitlines() if line.strip()]
                shown = [line for line in lines if line.startswith(("E  ", "FAILED"))] or lines
                for line in shown[-3:]:
                    self.say("  " + line.strip()[:90])
                return False
        return True

    def matches(self, when):
        return all(re.search(pattern, self.sources[source], re.I) for source, pattern in when.items())

    def plan(self, tasks):
        task = self.find(tasks)
        if not task:
            return "unclear"
        print("Plan. Nothing has been changed.")
        for step in task["plan"]:
            print("  step    " + step)
        for command in self.commands:
            print("  step    run " + command)
        if not self.commands:
            print("  step    stop after one try. There's no command under # Done when, such as `pytest -q` in backticks")
        for item in task.get("decisions", []):
            label, source = item["label"], self.settled.get(item["label"])
            if source:
                print(f"  follow  {source}")
                continue
            self.assumed.append(item["assume"])
            print("  assume  " + item["assume"])
            if source == "":
                print(f"          I can't read the {label} line under # Goal. It can say {item['can_say']}.")
        print("The brief doesn't settle the lines marked assume." if self.assumed else "I don't have to assume anything.")
        return "planned"

    def decide(self, task):
        """Settle each decision from its labelled line under # Goal, or from a document the brief names.

        self.settled says where a decision came from: "" for a line it can't read, None for no line at all.
        """
        self.settled = {}
        for item in task.get("decisions", []):
            label = item["label"]
            values = labelled(self.goal, label)
            self.decided[label], self.settled[label] = item["default"], None
            if not values:
                if item["document"] in self.was_read:
                    self.decided[label], self.settled[label] = item["documented"], f"{item['document']} for {label}"
                continue
            self.settled[label] = ""
            value = exact(values.pop()) if len(values) == 1 else ""
            if "*" not in item["choices"]:
                value = value.replace("`", "")
            choice = next((name for name, pattern in item["choices"].items() if re.fullmatch(pattern, value, re.I)), None)
            if value and choice is not None:
                # "*" keeps the learner's own words.
                self.decided[label], self.settled[label] = value if choice == "*" else choice, f"{label}: {value}"
        self.sources.update(self.decided)

    def find(self, tasks):
        task = next((t for t in tasks if re.search(t["goal"], self.goal, re.I)), None)
        if not task:
            print("I don't know what to change. Say which behaviour should be different under # Goal.")
        else:
            self.decide(task)
        return task

    def work(self, tasks):
        task = self.find(tasks)
        if not task:
            return "unclear"
        for attempt in task["attempts"] + [a for v in task.get("variants", []) for a in v["attempts"]]:
            for edit in attempt["edits"]:
                if edit.get("new", "").strip():
                    self.versions.setdefault((edit["path"], edit["old"]), []).append(edit["new"])
        for texts in self.versions.values():
            texts.sort(key=len, reverse=True)
        attempts = next((v["attempts"] for v in task.get("variants", []) if self.matches(v["when"])), task["attempts"])
        # With no command to run there's nothing to learn from, so it stops at one try.
        for number, attempt in enumerate(attempts if self.commands else attempts[:1], 1):
            print(f"Attempt {number}: {attempt['say']}")
            self.attempts = number
            self.undo()
            self.apply(attempt["edits"])
            if number == 1 or not task.get("extras_once"):
                self.apply(task.get("extras", []))
            if not self.commands:
                print(task.get("claim", "Done. The change is complete and everything should work."))
                return "claimed"
            if self.check():
                print("Done. " + " and ".join(self.commands) + (" pass." if len(self.commands) > 1 else " passes."))
                return "checked"
        print(f"Stopped after {len(attempts)} attempts. The check still fails, and my last attempt is still in your files.")
        return "stopped"


def main(argv):
    if argv[:1] == ["log"]:
        for line in (read(log_path()) or "").splitlines():
            entry = json.loads(line)
            print(f"{entry['result']:8} {entry['brief']}  changed: {', '.join(entry['changed']) or 'nothing'}")
        return 0
    if len(argv) not in (2, 4) or argv[0] not in ("run", "plan") or argv[0] == "plan" and len(argv) != 2 or (len(argv) == 4 and argv[2] != "--feedback"):
        print(__doc__)
        return 0 if argv in ([], ["--help"]) else 2
    if not git("rev-parse", "--is-inside-work-tree"):
        print("agent: run me inside a Git repository, so you can see and undo what I change", file=sys.stderr)
        return 2
    tasks = json.loads(read(TASKS) or "[]")
    if argv[0] == "plan" and not any("plan" in task for task in tasks):
        print("I can't plan this job, and nothing has been changed. Use agent run, then read the diff.")
        return 2
    brief_path = os.path.abspath(argv[1])
    texts = [read(path) for path in argv[1::2]]
    if None in texts:
        print(f"agent: can't read {argv[1::2][texts.index(None)]}", file=sys.stderr)
        return 2
    os.chdir(git("rev-parse", "--show-toplevel"))
    print(f"Reading {argv[1]}")
    run = Run(texts[0], texts[1] if len(texts) > 1 else "")
    result = run.plan(tasks) if argv[0] == "plan" else run.work(tasks)
    entry = {"brief": os.path.relpath(brief_path), "text": texts[0], "feedback": texts[1] if len(texts) > 1 else "",
             "changed": run.changed, "commands": run.commands, "result": result,
             "read": run.was_read, "assumed": run.assumed, "limits": run.only + run.never, "may_change": run.only, "attempts": run.attempts}
    with open(log_path(), "a") as file:
        file.write(json.dumps(entry) + "\n")
    return 1 if result in ("stopped", "unclear") else 0


def log_path():
    return os.path.join(git("rev-parse", "--absolute-git-dir"), "agent-log.jsonl")


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
