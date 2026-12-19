from weatherpost.readings import Reading, load, parse_line


def test_good_row():
    row = "KR-RIDGE,2026-12-01T14:00,3.5,8.0"
    assert parse_line(row) == Reading("KR-RIDGE", "2026-12-01T14:00", 3.5, 8.0)


def test_short_row():
    assert parse_line("KR-RIDGE,2026-12-01T14:00,3.5") is None


def test_bad_number():
    assert parse_line("KR-RIDGE,2026-12-01T14:00,n/a,8.0") is None


def test_load_counts_skips():
    readings, skipped = load("data/ridge.csv")
    assert len(readings) == 24
    assert skipped == 2
