---
id: run-the-post
kind: terminal
project: weather-post
title: Run the weather post
system: Weather post
symbol: instrument
scene: files
skills: reading-files, testing
---

## Briefing

The ridge crew left a weather reporter in `~/weather-post` and went down the valley. The morning bulletin is yours now. There's nobody on the radio to talk you through it.

## Objective

Read `README.md` in `~/weather-post`. Run the tests with `pytest`, then run the report on `data/ridge.csv`. Send the number of unreadable lines in the report box.

## Concept

On a field job you take over a project someone else wrote. Start with one question you can answer by running it. Here's a routine you can reuse.

1. Read the README for the commands. Try `cd ~/weather-post` and `less README.md`. Press `q` to leave the page.
2. Run the tests before you touch anything. That tells you which tests already pass.
3. Run the example. Compare what it prints with what the README promises.

To see how it works, follow one call. The command `python3 -m weatherpost` starts in `weatherpost/__main__.py`. Open that file and see where `main` comes from.

Each step of this job has its own copy of the project. You can come back to your work on any step.

## Hints

1. Look under Usage in `README.md`. Run both commands from the folder that contains the README.
2. Once `pytest` finishes, run `python3 -m weatherpost report data/ridge.csv`.
3. Find the last line starting with `Skipped`. Enter just the number after that word.

## Report

How many lines of `data/ridge.csv` does the report skip as unreadable?

```text
2
```

## Checks

```python
check("You ran the tests", ran("pytest") or any("-m pytest" in args for args in calls("python3")),
      "Run the tests first, the way the README says.")
check("You ran the ridge report", any("weatherpost report" in args and "ridge.csv" in args for args in calls("python3")),
      "Try the report command under Usage in the README.")
expect("The report's skipped count", answer, "2", "Look at the last line of the report.", reveal=False)
```

## Solution

```bash
cd weather-post
cat README.md
pytest
python3 -m weatherpost report data/ridge.csv
```

## Restored

The morning bulletin goes down the valley with a note about the gaps in the log. A reply comes back asking about the wind.
