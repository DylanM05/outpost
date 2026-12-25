---
id: logbook-field-report
kind: code
language: python
title: Deliver the field report
system: Librarian delivery
symbol: controller
scene: tests
skills: python-cli, python-text, dictionaries, sorting
assessment: true
---

## Briefing

The librarian has received the first crate of scanned notes. Deliver one Python program that can analyze any of the files and send a complete report to the label printer.

## Objective

Write a complete Python script. Run it with `python3 main.py PATH`. The checks invoke it with temporary files.

1. Require exactly one path. Otherwise write `Usage: main.py PATH` to standard error and exit 2.
2. Read the file as UTF-8. On a file or decoding error write `Cannot read PATH` to standard error with the supplied path and exit 1. Both error cases must leave standard output empty.
3. Print `File PATH` with the original path, then `Words N` on the next line. Count whitespace-separated words, including groups of digits or punctuation.
4. Lowercase the full text. Count only alphabetic characters using `isalpha()`. Print one line per distinct letter with the letter, one space and the frequency. Sort by descending frequency and break ties by ascending Python string order. For an empty file print just the two headings. Finish successfully with no diagnostics.

Every line ends in one newline. For `notes.txt` containing `Bee! bee 7` the report is

```text
File notes.txt
Words 3
e 4
b 2
```

After passing, download the project from your Dossier. In its folder, run `python3 logbook-field-report.py "my notes.txt"` with a UTF-8 file of your own. Try redirecting the report into a separate file with `> report.txt`.

## Concept

Keep reading and error handling at the command boundary. Word counting and letter counting use different rules, so give each the original document. Build rows from the letter histogram only after the full file has been read. The same functions can analyze a one-line note or a long field journal.

The starter ends with `sys.exit(main())`, so whatever `main` returns becomes the exit status. `return 2` inside `main` ends the program with status 2. Returning `0`, or nothing at all, means success. Replace `pass`, which does nothing, with your code.

## Setup

```text
python-cli
```

## Hints

1. Validate the argument count before opening the path.
2. Use one pass for the letter histogram and sort its keys after counting.
3. Print errors to stderr and use a nonzero exit status.

## Starter

```python
import sys


def main():
    pass


if __name__ == "__main__":
    sys.exit(main())
```

## Checks

```python
expect("Full report", lambda: run_cli(["notes.txt"], {"notes.txt": "Bee! bee 7"}), (0, 'File notes.txt\nWords 3\ne 4\nb 2\n', ''))
expect("Ties and spacing", lambda: run_cli(["logs/a b"], {"logs/a b": " Z\tA\n\nz a "}), (0, 'File logs/a b\nWords 4\na 2\nz 2\n', ''))
expect("No argument", lambda: run_cli([]), (2, '', 'Usage: main.py PATH\n'))
expect("Missing volume", lambda: run_cli(["lost"]), (1, '', 'Cannot read lost\n'))
```

## Hidden checks

```python
expect("Empty volume", lambda: run_cli(["zero"], {"zero": ""}), (0, 'File zero\nWords 0\n', ''))
expect("Unexpected argument", lambda: run_cli(["x", "y"], {"x": ""}), (2, '', 'Usage: main.py PATH\n'))
expect("Bad encoding", lambda: run_cli(["raw"], {"raw": b"\xff"}), (1, '', 'Cannot read raw\n'))
expect("Non-Latin letters", lambda: run_cli(["é"], {"é": "É水, é! 77 ... 水"}), (0, 'File é\nWords 5\né 2\n水 2\n', ''))
expect("Full journal", lambda: run_cli(["long"], {"long": "Rain rain! " * 5000}), (0, 'File long\nWords 10000\na 10000\ni 10000\nn 10000\nr 10000\n', ''))
```

## Solution

```python
import sys


def report(path, text):
    print(f"File {path}")
    print(f"Words {len(text.split())}")
    counts = {}
    for ch in text.lower():
        if ch.isalpha():
            counts[ch] = counts.get(ch, 0) + 1
    for ch in sorted(counts, key=lambda key: (-counts[key], key)):
        print(ch, counts[ch])


def main():
    if len(sys.argv) != 2:
        print("Usage: main.py PATH", file=sys.stderr)
        return 2
    path = sys.argv[1]
    try:
        with open(path, encoding="utf-8") as stream:
            text = stream.read()
    except (OSError, UnicodeError):
        print(f"Cannot read {path}", file=sys.stderr)
        return 1
    report(path, text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

## Restored

The printer delivers a clean shelf report for each volume. The librarian files the first crate without opening a single document by hand.

## Explain

Suppose the letters are sorted with `key=lambda letter: (-counts[letter], letter)`. Why the minus sign?

Model answer: `sorted` puts smaller keys first. For example, `-4` comes before `-2`, so a letter counted four times comes before one counted twice. Equal counts leave Python to compare the letters in their usual string order.

1. It sorts the letters Z to A.
   Why not: The minus sign changes only the count, so `a` still comes before `b` when they tie.
2. It drops letters that appeared zero times.
   Why not: Letters that never appear are never added to `counts`.
3. It does the same as sorting by `(counts[letter], letter)` with `reverse=True`.
   Why not: `reverse=True` reverses both parts, so `b` would come before `a` when they tie.
4. (correct) It puts the highest counts first while ties stay in ascending string order.
