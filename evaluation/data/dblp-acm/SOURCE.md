# DBLP–ACM provenance

Classic Magellan / DeepMatcher structured citation-matching benchmark
(DBLP vs ACM paper titles).

| File | Role |
|---|---|
| `tableA.csv` | DBLP papers |
| `tableB.csv` | ACM papers |
| `matches.csv` | Gold matches (`idDBLP`, `idACM`) |
| `dblp_acm_raw_data.zip` | Magellan/DeepMatcher raw archive |

Downloaded from:

http://pages.cs.wisc.edu/~anhai/data1/deepmatcher_data/Structured/DBLP-ACM/dblp_acm_raw_data.zip

## Similarity adaptation

The published task is pairwise match/non-match. It is adapted to pool ranking
by `eval/similarity/build-magellan-cases.js`, one generator for all four
suites (see `EVALUATION.md`):

- **query** = DBLP `title`
- **pool** = every distinct ACM `title` — the whole table as a set of
  strings (2230 candidates)
- **intended** = the gold ACM `title`(s) for that query string; one case
  per distinct query (2200 cases, 6 with several gold names).
  Until 2026-09-22 the pool held only the 2 224 matched ACM titles; it is now
  the whole table, per the protocol

Name/title only — not description, price or other attributes.

`tableA.csv` carries Latin-1 bytes (e.g. `Dalí`, `B±Trees`); the generator
falls back to Latin-1 per file when strict UTF-8 fails.
