"""Pages of a long list. The first page is page 1."""

from typing import Optional

DEFAULT_PER_PAGE = 10
MAX_PER_PAGE = 50


def offset_of(page: int, per_page: int) -> int:
    """How many rows come before this page."""
    return (page - 1) * per_page


def next_page(page: int, per_page: int, total: int) -> Optional[int]:
    """The number of the following page, or None on the last one."""
    last_row = total - 1
    if page * per_page < last_row:
        return page + 1
    return None


def envelope(items: list, page: int, per_page: int, total: int) -> dict:
    """What the service sends for one page of a list."""
    return {
        "items": items,
        "page": page,
        "per_page": per_page,
        "total": total,
        "next": next_page(page, per_page, total),
    }
