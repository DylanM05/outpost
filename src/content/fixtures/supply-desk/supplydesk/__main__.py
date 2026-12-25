"""Start the service: python3 -m supplydesk --port 8080"""

import argparse
import os

from . import server, store


def main() -> None:
    parser = argparse.ArgumentParser(prog="supplydesk")
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--db", default="supply.db", help="SQLite file to use")
    args = parser.parse_args()

    is_new = not os.path.exists(args.db)
    conn = store.connect(args.db)
    if is_new:
        store.load_csv(conn, "data/items.csv")

    print(f"Supply desk on http://127.0.0.1:{args.port}", flush=True)
    try:
        server.serve(conn, args.port)
    except KeyboardInterrupt:
        print("Closed")


if __name__ == "__main__":
    main()
