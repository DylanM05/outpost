"""Read a station log, keeping good readings even on a damaged page."""

from dataclasses import dataclass
from datetime import datetime
from typing import List, Optional, Tuple


@dataclass
class Reading:
    station: str
    time: str
    temp_c: float
    wind_ms: float


def parse_line(line: str) -> Optional[Reading]:
    """Return one reading, or None for an unreadable row."""
    fields = line.strip().split(",")
    if len(fields) != 4:
        return None

    station, time, temp, wind = fields
    if not station:
        return None
    try:
        datetime.fromisoformat(time)
        return Reading(station, time, float(temp), float(wind))
    except ValueError:
        return None


def load(path: str) -> Tuple[List[Reading], int]:
    """Return the readings in file order and the number skipped."""
    readings = []
    skipped = 0
    with open(path) as file:
        next(file, None)  # header
        for line in file:
            reading = parse_line(line)
            if reading is None:
                skipped += 1
            else:
                readings.append(reading)
    return readings, skipped
