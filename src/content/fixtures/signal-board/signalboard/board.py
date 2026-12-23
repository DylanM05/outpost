"""Rows for the signal board."""

from .labels import level_label, station_label

WEAK = 200


def is_weak(level):
    return level < WEAK


def rows(readings):
    """One line for each (station, level) pair, in the order given."""
    lines = []
    for station, level in readings:
        mark = "  WEAK" if is_weak(level) else ""
        lines.append(f"{station_label(station)} {level_label(level)}{mark}")
    return lines
