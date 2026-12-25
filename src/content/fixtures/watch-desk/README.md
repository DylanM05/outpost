# Watch desk

Prints the sheet of who is on watch at the relay.

    python3 -m watchdesk data/roster.csv
    pytest -q

- `watchdesk/times.py` works with clock times such as 07:45.
- `watchdesk/roster.py` says who is on watch at a given time.
- `watchdesk/sheet.py` turns the roster into printed lines.
- `data/roster.csv` is the live roster. The crew edits it by hand.
- `docs/status.md` is the status page. The whole valley can read it.
