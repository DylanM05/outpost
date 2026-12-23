---
id: logbook-entry-point
kind: predict
language: python
title: Start a Python script
system: Reading room
symbol: instrument
scene: console
skills: python-cli, reading-code
---

## Briefing

The ridge librarian needs a tool to summarize thousands of pages of field notes. Start by checking how the script enters its main function.

## Objective

Distinguish defining `main` from calling it. Where does the reading room message appear? Type each line exactly as it prints.

## Concept

On a computer with Python 3 installed, create a folder for the project and save the program below as `main.py`. Open a terminal there, check `python3 --version` and run `python3 main.py`. Outpost runs the same program here for your prediction.

Python executes top-level statements in order. Defining a function stores it for later. When a file runs as a script, Python gives `__name__` the value `"__main__"`. An entry guard lets another program import the functions without starting the command.

## Hints

1. The first print inside the function waits for a call.
2. The guard succeeds when this file runs as a script.
3. Follow the unindented lines only: a print, then the guard, which calls `main`, then the last print.

## Program

```python
def main():
    print("reading room")


print("opening")
if __name__ == "__main__":
    main()
print("ready")
```

## Output

```text
opening
reading room
ready
```

## Restored

The librarian can start the tool from a terminal.
