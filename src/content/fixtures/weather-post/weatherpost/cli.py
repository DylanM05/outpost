"""Command-line weather reports."""

import argparse

from .alerts import classify
from .readings import load
from .summary import summarize


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="weatherpost")
    commands = parser.add_subparsers(required=True)
    report = commands.add_parser("report", help="print a daily bulletin")
    report.add_argument("path", help="station log in CSV format")
    args = parser.parse_args(argv)

    readings, skipped = load(args.path)
    for day in summarize(readings):
        figures = (
            f"{day.day}  low {day.low_c:.1f}  high {day.high_c:.1f}"
            f"  wind {day.max_wind_ms:.1f} m/s"
        )
        print(figures, *classify(day), sep="  ")

    print(f"Skipped {skipped} unreadable lines")
    return 0
