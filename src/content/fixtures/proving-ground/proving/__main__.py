import sys

from .ratings import grade
from .results import by_item, parse_line

with open(sys.argv[1]) as file:
    results = [parse_line(line) for line in file if line.strip()]
for name, loads in by_item(results).items():
    print(f"{name:14} {min(loads):5} kg  {grade(min(loads))}")
