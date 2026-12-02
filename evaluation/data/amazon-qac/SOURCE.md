# AmazonQAC provenance

Official Query Autocomplete benchmark from Amazon Search logs
(EMNLP 2024 Industry Track).

| File | Role |
|---|---|
| `test.parquet` | Official 20 000-row test split from Hugging Face |
| `build_ranking_data.py` | Extracts the catalog (16 667 unique final search terms) and the `{id, prefix, final}` cases into `ranking-data.json` |
| `ranking-data.json` | Catalog + cases. Its planted 100-candidate pools are superseded and unused |
| `pools.json` | Filter-derived pools built by `eval/ranking/build-pools.js` — what the eval reads |
| `freq.json` | Count of each catalog term as a *final* in this test split. **Not popularity**: it is the answer key's own frequencies. Kept only so the file's meaning is on record; no contestant reads it |

Downloaded from:

https://huggingface.co/datasets/amazon/AmazonQAC

Licence: CDLA-Permissive-2.0 (<https://cdla.dev/permissive-2-0/>):
`test.parquet` and the files derived from it may be shared with the
agreement's text, which is [`../CDLA-Permissive-2.0.txt`](../CDLA-Permissive-2.0.txt).

Paper: Everaert et al., *AmazonQAC: A Large-Scale, Naturalistic Query Autocomplete Dataset*, EMNLP 2024 Industry.

```
@inproceedings{everaert-etal-2024-amazonqac,
  title = {{A}mazon{QAC}: A Large-Scale, Naturalistic Query Autocomplete Dataset},
  author = {Everaert, Dante and Patki, Rohit and Zheng, Tianqi and Potts, Christopher},
  booktitle = {Proceedings of the 2024 Conference on Empirical Methods in Natural Language Processing: Industry Track},
  year = {2024},
  pages = {1046--1055},
  url = {https://aclanthology.org/2024.emnlp-industry.78}
}
```

## Ranking adaptation

AmazonQAC's published metrics are Success@10 / MRR@10 over a system's own
top-10 suggestions (prefix trees, retrievers, LLMs), often with session
context. Kyori is a string ranker without a suggestion generator or session
model, so the **official test split** is adapted to *ordering a filtered list*:

- **Query** = typed `prefix`
- **Intended** = `final_search_term`
- **Pool** = every catalog term the prefix filter returns: folded form starts
  with the folded prefix, or its leading window is within one OSA edit of it
  (no fuzziness for prefixes of one or two characters — Elasticsearch `AUTO`).
  Nothing is planted and nothing is sampled.
- A case is evaluated only if the intended passes the filter (3 141 do not —
  filter recall 84.3%) and the pool has at least two candidates (5 419 sole
  matches). 11 440 cases remain, bucketed by pool size.

Session `past_search_terms` are ignored (out of scope for string similarity).
Report expected Top-1 / MRR / MRR@10 / Success@10 under random tie-break with
the worst–best band; do not equate them with the paper's Success@10 without
stating the adaptation. A most-popular-completion baseline needs the **train**
split's frequencies, which are not embedded here.
