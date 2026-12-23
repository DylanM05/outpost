import csv
import sys

from .board import rows

with open(sys.argv[1]) as file:
    readings = [(row["station"], int(row["level"])) for row in csv.DictReader(file)]
for line in rows(readings):
    print(line)
