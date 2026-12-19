"""Daily figures for a single station."""

from dataclasses import dataclass
from typing import List

from .readings import Reading


@dataclass
class DaySummary:
    day: str
    low_c: float
    high_c: float
    mean_c: float
    max_wind_ms: float


def summarize(readings: List[Reading]) -> List[DaySummary]:
    """Return one summary per day, earliest first."""
    days = {}
    for reading in readings:
        day = reading.time[:10]
        days.setdefault(day, []).append(reading)

    result = []
    for day in sorted(days):
        group = days[day]
        temps = [reading.temp_c for reading in group]
        result.append(DaySummary(
            day=day,
            low_c=min(temps),
            high_c=max(temps),
            mean_c=sum(temps) / len(temps),
            max_wind_ms=max(reading.wind_ms for reading in group),
        ))
    return result
