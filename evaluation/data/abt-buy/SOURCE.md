# Abt–Buy provenance

Classic product entity-matching benchmark (Magellan / DeepMatcher textual suite).

| File | Role |
|---|---|
| `tableA.csv` | Abt product records |
| `tableB.csv` | Buy.com product records |
| `matches.csv` | Gold matches (`idAbt`, `idBuy`) |
| `abt_buy_raw_data.zip` | Original Magellan/DeepMatcher raw archive |

Downloaded from the DeepMatcher dataset mirror:

https://pages.cs.wisc.edu/~anhai/data1/deepmatcher_data/Textual/Abt-Buy/abt_buy_raw_data.zip

Documented in DeepMatcher Datasets.md (SIGMOD 2018 experimental suite).

## Similarity adaptation

The published task is pairwise match/non-match. It is adapted to pool ranking
by `eval/similarity/build-magellan-cases.js`, one generator for all four
suites (see `EVALUATION.md`):

- **query** = Abt `name`
- **pool** = every distinct Buy `name` — the whole table as a set of
  strings (1079 candidates)
- **intended** = the gold Buy `name`(s) for that query string; one case
  per distinct query (1081 cases, 16 with several gold names).
  Duplicate Buy names are one candidate, not `[id]`-suffixed copies

Name/title only — not description, price or other attributes.
