---
id: trace-the-gale
kind: terminal
project: weather-post
title: Trace the gale
system: Weather post
symbol: instrument
scene: files
skills: reading-files, modules, debugging
---

## Briefing

“On 2 December the wind took the roof off the tool shed. Why didn't we get a gale warning?” The report shows a wind speed for that day, but there's no `GALE` beside it.

## Objective

In `~/weather-post`, follow the report from `weatherpost/cli.py` to the code that decides whether to issue a gale warning. Leave the files as you found them. Report the file and function that make the decision.

## Concept

Start with `cd ~/weather-post` and `less weatherpost/cli.py`. Look for the loop that prints the days. Read the imports at the top to see where each function comes from. A dot in `from .summary import summarize` means Python looks inside this package.

You met type hints and dataclasses in Flight records. Here they help you read. In `def load(path: str)`, the `: str` is a **type hint**. It tells the reader what to pass, and `->` says what comes back. Python doesn't enforce either. `@dataclass` above a class writes `__init__` for you from the names listed under it, so `Reading("KR", "2026-12-01T08:00", 3.5, 9.0)` fills in the four fields in order.

Open `weatherpost/summary.py` to see what one day holds. Back in the loop, follow that day into the function that chooses the warnings.

You can also search for a word you expect to see in the output. Try `grep -rn GALE .` here. The `-r` looks inside folders and `-n` prints line numbers. Open the matching Python file with `less` and read the whole function around the match.

## Hints

1. In `cli.py`, find the call inside `print` that takes a whole day.
2. Look for that function's name in the imports. Which file defines it?
3. In `weatherpost/alerts.py`, find the line that adds `"GALE"`. The nearest `def` above it gives you the function name.

## Report

Which file and function decide whether a day gets a `GALE` alert? Give both names, for example `cli.py main`.

```text
weatherpost/alerts.py classify
```

## Checks

```python
def decision(text):
    words = re.findall(r"\w+", text.lower())
    return "alerts" in words and "classify" in words

hint = "Name the file as well as the function." if "classify" in answer().lower() else "Find the function that adds GALE to the list."
expect("Where the gale decision is made", answer, "file and function", hint, accept=decision)
```

## Solution

```bash
grep -rn GALE ~/weather-post/weatherpost
```

## Restored

The crew marks the decision in the duty log. Now the next shift knows where to look for the missing warning.
