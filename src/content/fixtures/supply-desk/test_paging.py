from supplydesk.paging import next_page, offset_of


def test_offset_of_each_page():
    assert offset_of(1, 10) == 0
    assert offset_of(3, 10) == 20


def test_next_page_in_the_middle():
    assert next_page(1, 10, 25) == 2
    assert next_page(2, 10, 25) == 3


def test_no_page_after_the_last():
    assert next_page(3, 10, 25) is None
    assert next_page(2, 10, 20) is None
