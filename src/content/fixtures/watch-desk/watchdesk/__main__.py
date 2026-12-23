import csv
import sys

from .sheet import sheet

with open(sys.argv[1]) as file:
    roster = [(row["name"], row["start"], row["end"]) for row in csv.DictReader(file)]
for line in sheet(roster):
    print(line)
