from proving.results import by_item, parse_line


def test_parse_line():
    assert parse_line("Blue rope,2200\n") == ("Blue rope", 2200)


def test_every_pull_is_kept():
    pulls = [("Blue rope", 2200), ("Old sling", 480), ("Blue rope", 2150)]
    assert list(by_item(pulls).values()) == [[2200, 2150], [480]]
