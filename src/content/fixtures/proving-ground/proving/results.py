"""Pulls from the test log: the item, and the load in kg that broke it."""


def parse_line(line):
    """Turn "Blue rope,2200" into ("Blue rope", 2200)."""
    name, kg = line.split(",")
    return name.strip(), int(kg)


def by_item(results):
    """The loads of each item, in the order they were pulled."""
    found = {}
    for name, kg in results:
        found.setdefault(name, []).append(kg)
    return found
