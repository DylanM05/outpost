---
id: match-the-evidence
title: Match the evidence
system: Evidence board
symbol: instrument
scene: tests
skills: interviewing, dictionaries
---

## Briefing

The valley weather service is hiring, and its advert is pinned to the board:

> **You must have:** Python, Git, SQL.
> **Nice to have:** Docker, pytest.

You have a list of finished work. Before you write a word of an application, find out which lines of the advert you can back up with something a reader can open.

## Objective

Write `match_evidence(advert, work)`.

- `advert` is a list of dictionaries such as `{"skill": "SQL", "need": "must"}`. `need` is `"must"` or `"nice"`. Each skill appears once.
- `work` is a list of dictionaries such as `{"title": "Field log", "skills": ["python", "git"], "link": "https://example.com/fieldlog"}`. `link` is `""` when there's nothing to open yet.

Work counts as evidence for a skill when it lists that skill **and** has a link. Compare skill names without regard to case or spaces around them.

Return a dictionary with three keys:

- `"show"` maps each skill you can back up to the title of the first piece of evidence in `work`.
- `"gaps"` lists the `"must"` skills with no evidence.
- `"learning"` lists the `"nice"` skills with no evidence.

Write each skill the way the advert spells it. Keep both lists in the advert's order.

```python
advert = [{"skill": "Python", "need": "must"}, {"skill": "SQL", "need": "must"}, {"skill": "Docker", "need": "nice"}]
work = [{"title": "Field log", "skills": ["python", "git"], "link": "https://example.com/fieldlog"}]
match_evidence(advert, work)
# {"show": {"Python": "Field log"}, "gaps": ["SQL"], "learning": ["Docker"]}
```

## Concept

"Good with Python" is a claim. "Python: see the field log, with tests" is evidence, because the reader can check it.

Read an advert in two passes. First separate what it says is needed from what it says would help. Then look at the work it describes and ask what you've done that's closest. Adverts are written by people, and the wording isn't always precise, so ask when a line is unclear.

A gap is something to know about, not an answer to "should I apply?". This function can't decide that for you. Do be honest about gaps: say what you haven't used yet and what you've done that's nearest to it.

## Hints

1. Take one advert line at a time. What two things must be true of a piece of work before it counts?
2. Clean both names the same way before you compare them, for example with `.strip().lower()`. Keep the original spelling for the answer.
3. For each advert line, loop over `work` and stop at the first match with `break`. If the loop finds nothing, `need` tells you which list gets the skill.

## Starter: guided

```diff
-        if item["link"] and wanted in names:
+        # Can a reader check work that has nothing to open?
+        if wanted in names:
```

## Starter: standard

```python
def match_evidence(advert, work):
    return {"show": {}, "gaps": [], "learning": []}
```

## Starter: challenge

```python
```

## Checks

```python
_advert = [
    {"skill": "Python", "need": "must"},
    {"skill": "Docker", "need": "nice"},
    {"skill": "SQL", "need": "must"},
    {"skill": "pytest", "need": "nice"},
]
_log = {"title": "Field log", "skills": ["python", " PyTest "], "link": "https://example.com/fieldlog"}
_ledger = {"title": "Supply ledger", "skills": ["Python", "SQL"], "link": "https://example.com/ledger"}
expect("Back up a skill with the first match", lambda: get("match_evidence")(_advert, [_log, _ledger]),
       {"show": {"Python": "Field log", "SQL": "Supply ledger", "pytest": "Field log"}, "gaps": [], "learning": ["Docker"]})
expect("With no work, every skill is a gap or something to learn", lambda: get("match_evidence")(_advert, []),
       {"show": {}, "gaps": ["Python", "SQL"], "learning": ["Docker", "pytest"]})
expect("Work with no link isn't evidence yet", lambda: get("match_evidence")(_advert, [dict(_ledger, link="")]),
       {"show": {}, "gaps": ["Python", "SQL"], "learning": ["Docker", "pytest"]})
```

## Hidden checks

```python
expect("A later linked piece can stand in for an unlinked one", lambda: get("match_evidence")(_advert[:1], [dict(_log, link=""), _ledger]),
       {"show": {"Python": "Supply ledger"}, "gaps": [], "learning": []})
expect("Clean the advert's names too, and keep its spelling", lambda: get("match_evidence")([{"skill": " GIT ", "need": "must"}], [{"title": "Beacon", "skills": ["git"], "link": "x"}]),
       {"show": {" GIT ": "Beacon"}, "gaps": [], "learning": []})
expect("Java isn't JavaScript", lambda: get("match_evidence")([{"skill": "Java", "need": "nice"}], [{"title": "Chart", "skills": ["JavaScript"], "link": "x"}]),
       {"show": {}, "gaps": [], "learning": ["Java"]})
expect("An empty advert", lambda: get("match_evidence")([], [_log]), {"show": {}, "gaps": [], "learning": []})
```

## Solution

```python
def find_evidence(skill, work):
    wanted = skill.strip().lower()
    for item in work:
        names = [name.strip().lower() for name in item["skills"]]
        if item["link"] and wanted in names:
            return item["title"]
    return None


def match_evidence(advert, work):
    result = {"show": {}, "gaps": [], "learning": []}
    for line in advert:
        skill = line["skill"]
        title = find_evidence(skill, work)
        if title is not None:
            result["show"][skill] = title
        elif line["need"] == "must":
            result["gaps"].append(skill)
        else:
            result["learning"].append(skill)
    return result
```

## Restored

The board shows three columns: work to point at, gaps to be honest about and things to learn next. Try it with a real advert and the project you shipped.
