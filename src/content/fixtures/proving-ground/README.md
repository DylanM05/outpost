# Proving ground

The crew pulls ropes and anchors until they break, then prints what each one is safe for.

    python3 -m proving results.csv
    pytest -q

- `results.csv` has one pull on each line: the item, then the load in kg that broke it.
- `proving/results.py` reads the pulls and groups them by item.
- `proving/ratings.py` turns a load into a grade. The crew agreed on these limits: 2000 kg or more to climb on, 500 kg or more to haul with.
- `proving/__main__.py` prints the weakest pull of each item with its grade.
