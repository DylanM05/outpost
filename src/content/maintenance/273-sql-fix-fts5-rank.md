---
id: maintenance-sql-fix-fts5-rank
language: sql
title: Fix an FTS5 BM25 query that sorted scores in the wrong direction
system: Search vault
symbol: instrument
scene: tests
skills: sql-fulltext-analytics
reviewSkill: sql-fulltext-analytics
prerequisite: sql-cohort-retention-sql
---

## Briefing

An FTS5 search query is sorting by `bm25(logs_fts) DESC`, putting the *least* relevant match at the top! Remember: SQLite's `bm25()` returns **negative** scores where more negative = better match.

## Objective

Fix the `ORDER BY` direction so the most relevant `'valve'` match appears first (tie-breaking by `log_id ASC`).

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Compare the scores of the two matches. Which direction puts the smaller score first?

## Setup

```sql
CREATE VIRTUAL TABLE logs_fts USING fts5(log_id UNINDEXED, body);

INSERT INTO logs_fts (log_id, body) VALUES
  ('L-1', 'Checked perimeter fence, minor valve rattle near gate nine'),
  ('L-2', 'Valve pressure valve seal valve replaced urgently'),
  ('L-3', 'Routine battery sweep nominal');
```

## Starter

```sql
SELECT log_id
FROM logs_fts
WHERE logs_fts MATCH 'valve'
ORDER BY bm25(logs_fts) DESC, log_id ASC;
```

## Checks

```python
expect(
    "places the highest-relevance BM25 match first",
    lambda: [columns, rows],
    [["log_id"], [["L-2"], ["L-1"]]],
)
```

## Hidden checks

```python
def _tied_scores():
    conn.execute("INSERT INTO logs_fts SELECT 'L-0', body FROM logs_fts WHERE log_id = 'L-2'")
    return run_user_sql()

expect("breaks equal BM25 scores by ascending log ID", _tied_scores, [["L-0"], ["L-2"], ["L-1"]])
```

## Solution

```sql
SELECT log_id
FROM logs_fts
WHERE logs_fts MATCH 'valve'
ORDER BY bm25(logs_fts) ASC, log_id ASC;
```

## Restored

Search vault BM25 ordering fixed — the strongest matches now surface first.
