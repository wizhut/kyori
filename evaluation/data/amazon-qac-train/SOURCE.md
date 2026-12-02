# AmazonQAC train-split sample (held-out evaluation)

| File | Role |
|---|---|
| `build_train_sample.py` | Reads three row groups of one train shard from Hugging Face by HTTP range request, samples 20 000 rows, one typed prefix per row |
| `ranking-data.json` | Catalog (unique finals of the sample), the `{id, query, intended}` cases, and Amazon's per-term `popularity` |
| `pools.json` | Filter-derived pools built by `eval/ranking/build-pools.js` — what the eval reads |

Source: https://huggingface.co/datasets/amazon/AmazonQAC — split **train**
(395M rows, 20 shards of 2.96 GB), shard
`train/part-00000-1d4931ef-16a0-4dc1-8034-ddaa3f7ddec6-c000.snappy.parquet`,
row groups 0, 11 and 22 (first, middle, last of the file; 1.9M rows,
≤ 286 MB read). The raw shard is **not** stored in this tree. Licence
CDLA-Permissive-2.0 (<https://cdla.dev/permissive-2-0/>): the sample and
the files derived from it may be shared with the agreement's text, which is
[`../CDLA-Permissive-2.0.txt`](../CDLA-Permissive-2.0.txt). Same paper as
`data/amazon-qac/SOURCE.md`.

## Why this exists

Kyori v2, v3, v4 and v5 were designed by looking at cases and results from
the **test** split (`data/amazon-qac/`). These rows were never looked at, so
they are the held-out confirmation for anything the test pools suggested.
The train rows precede the test rows in time (September vs October 2023),
so this is also the direction a deployed ranker would face.

## Construction

Train rows carry the user's whole typed sequence (`prefixes`); the official
test split sampled one prefix per row. This sample does the same:

- 20 000 rows sampled with seed `20260922` over the concatenated row groups;
- **query** = one prefix drawn uniformly from that row's `prefixes`;
- **intended** = `final_search_term`;
- **catalog** = the unique finals of the sample, as in the test adaptation;
- **popularity** = the row's `popularity` (Amazon's count of the search term
  before filtering, per the dataset card; the maximum when a term appears
  with several values). This is external to the evaluated rows and is what
  the `mpc` baseline ranks by. It is *not* the test split's `freq.json`.

Pools follow the same filter as the test group (`eval/ranking/build-pools.js`).

Extracted 2026-09-22: 20 000 cases, catalog 18 846 terms, popularity for all
of them; 11 607 evaluated after the filter (2 734 filter misses, 5 659 sole
matches).
