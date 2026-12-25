from watchdesk.sheet import sheet


def test_one_line_for_each_watch():
    assert sheet([("Ines", "06:00", "14:00")]) == ["06:00-14:00 Ines"]
