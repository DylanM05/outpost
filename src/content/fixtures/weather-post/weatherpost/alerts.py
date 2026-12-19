"""Warnings for the morning bulletin."""

from typing import List

from .summary import DaySummary

FROST_C = 0
GALE_KMH = 62


def classify(day: DaySummary) -> List[str]:
    """List all warnings that apply to this day."""
    alerts = []
    if day.low_c <= FROST_C:
        alerts.append("FROST")
    if day.max_wind_ms >= GALE_KMH:
        alerts.append("GALE")
    return alerts
