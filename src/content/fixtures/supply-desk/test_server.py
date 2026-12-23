import json

from supplydesk import store
from supplydesk.server import respond


def desk(count):
    """A database in memory with this many items: Part 00, Part 01, ..."""
    conn = store.connect(":memory:")
    for n in range(count):
        store.add_item(conn, f"P-{n:02d}", f"Part {n:02d}", "parts", n)
    return conn


def test_health():
    assert respond(desk(0), "GET", "/health") == (200, {"status": "ok"})


def test_second_page():
    status, data = respond(desk(25), "GET", "/items?page=2&per_page=10")
    assert status == 200
    assert [item["sku"] for item in data["items"]][:2] == ["P-10", "P-11"]
    assert (data["total"], data["next"]) == (25, 3)


def test_page_must_be_a_number():
    status, data = respond(desk(3), "GET", "/items?page=two")
    assert status == 400
    assert "page" in data["error"]


def test_one_item():
    assert respond(desk(3), "GET", "/items/P-01")[1]["name"] == "Part 01"
    assert respond(desk(3), "GET", "/items/P-99")[0] == 404


def test_add_item_once():
    conn = desk(0)
    body = json.dumps({"sku": "TAPE-1", "name": "Tape", "category": "repair", "quantity": 4}).encode()
    assert respond(conn, "POST", "/items", body)[0] == 201
    assert respond(conn, "POST", "/items", body)[0] == 409
