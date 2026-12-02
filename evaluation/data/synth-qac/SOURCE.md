# Synthetic QAC prefixes (Mitra & Craswell style)

| File | Role |
|---|---|
| `ranking-data.json` | 5 000 synthetic `{id, prefix, final}` cases plus the catalog. Its planted pools are superseded and unused |
| `pools.json` | Filter-derived pools built by `eval/ranking/build-pools.js` — what the eval reads |

**Not** the 2006 AOL user-query dump (privacy-sensitive). Instead we follow
the classic QAC evaluation protocol of Mitra & Craswell (2015): take a catalog
of full queries and **synthetically truncate** each to a typed prefix, then
order what the prefix filter returns.

Catalog is the **AmazonQAC official test split**'s 16 667 unique final search
terms, already embedded under `data/amazon-qac/`, so these files are
AmazonQAC data under its CDLA-Permissive-2.0 licence too
([`../CDLA-Permissive-2.0.txt`](../CDLA-Permissive-2.0.txt)). Pools use the same filter as
the naturalistic `aqc` group; 586 cases with a sole match are skipped, 4 414
are evaluated. The generator that produced the 5 000 truncations is not in the
tree.

Report separately from `aqc` (real typed prefixes). Same catalog, same filter:
`synth` is not independent evidence, it is the synthetic-prefix protocol run
without redistributing AOL logs.
