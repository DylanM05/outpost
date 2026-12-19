---
id: inspect-the-tally
title: Inspect the tally
system: Weather sensors
symbol: instrument
scene: tests
skills: dictionaries, debugging, reading-code
inspect: stated
---

## Briefing

Three weather stations reported clouds. The board shows only one cloudy report.

## Objective

`count_conditions(reports)` should return a dictionary with a count for each condition. For `["sun", "rain", "rain"]` return `{"sun": 1, "rain": 2}`. An empty list should give `{}`.

## Concept

Trace one key through the dictionary. Follow the code for the first rain report, then for the second. The second time, the key is already there. What value does it hold before the line runs? What should it hold afterwards?

## Hints

1. Which part of the `if` runs the second time you see rain?
2. Compare the two lines that write to `counts`. Which one needs to use the previous count?
3. Change line 5 to `counts[condition] += 1`.

## Starter

```python
def count_conditions(reports):
    counts = {}
    for condition in reports:
        if condition in counts:
            counts[condition] = 1
        else:
            counts[condition] = 1
    return counts


print(count_conditions(["sun", "rain", "rain"]))
```

## Faults

```text
5: A repeat should add one, not reset the count to 1.
```

## Checks

```python
expect("three cloudy reports", lambda: get("count_conditions")(["cloudy", "cloudy", "cloudy"]), {"cloudy": 3})
expect("two conditions", lambda: get("count_conditions")(["sun", "rain", "rain"]), {"sun": 1, "rain": 2})
```

## Hidden checks

```python
expect("no reports", lambda: get("count_conditions")([]), {})
expect("reports apart", lambda: get("count_conditions")(["fog", "sun", "fog"]), {"fog": 2, "sun": 1})
```

## Solution

```python
def count_conditions(reports):
    counts = {}
    for condition in reports:
        if condition in counts:
            counts[condition] += 1
        else:
            counts[condition] = 1
    return counts


print(count_conditions(["sun", "rain", "rain"]))
```

## Restored

The board shows cloud cover at all three stations.
