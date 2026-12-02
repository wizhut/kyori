#!/usr/bin/env python3
"""Sample a held-out evaluation set from the AmazonQAC *train* split.

Reads a few row groups of one train shard straight from Hugging Face by HTTP
range request (no full-shard download), samples N rows, and for each row
samples one typed prefix from the user's sequence -- the construction of the
official test split, whose rows are one randomly sampled prefix each. Writes
ranking-data.json (catalog + cases + popularity) in the shape of
data/amazon-qac/, so eval/ranking/build-pools.js derives the pools.

Why a train sample: Kyori v2-v5 were designed by looking at test-split cases
and test-pool results. These rows were never looked at.

Popularity is Amazon's own per-term count from the train metadata
(`popularity`: occurrences of the search term before filtering) -- not
anything counted from the evaluated rows, and not the test labels.

Run from the research tree:  .venv/bin/python data/amazon-qac-train/build_train_sample.py
"""

import argparse
import json
import os
import random
import sys

import pyarrow.parquet as pq
from huggingface_hub import HfFileSystem

REPO = 'datasets/amazon/AmazonQAC'
SHARD = 'train/part-00000-1d4931ef-16a0-4dc1-8034-ddaa3f7ddec6-c000.snappy.parquet'
COLUMNS = ['session_id', 'prefixes', 'final_search_term', 'popularity']
HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--row-groups', default='auto', help='comma-separated row-group indices, or "auto" = first, middle, last')
    ap.add_argument('--sample', type=int, default=20000, help='rows to sample across the row groups read')
    ap.add_argument('--seed', type=int, default=20260922)
    ap.add_argument('--out', default=os.path.join(HERE, 'ranking-data.json'))
    args = ap.parse_args()

    rng = random.Random(args.seed)
    fs = HfFileSystem()

    with fs.open(f'{REPO}/{SHARD}', 'rb') as f:
        pf = pq.ParquetFile(f)
        n_rg = pf.metadata.num_row_groups
        groups = sorted({0, n_rg // 2, n_rg - 1}) if args.row_groups == 'auto' else [int(x) for x in args.row_groups.split(',')]
        counts = [pf.metadata.row_group(g).num_rows for g in groups]
        total = sum(counts)
        print(f'shard {SHARD.split("/")[1][:10]}… row groups {groups}: {total} rows', flush=True)

        # Choose row indices over the concatenation first, then read each group and take only its picks.
        picks = sorted(rng.sample(range(total), min(args.sample, total)))
        rows = []
        offset = 0
        p = 0

        for g, n in zip(groups, counts):
            mine = []
            while p < len(picks) and picks[p] < offset + n:
                mine.append(picks[p] - offset)
                p += 1
            offset += n
            if not mine:
                continue
            print(f'  reading row group {g} ({n} rows) …', flush=True)
            table = pf.read_row_group(g, columns=COLUMNS).take(mine)
            rows.extend(table.to_pylist())

    cases = []
    catalog = set()
    popularity = {}
    skipped = 0

    for i, row in enumerate(rows):
        prefixes = [x for x in (row['prefixes'] or []) if x]
        final = row['final_search_term']
        if not prefixes or not final:
            skipped += 1
            continue
        prefix = rng.choice(prefixes)
        catalog.add(final)
        pop = row['popularity']
        if pop is not None:
            popularity[final] = max(popularity.get(final, 0), int(pop))
        cases.append({'id': f'aqct-{i:05d}', 'query': prefix, 'intended': final})

    catalog = sorted(catalog)
    payload = {
        'source': f'{REPO}/{SHARD}',
        'row_groups': groups,
        'seed': args.seed,
        'protocol': 'one prefix sampled uniformly from each sampled row\'s typed sequence; catalog = unique finals of the sample; popularity = Amazon\'s train metadata per term',
        'catalog': catalog,
        'popularity': popularity,
        'cases': cases,
    }

    with open(args.out, 'w', encoding='utf-8') as out:
        json.dump(payload, out, ensure_ascii=False, separators=(',', ':'))

    print(f'cases {len(cases)} (skipped {skipped}), catalog {len(catalog)}, popularity for {len(popularity)} terms')
    print('wrote', args.out, os.path.getsize(args.out), 'bytes')
    return 0


if __name__ == '__main__':
    sys.exit(main())
