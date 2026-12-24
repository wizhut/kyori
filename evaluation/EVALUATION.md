# Kyori evaluation protocol

Three library surfaces → three eval dimensions. Scores are never compared
across methods; only where the intended lands is — and where it lands is a
distribution, because ties are real (see Metrics).

The Kyori contestant is **v8**, `@wizhut_tech/kyori` 0.7.0 ([`versions/v8.md`](versions/v8.md); the whole algorithm: [`versions/algorithm.md`](versions/algorithm.md)).

| Dimension | Library API | “Better” | Question |
|---|---|---|---|
| **Similarity** | `similarity(a, b)` | higher | Which candidate *resembles* the query most? |
| **Distance** | `distance(a, b)` | lower | Which candidate is *closest* (edits + cognitive gap)? |
| **Ranking** | native ranking key / `rank()` | first | In what order should a *filtered* list appear for a typed prefix? |

Run: `npm run eval` (all), or `eval:similarity` / `eval:distance` / `eval:ranking`.
Filter with `--group <name>`; detail with `--verbose`.

## Contestants

Every row in a table is a different ranker. Rows that were the same ranker
under two names, or that could not place, are gone.

### Library methods (`@wizhut_tech/kyori`)

| Method | Similarity | Distance | Ranking key |
|---|---|---|---|
| `kyori` | word Jaccard after fold, a word that starts another sharing the part it covers (0.8.0; plain Jaccard before) | cognitive + edit cost | `rankKey`: distance, then length (shorter first) |
| `kyori_dist` | — | — | distance alone, without the length tie-break: the tie-breaker ablation |
| `kyori_sim` | — | — | `kyori.similarity` used as a sort key: the ablation the three-contract API rests on |
| `damerau` | `1 − d/maxLen` | OSA Damerau–Levenshtein | distance |
| `jaro_winkler` | native JW | `1 − sim` | similarity |

Levenshtein is not a separate row — it differs from Damerau by transpositions
only and was identical to three decimals everywhere. Hamming needs equal
lengths and was ineligible on most pairs.

### Research baselines (`eval/baselines/`, not shipped in the npm package)

Every baseline folds text the way Kyori does (diacritics stripped, lowercase,
dashes to spaces), so rows differ in scoring, not in preprocessing.

| Baseline | Dimension | Idea |
|---|---|---|
| `tfidf_cosine` | similarity | TF–IDF cosine over word tokens (Cohen, Ravikumar & Fienberg 2003) |
| `soft_tfidf` | similarity | Soft TF–IDF: a query token may match its closest candidate token when Jaro–Winkler > 0.9 |
| `monge_elkan` | similarity | mean over query tokens of the best Jaro–Winkler token match |
| `char_cosine` | all three | character 3-gram TF–IDF cosine — the pg_trgm / soft-match role, no model |
| `startswith` | ranking | `LIKE 'q%' ORDER BY length` — the zero-library baseline |
| `fuse` | ranking | Fuse.js 7 (Bitap). `threshold: 1` so it scores the pool instead of filtering it a second time; otherwise defaults |
| `fuzzysort` | ranking | fuzzysort 4 (subsequence match); no match → ineligible |
| `match_sorter` | ranking | match-sorter 8. The tier (equal > starts-with > word-starts-with > contains > acronym > fuzzy) is the key; ties inside a tier are real |
| `mpc` | ranking | most popular completion (Bar-Yossef & Kraus 2011): prefix matches ordered by Amazon's train-split `popularity`. Runs only on `aqc_train`, the group that carries that signal; its rows say how many cases it covered |

Removed, and why: `prefix_tree`, `prefix_pop` and `query_lm` were one ranker
(a popularity gate behind a prefix test) whose popularity counts were the test
split's own answer frequencies; `contains` was `startswith` with an extra tier;
`bm25` and `token_jaccard` were `kyori_sim` to three decimals on short
strings. The most-popular-completion row uses Amazon's own train-split
popularity, never the test labels, which is why it exists only for `aqc_train`.

## Metrics

For a case (query, intended set, pool) a method puts `better` candidates
strictly ahead of the intended and leaves it in a tie group with `k` others.
The rank is a distribution, and every metric is its expectation under random
order inside the tie group:

- **Top-1**, **MRR**, **MRR@10**, **Success@10** — expected values. The
  cutoff is 10 because an autocomplete list shows about ten rows.
- **[worst best]** — the MRR band that a tie policy alone can move. A wide
  band means the method did not decide the order.
- **ties** — share of cases in which the intended is tied.

Shipped tie-breakers are not credited: `kyori.rank` and match-sorter both fall
back to alphabetical order, and alphabetical order is not a ranking signal.

### Significance

`npm run eval:significance` (`eval/significance.js`) tests the comparisons
the results rest on. The unit is a case: the difference between two
methods' expected reciprocal ranks on the same case, so the mean difference
is the difference in MRR. Each comparison reports a 95% percentile interval
from a paired bootstrap over cases (10 000 resamples) and the p-value of a
two-sided paired randomization test (10 000 sign flips), Holm-adjusted
across the family; the generator is seeded, so the numbers reproduce.
Per-case data comes from each harness's `--dump <file>` option, cached in
`eval/.dumps/` (gitignored); `--fresh` recomputes it, the similarity
harness takes several minutes and the rules harness over an hour. The
family is one: the 19 comparisons of the filtered pools, the similarity
suites and spelling, plus Kyori against the nine other string contestants
and `mpc` on each of the four groups where the rules decide (59 in all
since 2026-10-19), so adding a group moves every row's adjusted value.
Two further families stand apart from it, each Holm-adjusted on its own:
the candidate v8 cost against v7, char cosine and Fuse.js on the train
groups it was designed on (27 rows), and its run-once confirmation on the
test split's rules groups (30 rows, `--v8` prints both;
`versions/v8-experiment.md`).

### Efficiency

`npm run eval:efficiency` (`eval/efficiency.js`, run under
`node --expose-gc`) measures what each contestant costs per query, the way
an application pays it: rank the whole pool — per-pool preparation when the
pool changes (Fuse.js builds its index per pool), one score per candidate,
and a numeric sort by the method's key. Corpus-wide preparation (IDF
tables, vectors) is timed once, outside that region, with the heap it
retains. Two workloads: **A**, the 11 607 `aqc_train` pools (typed prefix 4
characters and candidates 19 at the median, a new pool per query); **B**,
Abt–Buy, 1 081 names against one fixed 1 079-name pool (about 50 characters
on both sides). One untimed warm-up pass per method and workload, then three
timed passes with the method order rotated and a full GC before each;
reported are the median and 95th-percentile latency per query over all
timed passes, and throughput in candidate pairs per microsecond. One process
on one core; the machine and Node version are printed with the results, and
`--limit N` runs a quick subset.

## Case design by dimension

### Ranking (`eval/ranking/`)

The job is `ORDER BY` after `WHERE`, so the pool is exactly what a
typo-tolerant prefix filter returns from the catalog — nothing planted,
nothing sampled ([`build-pools.js`](eval/ranking/build-pools.js)):

- a candidate passes if its folded form starts with the folded prefix, or
  its leading window is within one OSA edit of it; the allowance is 0 for
  prefixes of one or two characters (Elasticsearch `AUTO`);
- a case is evaluated only if the intended passed the filter — otherwise the
  filter lost it, not the ranker, and it is counted as a **filter miss** —
  and only if the pool has at least two candidates, because a sole match
  needs no ordering (counted as **single**);
- results are also bucketed by pool size, because ordering nine completions
  and ordering nine hundred are different jobs. Pools past ~1000 (one- and
  two-character prefixes) are where string scoring alone cannot help; that
  is the popularity regime, and it is reported, not hidden.

Substring matching (`LIKE '%q%'`) is deliberately not in the filter: on
AmazonQAC it rescues 1.5% of intendeds and multiplies short-prefix pools by
eight.

- **aqc** — AmazonQAC official test split: 20 000 natural typed prefixes,
  11 440 evaluated (filter recall 84.3%, 5 419 sole matches).
- **synth** — 5 000 Mitra & Craswell–style synthetic prefixes over the same
  catalog, 4 414 evaluated. Same catalog, same filter: not independent
  evidence, kept for the synthetic-prefix protocol.
- **aqc_train** — 20 000 rows sampled (seed 20260922) from three row groups
  of one **train** shard, one typed prefix per row as in the test split;
  11 607 evaluated (filter recall 86.3%, 5 659 sole matches). Kyori's design
  never saw these rows, so this is the held-out confirmation of anything the
  test pools suggested. It carries Amazon's per-term popularity, which is
  what `mpc` ranks by. Provenance: `data/amazon-qac-train/SOURCE.md`.

The hand-built prefix/phrase pools are gone: they were v1–v4's own worked
examples.

#### Where the rules decide (`eval/ranking/build-rule-pools.js`, 2026-10-19)

On the prefix filter's pools every surviving candidate starts with the typed
prefix or is one edit from it, so Kyori's rule 3 gives nearly all of them
cost 0 and the order falls to the length tie-break: on `synth` Kyori and
`startswith` are the same ranker row for row. The four groups below, all on
the held-out train sample, put the ranker where rules 2, 3 and 4 order the
candidates. Each is still what a filter returns — nothing planted, nothing
sampled — and runs under `npm run eval:ranking:rules` (about 75 minutes,
most of it the whole-catalogue groups; `--group` picks one). The
first-character and substring pools are not stored as index lists (they
would be 100–200 MB); `rule-pools.json` records each case with the size its
filter returned, and the loader runs the same filter again and refuses a
size that differs.

- **aqc_train_all** — no filter: every one of the 20 000 queries is ranked
  over the whole catalogue of 18 846 terms, the job `KyoriIndex.search`
  does. The catalogue is closed, so every case is evaluated. Bucket = what
  the prefix filter would have returned for the query: `0 miss` (2 734, the
  intended would have been lost), `1 sole` (5 659, the intended alone) or
  its pool size. Fuse.js, fuzzysort and match-sorter rank the same list; a
  candidate a library refuses to match is ineligible and sorts last, tied
  with the other refusals, as on the filter pools. Caveats: the `1 sole`
  bucket asks the ranker to put the one prefix match ahead of 18 845 others
  and the `0 miss` bucket is the typo group; the string methods'
  whole-catalogue order is dominated by prefix matches and ties among the
  rest, so the 2–9 … 1000+ buckets should read against the same buckets of
  `aqc_train`, where the filter had already removed the non-matches.
- **aqc_train_initial** — `LIKE 'c%'` on the first folded character: a
  looser filter than the ranker's own tolerance, so rule 3's allowance and
  rule 4 decide inside the pool (mean 1 062 candidates). The usual
  evaluation rules: the intended must share the character (968 do not:
  filter recall 95.2%) and the pool must hold two or more (always, here).
  Bucket = pool size. Caveat: pools are the catalogue's letter frequencies,
  so nearly every case is in the 200–999 or 1000+ band.
- **aqc_train_substring** — `LIKE '%q%'` on the folded query, the filter
  kept out of the prefix pools above. Over the prefix filter it rescues 378
  intendeds (1.9% of the 20 000; 233 of them in pools of two or more) and
  loses 1 236 (6.2%: the ones the prefix filter tolerated a typo for, which
  a substring test cannot), so its recall is 82.0% against 86.3%, and the
  two together pass 88.2%. 10 346 evaluated (3 592 misses, 6 062 sole
  matches), mean pool 1 859 against 271 for the prefix filter. Inside such a
  pool a prefix match (rule 3, cost 0) competes with later-word and
  mid-word occurrences (rule 4), which is where match-sorter's tiers and
  Fuse.js's location weighting also have something to say. Bucket = pool
  size. Caveat: a one-character query matches most of the catalogue, so the
  1000+ band is large.
- **aqc_train_typo** — the 2 734 cases the prefix filter dropped because
  the intended did not pass it, each ranked over the whole catalogue: the
  typo regime, and the only place v6's prefix edit distance and v7's
  three-character threshold can show. Bucket = the prefix edit distance
  from the folded query to the folded intended (the fewest OSA edits to any
  of its prefixes): 158 at 1 edit (all one- or two-character queries, where
  the filter allows none), 490 at 2, 363 at 3, 1 723 at 4 or more. Kyori's
  rule 3 reaches the intended — same first character and within ⌊|q|/3⌋
  edits — in 1 116 of them; in 931 the first character differs, which rule
  3 never tolerates, and the rest are beyond its allowance. Caveats: it is
  the `0 miss` bucket of `aqc_train_all` read by edit count, so it is not
  independent of that group; the 4+ band is mostly a rephrased search
  (1 566 of its 1 723 intendeds share a whole word with the query, 475 are
  shorter than it), which token overlap recovers and a prefix rule cannot;
  and `mpc` and `startswith` are at chance here by construction, since
  the intended never starts with the query. `node eval/ranking/typo-split.js`
  reads the run's dump and splits the group by whether rule 3 reaches the
  intended.

The `mpc` row runs on all four (they carry the train popularity) and is the
same ranker as on `aqc_train`: prefix matches by popularity, everything else
ineligible.

**The same four groups exist on the official test split** since 2026-10-21
(`node eval/ranking/build-rule-pools.js --set aqc` →
`data/amazon-qac/rule-pools.json`; `aqc_all`, `aqc_initial`,
`aqc_substring`, `aqc_typo`; `npm run eval:ranking:rules -- --set aqc`),
built as the run-once confirmation of v8, which was designed on the train
groups (`versions/v8-experiment.md`, *Confirmation on the test split*).
`aqc` is run-once (*Known problems* 4), so they are not development groups:
a change is designed and chosen on the train groups and looked at here
once. The test catalogue has no popularity, so `mpc` is absent there.

### Similarity (`eval/similarity/`)

- **Hand** (`resemblance`) — keyword bag, fold, near-duplicates.
- **Fodors–Zagats** (112 cases), **Abt–Buy** (1 081), **Amazon–Google**
  (1 098), **DBLP–ACM** (2 200) — Magellan / DeepMatcher EM suites adapted by
  `eval/similarity/build-magellan-cases.js`: query = the side-A name/title;
  pool = every distinct side-B name/title, the whole table as a set of
  strings; intended = the gold side-B name(s). One case per distinct query
  string — an A record with two gold matches, or two A records sharing a
  name, is one case with a list of intendeds, because a string method ranks
  identical queries identically. Provenance under `data/*/SOURCE.md`.

### Distance (`eval/distance/`)

- **typo** / **fold** / **cognitive** — hand-built edit and cognitive costs.
- **spell** — Norvig spelling-error list (Birkbeck lineage); misspelling →
  correct word in a 50-word pool. Provenance: `data/birkbeck/SOURCE.md`.

## Known problems, not yet fixed

Found in the 2026-09-22 methodology audit. The ranking dimension was rebuilt
in response; these remain.

1. ~~**Amazon–Google is a bug, not a negative control.**~~ Fixed 2026-09-22:
   the generator read a Google `title` column that does not exist (`name`
   is the column), so every pool entry and gold name was empty and the group
   scored at chance for every method. Regenerated from the right column; the
   paper's "negative control" paragraph describes the bug, not the data.
2. **Spell distractors are random dictionary words** (mean gap 2.25 edits to
   the nearest one). The group tests whether a misspelling is closer to its
   word than to a random word; it is not a spelling-correction benchmark.
3. **The hand groups are the algorithm's worked examples.** `hotel bel-air`
   ↔ `bel-air hotel` is Fodors 536 ↔ Zagats 221, a gold pair; `chore li` →
   `chore list for wall` is AmazonQAC test case `aqc-00005`. Kyori's scores
   on them are its own unit tests.
4. **v2, v3, v4 and v5 were designed on test-set examples and results.**
   `aqc_train` now exists as a held-out group and v5 is confirmed on it;
   from here, develop against `aqc_train` and treat `aqc` as run-once.
5. **DBLP–ACM and Fodors are saturated** (≥ 0.97 for every method) and do not
   discriminate.
6. **The spell and synth case files have no generator.** The Magellan
   generator is committed since 2026-09-22 (which is how (1) was fixed); the
   400 spell items and the 5 000 synthetic prefixes still cannot be
   regenerated.
7. ~~**The paper draft** reports the pre-audit tables.~~ Rewritten
   2026-09-22 from this protocol as a four-page draft
   (`publications/kyori.tex`): its numbers are `RESULTS.md`'s at library
   commit `b940fd9` (v7), it cites the precedent of every rule, and the
   hand groups are excluded from it. Retired 2026-09-28 (git history,
   `b018583`). The JOSS draft that replaced it was rejected in pre-review
   on 2026-12-16 and removed on 2026-12-24.

8. **The QAC catalogues are closed.** Each catalogue is the evaluated rows'
   own distinct final searches, so every intended completion is in it and
   a pool holds only co-sampled users' finals; a production catalogue is
   built from past queries, is larger, and may lack the answer. Amazon's
   counts bound the missing-answer effect from below: on `aqc_train`, 211
   of the 11 607 evaluated answers (1.8%) were searched only once in the
   month, so no catalogue of other users' queries could hold them. Scoring
   them 0 for every method lowers each MRR by about 0.008 and widens
   `mpc`'s lead over `kyori` from 0.018 to 0.019. How larger pools would
   move the gaps is not measured.

## Claims

Do not compare raw scores across methods. Cite a difference with its paired
test (`npm run eval:significance`). Do not claim superiority from one
dimension or group without the others. A method that ties is not first; report
the band. When citing Magellan, AmazonQAC, spell or synth numbers, state the
adaptation, the filter and which API/baseline was used. AOL logs are
intentionally **not** redistributed; `synth` stands in for that protocol.
