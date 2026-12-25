# Signal board

Prints the morning signal board for the ridge crew.

    python3 -m signalboard data.csv
    pytest -q

- `signalboard/board.py` turns readings into rows.
- `signalboard/labels.py` formats the names and levels.
- `signalboard/__main__.py` reads the file and prints the rows.
- `docs/levels.md` explains the levels the crew agreed on.
