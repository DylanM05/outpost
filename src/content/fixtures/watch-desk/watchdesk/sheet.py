"""The printed watch sheet."""


def sheet(roster):
    """One line for each (name, start, end) in the roster."""
    lines = []
    for name, start, end in roster:
        lines.append(f"{start}-{end} {name}")
    return lines
