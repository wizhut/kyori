# Amazon–Google provenance

Classic Magellan / DeepMatcher structured product-matching benchmark
(software titles from Amazon vs Google Base).

| File | Role |
|---|---|
| `tableA.csv` | Amazon products |
| `tableB.csv` | Google Base products |
| `matches.csv` | Gold matches (`idAmazon`, `idGoogleBase`) |
| `amazon_google_raw_data.zip` | Magellan/DeepMatcher raw archive |

Downloaded from:

http://pages.cs.wisc.edu/~anhai/data1/deepmatcher_data/Structured/Amazon-Google/amazon_google_raw_data.zip

## Similarity adaptation

The published task is pairwise match/non-match. It is adapted to pool ranking
by `eval/similarity/build-magellan-cases.js`, one generator for all four
suites (see `EVALUATION.md`):

- **query** = Amazon `title`
- **pool** = every distinct Google Base `name` — the whole table as a set of
  strings (3021 candidates)
- **intended** = the gold Google Base `name`(s) for that query string; one case
  per distinct query (1098 cases, 138 with several gold names).
  Google Base lists the same product several times, hence the many multi-gold cases

Name/title only — not description, price or other attributes.

Until 2026-09-22 the case file had been generated from a Google `title`
column, which does not exist (`name` is the column): every pool entry and
every gold name was the empty string plus an id suffix, and the group
scored at chance for every method. The paper draft of August 2026 reported
that as a negative control; it was a bug. Both tables carry Latin-1 bytes; the
generator falls back to Latin-1 per file when strict UTF-8 fails.
