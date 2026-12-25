from signalboard.board import is_weak, rows


def test_twenty_percent_is_fine():
    assert not is_weak(200)
    assert is_weak(199)


def test_rows_keep_their_order():
    lines = rows([("Ridge", 845), ("Cape", 195)])
    assert lines == ["Ridge        84.5%", "Cape         19.5%  WEAK"]
