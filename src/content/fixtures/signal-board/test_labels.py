from signalboard.labels import level_label, station_label


def test_names_line_up():
    assert station_label("Ridge") == "Ridge       "


def test_levels_have_one_decimal():
    assert level_label(845) == "84.5%"
