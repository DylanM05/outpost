---
id: gate-the-agent-command
title: Gate the command
system: Permission gate
symbol: controller
scene: tests
skills: agent-workflow, conditionals
---

## Briefing

An agent asked to run `git status; rm -rf notes`. The gate looked at the first two words, saw a harmless command and let it through. Mara wrote the notes out again by hand.

## Objective

Write `decide(command, rules)`. It returns `"allow"`, `"ask"` or `"deny"`.

`rules` is a list of pairs such as `("allow", "git status")`. A rule matches a part of a command when that part starts with the same whole words. `"git status"` matches `git status --short`. `"rm"` doesn't match `rmdir old`.

`parts(command)` is supplied. It splits a line wherever the shell could start another command or use a file, and returns the pieces as a list of strings. `parts("git status; rm -rf notes")` gives `["git status", "rm -rf notes"]`.

Decide like this:

1. If a deny rule matches any part, return `"deny"`. It wins over every other rule, wherever it is in the list.
2. If an ask rule matches any part, or some part matches no rule at all, return `"ask"`.
3. Return `"allow"` when every part is allowed. A command with no parts gets `"ask"`.

## Concept

Many coding agents let you choose what they may do without you, what needs your yes, and what's never allowed. Two habits make those lists work:

- **Deny wins.** You can allow `git` in general and still deny `git push`.
- **Unknown means ask.** You can't list every dangerous command. `sudo rm`, `/bin/rm` and a script that calls `rm` all look different from `rm`. If anything unlisted has to ask, you only need to list what you trust.

Give an agent the least it needs for the job. This is called **least privilege**. Reading files and running tests cover a lot of work. If you're asked about the same safe command ten times a day, allow it, or you'll start saying yes without reading.

This gate shows the idea and isn't strong enough to rely on. An allowed command can do harm too: `pytest` runs whatever code is in the tests. Real setups add walls outside the agent, such as a container with no access to your keys.

## Hints

1. A command is only as safe as its most dangerous part. Look at every part before you answer `"allow"`.
2. To compare whole words, split both texts: `part.split()[:len(words)] == words`, where `words = rule.split()`.
3. For each part, collect the answers of all matching rules in a list. If `"deny"` is in it, return `"deny"`. If it's empty or holds `"ask"`, remember that you have to ask, and keep going: a later part may still be denied.

## Provided

```python
import re


def parts(command):
    """The pieces of a shell line, split where a command or file name can start."""
    pieces = re.split(r"\$\(|[;|&<>()`\n]", command)
    return [piece.strip() for piece in pieces if piece.strip()]
```

## Starter: guided

```diff
-    for part in parts(command):
+    # Does the first part speak for the whole line?
+    for part in parts(command)[:1]:
```

## Starter: standard

```python
def decide(command, rules):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
RULES = [("allow", "git"), ("allow", "pytest"), ("allow", "ls"), ("ask", "git commit"), ("deny", "git push"), ("deny", "rm")]

def ask(command, rules=RULES):
    return get("decide")(command, list(rules))

expect("git status --short", lambda: ask("git status --short"), "allow")
expect("git push origin main", lambda: ask("git push origin main"), "deny", "A deny rule wins over an allow rule that also matches.")
expect("curl example.org", lambda: ask("curl example.org"), "ask", "No rule matches, so ask.")
expect("git status; rm -rf notes", lambda: ask("git status; rm -rf notes"), "deny", "The line holds two commands. Check each part.")
```

## Hidden checks

```python
expect("rmdir old", lambda: ask("rmdir old"), "ask", "Compare whole words. rmdir isn't rm.")
expect("git commit -m x", lambda: ask("git commit -m x"), "ask")
expect("an unknown part before a denied one", lambda: ask("curl example.org && rm notes"), "deny", "Look at every part before you settle on ask.")
expect("a command inside another", lambda: ask("ls $(rm -rf notes)"), "deny")
expect("output into a file", lambda: ask("git log > ~/.bashrc"), "ask")
expect("two allowed commands", lambda: ask("ls && pytest -q"), "allow")
expect("deny listed first", lambda: ask("git push", [("deny", "git push"), ("allow", "git")]), "deny")
expect("deny wins over ask on the same command",
       lambda: ask("git push --force", [("ask", "git push"), ("deny", "git push --force")]), "deny", "Both rules match this part. Deny wins over ask as well.")
expect("ask listed before allow", lambda: ask("git commit", [("ask", "git commit"), ("allow", "git")]), "ask")
expect("rm with sudo in front", lambda: ask("sudo rm -rf notes"), "ask")
expect("an empty line", lambda: ask("  "), "ask")
expect("no rules", lambda: ask("ls", []), "ask")
```

## Solution

```python
def decide(command, rules):
    answer = "allow" if parts(command) else "ask"
    for part in parts(command):
        found = []
        for verdict, rule in rules:
            words = rule.split()
            if part.split()[:len(words)] == words:
                found.append(verdict)
        if "deny" in found:
            return "deny"
        if not found or "ask" in found:
            answer = "ask"
    return answer
```

## Restored

The gate stops the next `rm` halfway along the line. Mara keeps a copy of her notes in Git all the same.
