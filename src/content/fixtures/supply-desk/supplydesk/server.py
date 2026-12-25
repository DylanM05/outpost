"""HTTP on one side, the store on the other."""

import json
import sqlite3
from http.server import BaseHTTPRequestHandler, HTTPServer
from typing import Tuple
from urllib.parse import parse_qs, unquote, urlsplit

from . import store
from .paging import DEFAULT_PER_PAGE, MAX_PER_PAGE, envelope, offset_of


class BadRequest(Exception):
    """The client sent something we can't use. The message goes in the answer."""


def whole_number(query: dict, name: str, default: int) -> int:
    """Read a query option that must be 1 or more."""
    text = query.get(name, [str(default)])[-1]
    if not (text.isascii() and text.isdigit()) or int(text) < 1:
        raise BadRequest(f"{name} must be a whole number of 1 or more")
    return int(text)


def list_items(conn, query: dict) -> Tuple[int, dict]:
    page = whole_number(query, "page", 1)
    per_page = min(whole_number(query, "per_page", DEFAULT_PER_PAGE), MAX_PER_PAGE)
    items = store.list_items(conn, per_page, offset_of(page, per_page))
    return 200, envelope(items, page, per_page, store.count_items(conn))


def add_item(conn, body: bytes) -> Tuple[int, dict]:
    try:
        data = json.loads(body)
    except ValueError:
        raise BadRequest("the body must be JSON")
    if not isinstance(data, dict):
        raise BadRequest("the body must be a JSON object")
    for field in ("sku", "name", "category"):
        if not isinstance(data.get(field), str) or not data[field].strip():
            raise BadRequest(f"{field} must be text")
    if type(data.get("quantity")) is not int or data["quantity"] < 0:
        raise BadRequest("quantity must be a whole number of 0 or more")
    try:
        return 201, store.add_item(conn, data["sku"], data["name"], data["category"], data["quantity"])
    except sqlite3.IntegrityError:
        return 409, {"error": f"{data['sku']} already exists"}


def respond(conn, method: str, target: str, body: bytes = b"") -> Tuple[int, dict]:
    """Answer one request with a status code and data to send as JSON."""
    url = urlsplit(target)
    query = parse_qs(url.query, keep_blank_values=True)
    try:
        if method == "GET" and url.path == "/health":
            return 200, {"status": "ok"}
        if method == "GET" and url.path == "/items":
            return list_items(conn, query)
        if method == "POST" and url.path == "/items":
            return add_item(conn, body)
        if method == "GET" and url.path.startswith("/items/"):
            item = store.get_item(conn, unquote(url.path[len("/items/"):]))
            return (200, item) if item else (404, {"error": "no such item"})
        return 404, {"error": "not found"}
    except BadRequest as problem:
        return 400, {"error": str(problem)}


class Handler(BaseHTTPRequestHandler):
    conn = None

    def answer(self) -> None:
        length = int(self.headers.get("Content-Length") or 0)
        status, data = respond(self.conn, self.command, self.path, self.rfile.read(length))
        payload = (json.dumps(data) + "\n").encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    do_GET = do_POST = answer


def serve(conn, port: int) -> None:
    Handler.conn = conn
    HTTPServer(("127.0.0.1", port), Handler).serve_forever()
