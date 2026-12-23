"""What an item is safe for, judged by the load in kg that broke it."""

CLIMB = 2000
HAUL = 500


def grade(kg):
    if kg >= CLIMB:
        return "climb"
    if kg >= HAUL:
        return "haul"
    return "scrap"
