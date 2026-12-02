# Kyori evaluation

The evaluation behind the numbers in the paper (`paper/paper.md` on the
`joss` branch) and in the library's README: the harness, the baselines, the
generators that adapt the corpora, the significance tests, the efficiency
benchmark, the data they read and the results.

It measures `@wizhut_tech/kyori` 0.8.0 as published on npm, the same code as
tag `v0.8.0` of this repository. This folder is not part of the npm package.

Three dimensions, **similarity**, **distance** and **ranking**, are each
scored through the matching function of the library, against baselines that
are distinct rankers: name-matching methods from the entity-matching
literature for similarity, and for ranking the typeahead libraries an
application would otherwise use (Fuse.js, fuzzysort, match-sorter) plus
`LIKE 'q%' ORDER BY length`. Ties are reported as bands, never broken
alphabetically.

Protocol, contestants, metrics and known problems: [EVALUATION.md](EVALUATION.md).
Current tables, with their reading and caveats: [RESULTS.md](RESULTS.md).

## Run it

The paper's runs used Node.js 26.13.

```bash
cd evaluation
npm install
```

```bash
npm run eval                         # all three dimensions
npm run eval:similarity
npm run eval:distance
npm run eval:ranking

npm run eval:ranking -- --group aqc_train    # the held-out table of the paper (about 20 s)
npm run eval:similarity -- --group dblp_acm
npm run eval:distance -- --group spell
npm run eval:ranking:rules           # the four held-out groups where Kyori's rules decide (about 75 min)
npm run eval:ranking:rules -- --group aqc_train_typo
npm run eval:ranking:rules -- --set aqc      # the same four groups on the test split

npm run eval:significance            # paired tests behind the claims
npm run eval:efficiency              # per-query latency of every contestant (about 15 min)
npm run eval:profile-fold            # share of Kyori's per-candidate time spent folding
```

`package.json` pins every contestant to the exact version measured. To
measure another version of Kyori, change its version there.

| Dimension | Datasets | Contestants |
|---|---|---|
| similarity | hand, Fodors, Abt, Amazon–Google, DBLP–ACM | `kyori`, `damerau`, `jaro_winkler`, `tfidf_cosine`, `soft_tfidf`, `monge_elkan`, `char_cosine` |
| distance | typo/fold/cognitive, Norvig/Birkbeck spell | `kyori`, `damerau`, `jaro_winkler`, `char_cosine` |
| ranking | AmazonQAC test, Mitra-style synth, AmazonQAC train sample (held out); pools are the prefix filter's output | `kyori`, `kyori_dist`, `kyori_sim`, `damerau`, `jaro_winkler`, `startswith`, `char_cosine`, `fuse`, `fuzzysort`, `match_sorter`, `mpc` (train sample only) |

## Layout

| Path | Role |
|---|---|
| `eval/lib.js` | Scorer lists, the shared pool harness, tie-aware metrics |
| `eval/baselines/` | Research baselines (`ir.js`) and the typeahead libraries (`libs.js`) |
| `eval/similarity/` | The Magellan adaptations and hand cases; `build-magellan-cases.js` regenerates the four case files from `data/*/table{A,B}.csv` and `matches.csv` |
| `eval/distance/` | Typo, fold and cognitive cases, and the spelling cases |
| `eval/ranking/` | The AmazonQAC and synthetic groups; `build-pools.js` and `build-rule-pools.js` rebuild `data/*/pools.json` and `data/*/rule-pools.json` |
| `eval/significance.js` | Paired bootstrap intervals and randomisation tests, Holm-corrected |
| `eval/efficiency.js`, `eval/profile-fold.js` | Per-query latency, and the share of it spent folding |
| `data/` | The corpora the scripts read, each with a `SOURCE.md` on its origin and adaptation |

To add a ranker, add one entry to the scorer list in `eval/lib.js`: a name, a
`score(query, candidate)` function and `lowerIsBetter` for the way it sorts.
It becomes one more row in the tables.

## What is not here

The files in this folder are published as they stand in the author's working
tree, unchanged. Three things they mention are not published:

- **Raw upstream files.** Each `data/*/SOURCE.md` lists the original archive
  and where to download it: the four Magellan archives, AmazonQAC's
  `test.parquet`, Norvig's spelling file, and `freq.json`. No script of the
  evaluation reads them. The tables and derived files the scripts do read
  are here.
- **Design notes.** `RESULTS.md` and `EVALUATION.md` point to `versions/` and
  `publications/`, the author's notes on each version of the method and the
  paper sources. The method is described in the library's
  [README](../README.md) and in the paper.
- **The working tree's history.** Commit hashes quoted for earlier tables
  refer to that tree. Where `RESULTS.md` says the library is linked via
  `file:`, here it is installed from the registry; the code is the same.

## Data and licences

The AmazonQAC files (`data/amazon-qac`, `data/amazon-qac-train`,
`data/synth-qac`) are shared under CDLA-Permissive-2.0, whose text is
[`data/CDLA-Permissive-2.0.txt`](data/CDLA-Permissive-2.0.txt). The Magellan
tables and the spelling cases come from public research benchmarks; each
`SOURCE.md` names the origin. The repository's MIT licence covers the code,
not these data.
