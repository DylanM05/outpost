from watchdesk.times import length, to_minutes


def test_minutes_since_midnight():
    assert to_minutes("07:45") == 465


def test_length_of_a_day_watch():
    assert length("06:00", "14:00") == "8h 00m"
