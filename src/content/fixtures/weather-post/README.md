# Weather post

Turn a station log into a daily report for the ridge crew.

## Usage

From this folder, run the tests and print the latest log.

    pytest
    python3 -m weatherpost report data/ridge.csv

To use a different log, replace `data/ridge.csv` with its path.
Use one station per log, with this header and one reading per line.

    station,time,temp_c,wind_ms
    KR-RIDGE,2026-12-01T08:00,3.5,9.0

The report lists the low and high temperatures, strongest wind
and any alerts for each day. The last line counts unreadable rows.
Check that count before sending the report down the valley.

## Where things live

- `weatherpost/__main__.py` starts the program.
- `weatherpost/cli.py` reads the command and prints each day.
- `weatherpost/readings.py` loads the log.
- `weatherpost/summary.py` groups readings into days.
- `weatherpost/alerts.py` decides which warnings to send.
- `test_readings.py` checks the log reader.
- `test_summary.py` checks the daily figures.

Known gaps: alerts have no tests yet.
