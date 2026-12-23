---
id: dispatch-return-ledger
kind: code
language: python
title: Publish the return ledger
system: Weekly dispatch
symbol: controller
scene: tests
skills: data-events, data-quality, data-models, python-cli
assessment: true
---

## Briefing

The weekly route review starts in ten minutes. The clerk has a CSV of visits, including late scans, scanner retries and rejected entries. Deliver a reusable report that runs from a terminal.

## Objective

Finish `report(path)` in the supplied program. To run it locally, save the full program as `main.py` and run `python main.py visits.csv` in a Python environment with Pandas installed.

1. The UTF-8 CSV always has a header with user and week, in either order. Ignore extra columns. Trim surrounding spaces from user IDs. Keep case, leading zeros and literal NA. Ignore blank IDs and missing, negative or nonnumeric weeks. Numeric week values are integers.
2. Count a person only once per week. Their cohort is their earliest valid week. Count them as returned only if they appear in the very next week. Include cohorts with zero returns.
3. Return CSV text with the header `cohort,visitors,returned,rate` and one row per cohort in numeric order. Print both counts as integers. Format returned divided by visitors with two decimal places, using Pandas `float_format="%.2f"`. End every line with a newline. An empty report still has its header.
4. Keep the command interface. Success prints only the report and exits 0. A missing file prints `Cannot read visits` to stderr and exits 1. The wrong argument count prints `Usage: main.py VISITS` to stderr and exits 2.

For example, if A and B first visit in week 2 and only A returns in week 3, their row is `2,2,1,0.50`.

## Concept

Define the grain at each stage. A scanner row represents an event. Collapsing repeated scans gives one row per person and week. A cohort summary has one row per first week. A person who skips the next week still belongs in the denominator. Keep the full cohort index when lining up the smaller return counts.

A real report needs an observation window. This exercise reports what has arrived so far. In a live dashboard, mark cohorts whose next week is still in progress before comparing rates.

## Setup

```text
python-pandas-cli
```

## Hints

1. Read the ID column as text with default missing markers disabled. Convert week independently before comparing or sorting it.
2. A group transform can place the first week beside each visit. Reindex the return counts to the complete list of cohorts before division.

## Starter

```python
import sys
import pandas as pd


def report(path):
    # Return the complete CSV report as text.
    return ""


def main(args):
    if len(args) != 1:
        print("Usage: main.py VISITS", file=sys.stderr)
        return 2
    try:
        output = report(args[0])
    except OSError:
        print("Cannot read visits", file=sys.stderr)
        return 1
    sys.stdout.write(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```

## Checks

```python
header = "cohort,visitors,returned,rate\n"
def ledger(text):
    path = "west dock.csv"
    return run_cli([path], {path: text})
expect("Two new visitors", lambda: ledger("user,week\nA,2\nB,2\nA,3\n"), (0, header+"2,2,1,0.50\n", ""))
expect("Late scans and repeated visits", lambda: ledger("user,week\nS,11\nS,10\nS,11\nA,2\nA,4\n"), (0, header+"2,1,0,0.00\n10,1,1,1.00\n", ""))
expect("No visits", lambda: ledger("user,week\n"), (0,header,""))
expect("Usage", lambda: run_cli([]), (2,"","Usage: main.py VISITS\n"))
```

## Hidden checks

```python
expect("Distinct identifiers", lambda: ledger("week,user,src\n0,01,X\n0,1,Y\n0,NA,Z\n1, 01 ,F\n1,NA,H\n1,NA,H\n"), (0,header+"0,3,2,0.67\n",""))
expect("Reject bad rows before assigning cohorts", lambda: ledger("user,week\nA,-2\nA,oops\n  ,4\nB,\nA,5\nA,6\n"), (0,header+"5,1,1,1.00\n",""))
expect("All rows invalid", lambda: ledger("user,week\n,1\nA,no\n"), (0,header,""))
expect("Missing file", lambda: run_cli(["absent.csv"]), (1,"","Cannot read visits\n"))
expect("Extra path", lambda: run_cli(["a","b"]), (2,"","Usage: main.py VISITS\n"))
```

## Solution

```python
import sys
import pandas as pd


def report(path):
    log = pd.read_csv(path, dtype=str, keep_default_na=False)
    log["user"] = log["user"].str.strip()
    log["week"] = pd.to_numeric(log["week"], errors="coerce")
    valid = log["user"].ne("") & log["week"].ge(0)
    visits = log.loc[valid, ["user","week"]].drop_duplicates().copy()
    visits["week"] = visits["week"].astype(int)
    visits["cohort"] = visits.groupby("user")["week"].transform("min")
    total = visits.groupby("cohort")["user"].nunique()
    next_week = visits.loc[visits["week"] == visits["cohort"] + 1]
    kept = next_week.groupby("cohort")["user"].nunique()
    result = total.to_frame("visitors")
    result["returned"] = kept.reindex(total.index, fill_value=0)
    result["rate"] = result["returned"] / result["visitors"]
    return result.reset_index().to_csv(index=False, float_format="%.2f", lineterminator="\n")


def main(args):
    if len(args) != 1:
        print("Usage: main.py VISITS", file=sys.stderr)
        return 2
    try:
        output = report(args[0])
    except OSError:
        print("Cannot read visits", file=sys.stderr)
        return 1
    sys.stdout.write(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```

## Restored

The route review can track return visits without treating repeated scans as new people. Run the report on your own CSV to follow a new cohort.
