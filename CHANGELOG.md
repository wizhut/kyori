# Changelog

All notable changes to `@wizhut_tech/kyori` are recorded here.

## 0.9.0 — 2026-12-24

Same `distance`, `similarity`, `rank`, `rankKey` and `KyoriIndex.search`
results as 0.8.0. Less work per pair, and `rank()` reuses a prepared
candidate list.

### Faster, same scores

- An exact folded prefix returns distance 0 without the edit table.
- Rule 3 is skipped when the candidate is too short to meet the
  allowance.
- Rule 4 returns 0 edits when a typed word starts a candidate word, and
  skips a candidate word that cannot beat the best edit count so far.
- Prefix-edit rows are reused across pairs instead of allocated on every
  call.
- `rank()` folds a candidate list once and reuses those prepared forms
  when the same array is ranked again. Mutating that array in place
  needs a new array, so the prepared forms are rebuilt.
- `KyoriIndex` keeps lookup lists by first folded character and by the
  first character of each token. `search()` still scores every stored
  term, so a later-word hit and a first-letter typo stay in the result,
  in the same order as `rank()`.

### Measured

On the held-out ranking groups the `kyori` row is 0.8.0's:
`aqc_train` 0.404, `aqc` 0.409, `synth` 0.457. On 3 769 200 catalogue
pairs, `distance` matched the v8 research scorer with 0 mismatches.

Apple M4 Max, Node v26.13.0, against the same catalogue timed
immediately before the change:

| | 0.8.0 | 0.9.0 |
|---|---|---|
| catalogue `kyori.rank()`, median | 24.7 ms | 15.0 ms |
| autocomplete pools, `kyori.rank()` median | 44.0 µs | 32.7 µs |
| Abt–Buy long names, `kyori.rank()` median | 17.0 ms | 12.2 ms |

Catalogue search is still a linear scan of every stored term.

## 0.8.0 — 2026-11-16

`similarity()`: a word that starts a word of the other side shares the
part of it that it covers. `distance()`, `rank()`, `rankKey` and
`KyoriIndex` unchanged. See the README, "Upgrading from 0.7.x".

## 0.7.0 — 2026-10-21

Breaking change to `distance()` for every pair the last rule decides:
it counts the typed words the candidate lacks. See the README,
"Upgrading from 0.6.x".
