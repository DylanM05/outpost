from watchdesk.roster import on_watch

ROSTER = [("Ines", "06:00", "14:00"), ("Mara", "14:00", "22:00")]


def test_a_watch_includes_its_start():
    assert on_watch(ROSTER, "06:00") == ["Ines"]


def test_a_watch_ends_when_the_next_begins():
    assert on_watch(ROSTER, "14:00") == ["Mara"]
