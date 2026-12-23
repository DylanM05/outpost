"""Clock times as the watch desk uses them."""


def to_minutes(clock):
    """Minutes since midnight for a time such as 07:45."""
    hours, minutes = clock.split(":")
    return int(hours) * 60 + int(minutes)


def length(start, end):
    """How long a watch lasts, as text such as 8h 00m."""
    minutes = to_minutes(end) - to_minutes(start)
    return f"{minutes // 60}h {minutes % 60:02}m"
