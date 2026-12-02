#!/usr/bin/env python3
"""Extract catalog + (prefix, final) cases from the AmazonQAC official test.parquet.

The planted 100-candidate pools this script also writes are superseded: the
ranking eval derives its pools from the catalog with eval/ranking/build-pools.js.
"""

import hashlib
import json
import os
import sys
from collections import defaultdict

import pyarrow.parquet as pq

POOL_SIZE = 100
DATA = os.path.dirname(os.path.abspath(__file__))


def main():
    print('reading…', flush=True)
    t = pq.read_table(
        os.path.join(DATA, 'test.parquet'),
        columns=['query_id', 'prefix', 'final_search_term'],
    )
    query_ids = t.column('query_id').to_pylist()
    prefixes = t.column('prefix').to_pylist()
    finals = t.column('final_search_term').to_pylist()

    catalog = sorted({f for f in finals if f})
    index_of = {name: i for i, name in enumerate(catalog)}
    catalog_l = [c.lower() for c in catalog]
    n_cat = len(catalog)
    print('catalog', n_cat, flush=True)

    by_prefix = defaultdict(list)
    for i, cl in enumerate(catalog_l):
        limit = min(len(cl), 8)
        for length in range(1, limit + 1):
            by_prefix[cl[:length]].append(i)
    print('prefix keys', len(by_prefix), flush=True)

    def hard_for(pl, intended_i):
        if not pl:
            return []
        key = pl if len(pl) <= 8 else pl[:8]
        cands = by_prefix.get(key, [])
        return [i for i in cands if i != intended_i and catalog_l[i].startswith(pl)]

    def pick_pad(seed, need, chosen):
        counter = 0
        while len(chosen) < POOL_SIZE and need > 0:
            digest = hashlib.sha256(f'{seed}:{counter}'.encode()).digest()
            counter += 1
            for off in range(0, 32, 4):
                j = int.from_bytes(digest[off:off + 4], 'big') % n_cat
                if j not in chosen:
                    chosen.add(j)
                    need -= 1
                if need <= 0:
                    break

    cases = []
    skipped = 0
    for n, (qid, prefix, final) in enumerate(zip(query_ids, prefixes, finals)):
        if not prefix or not final or final not in index_of:
            skipped += 1
            continue
        pl = prefix.lower()
        intended_i = index_of[final]
        hard = hard_for(pl, intended_i)
        if len(hard) > POOL_SIZE - 1:
            scored = sorted(
                (
                    hashlib.sha256(f'hard:{qid}:{prefix}:{i}'.encode()).digest(),
                    i,
                )
                for i in hard
            )
            hard = [i for _, i in scored[: POOL_SIZE - 1]]
        chosen = {intended_i}
        chosen.update(hard)
        if len(chosen) < POOL_SIZE:
            pick_pad(f'pad:{qid}:{prefix}', POOL_SIZE - len(chosen), chosen)
        indices = [intended_i] + sorted(i for i in chosen if i != intended_i)
        cases.append({
            'id': f'aqc-{int(qid):05d}',
            'query': prefix,
            'intended': final,
            'indices': indices,
        })
        if (n + 1) % 5000 == 0:
            print('…', n + 1, flush=True)

    print('cases', len(cases), 'skipped', skipped, flush=True)
    print('pool sizes', sorted({len(c['indices']) for c in cases}), flush=True)

    payload = {'pool_size': POOL_SIZE, 'catalog': catalog, 'cases': cases}
    out = os.path.join(DATA, 'ranking-data.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False, separators=(',', ':'))
    print('wrote', out, os.path.getsize(out), flush=True)

    print('done', flush=True)
    return 0


if __name__ == '__main__':
    sys.exit(main())
