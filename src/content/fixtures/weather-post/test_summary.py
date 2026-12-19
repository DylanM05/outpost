from weatherpost.readings import Reading
from weatherpost.summary import summarize


def sample():
    return [
        Reading("KR", "2026-12-02T10:00", 4, 8),
        Reading("KR", "2026-12-01T10:00", -1, 4),
        Reading("KR", "2026-12-02T11:00", 6, 13),
    ]


def test_grouping_by_day():
    days = summarize(sample())
    assert [day.day for day in days] == ["2026-12-01", "2026-12-02"]


def test_low_high_mean():
    day = summarize(sample())[1]
    assert (day.low_c, day.high_c, day.mean_c) == (4, 6, 5)


def test_max_wind():
    assert summarize(sample())[1].max_wind_ms == 13
