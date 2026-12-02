# Fodors–Zagats provenance

Classic restaurant entity-matching benchmark (RIDDLE / Magellan / DeepMatcher).

| File | Role |
|---|---|
| `tableA.csv` | Fodors restaurants (533) |
| `tableB.csv` | Zagats restaurants (331) |
| `matches.csv` | Gold matches (112 pairs) |
| `fodors_zagat_raw_data.zip` | Original Magellan/DeepMatcher raw archive |

Downloaded from the DeepMatcher dataset mirror:

http://pages.cs.wisc.edu/~anhai/data1/deepmatcher_data/Structured/Fodors-Zagats/fodors_zagat_raw_data.zip

Documented in DeepMatcher Datasets.md (SIGMOD 2018 experimental suite).
Original RIDDLE source historically at UT Austin (`restaurant` data).

## Similarity adaptation

The published task is pairwise match/non-match. It is adapted to pool ranking
by `eval/similarity/build-magellan-cases.js`, one generator for all four
suites (see `EVALUATION.md`):

- **query** = Fodors `name`
- **pool** = every distinct Zagats `name` — the whole table as a set of
  strings (331 candidates)
- **intended** = the gold Zagats `name`(s) for that query string; one case
  per distinct query (112 cases, 0 with several gold names)

Name/title only — not description, price or other attributes.
