"""Names and levels as the board prints them."""

WIDTH = 12


def station_label(name):
    """The station name, padded to the width of its column."""
    return name.ljust(WIDTH)


def level_label(level):
    """A level in tenths of a percent, such as 845, as text such as 84.5%."""
    return f"{level / 10:.1f}%"
