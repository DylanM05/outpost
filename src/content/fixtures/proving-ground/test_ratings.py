from proving.ratings import grade


def test_strong_gear_can_climb():
    assert grade(2500) == "climb"


def test_climbing_starts_at_two_thousand():
    assert grade(2000) == "climb"
    assert grade(1999) == "haul"


def test_hauling_starts_at_five_hundred():
    assert grade(500) == "haul"
    assert grade(499) == "scrap"
