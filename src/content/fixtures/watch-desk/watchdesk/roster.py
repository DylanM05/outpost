"""Who is on watch."""

from .times import to_minutes


def on_watch(roster, clock):
    """Names on watch at a time. A watch includes its start but not its end."""
    now = to_minutes(clock)
    names = []
    for name, start, end in roster:
        if to_minutes(start) <= now < to_minutes(end):
            names.append(name)
    return names
