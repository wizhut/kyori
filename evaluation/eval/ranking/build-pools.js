#!/usr/bin/env node

// Build filter-derived ranking pools for AmazonQAC and the synthetic prefixes.
//
// The job Kyori claims is ORDER BY after a WHERE, so the pool for a typed
// prefix is exactly what a typo-tolerant prefix filter returns from the
// catalog — nothing planted, nothing sampled:
//
//   candidate passes  iff  fold(candidate) starts with fold(prefix), or the
//                          candidate's leading window is within `allowance`
//                          edits (optimal string alignment) of the prefix
//   allowance          =   0 for prefixes of 1–2 characters, else 1
//                          (Elasticsearch's AUTO fuzziness)
//
// A case is evaluated only if the intended passes the filter — otherwise the
// filter lost it, not the ranker, and it is counted as a miss — and the pool
// has at least two candidates, because a sole match needs no ordering.
//
// Input : data/<set>/ranking-data.json — catalog plus {id, query, intended}
//         per case; the planted pools in that file are ignored.
// Output: data/<set>/pools.json

const fs = require('fs');
const path = require('path');
const { fold } = require('../baselines/ir.js');

const DATA = path.join(__dirname, '..', '..', 'data');
const SETS = [
    { name: 'aqc', dir: path.join(DATA, 'amazon-qac') },
    { name: 'synth', dir: path.join(DATA, 'synth-qac') },
    { name: 'aqc_train', dir: path.join(DATA, 'amazon-qac-train') }
];


function allowance(prefix) {
    return prefix.length <= 2 ? 0 : 1;
}


/** Optimal string alignment distance ≤ 1: one insertion, deletion, substitution or adjacent transposition. */
function withinOneEdit(a, b) {
    const la = a.length;
    const lb = b.length;

    if (Math.abs(la - lb) > 1) {
        return false;
    }

    const m = Math.min(la, lb);
    let i = 0;

    while (i < m && a.charCodeAt(i) === b.charCodeAt(i)) {
        i += 1;
    }

    if (i === m) {
        return true;
    }

    if (la === lb) {
        let j = la - 1;

        while (j > i && a.charCodeAt(j) === b.charCodeAt(j)) {
            j -= 1;
        }

        if (j === i) {
            return true;
        }

        return j === i + 1 && a.charCodeAt(i) === b.charCodeAt(i + 1) && a.charCodeAt(i + 1) === b.charCodeAt(i);
    }

    const shorter = la < lb ? a : b;
    const longer = la < lb ? b : a;

    for (let k = i; k < shorter.length; k++) {
        if (shorter.charCodeAt(k) !== longer.charCodeAt(k + 1)) {
            return false;
        }
    }

    return true;
}


function fuzzyPrefix(q, c) {
    for (let L = q.length - 1; L <= q.length + 1; L++) {
        if (L >= 1 && L <= c.length && withinOneEdit(q, c.slice(0, L))) {
            return true;
        }
    }

    return false;
}


/** The typo-tolerant prefix filter: the indices of the folded catalogue terms it returns for a folded prefix. */
function prefixPool(q, folded) {
    const fuzzy = allowance(q) > 0;
    const q0 = q.charCodeAt(0);
    const q1 = q.charCodeAt(1);
    const indices = [];

    for (let i = 0; i < folded.length; i++) {
        const s = folded[i];
        let ok = s.startsWith(q);

        if (!ok && fuzzy) {
            const s0 = s.charCodeAt(0);
            const s1 = s.charCodeAt(1);

            // A one-edit window must agree with the prefix on one of its first two characters.
            if (s0 === q0 || s0 === q1 || s1 === q0 || s1 === q1) {
                ok = fuzzyPrefix(q, s);
            }
        }

        if (ok) {
            indices.push(i);
        }
    }

    return indices;
}


function build(set) {
    const file = path.join(set.dir, 'ranking-data.json');

    if (!fs.existsSync(file)) {
        console.log(set.name + ': no ranking-data.json, skipped');
        return;
    }

    const src = JSON.parse(fs.readFileSync(file, 'utf8'));
    const catalog = src.catalog;
    const folded = catalog.map(fold);
    const cases = [];
    let filterMiss = 0;
    let singleCandidate = 0;

    for (let n = 0; n < src.cases.length; n++) {
        const c = src.cases[n];
        const q = fold(c.query);

        if (!q) {
            filterMiss += 1;
            continue;
        }

        const indices = prefixPool(q, folded);
        let hit = false;

        for (let k = 0; k < indices.length; k++) {
            if (catalog[indices[k]] === c.intended) {
                hit = true;
                break;
            }
        }

        if (!hit) {
            filterMiss += 1;
            continue;
        }

        if (indices.length < 2) {
            singleCandidate += 1;
            continue;
        }

        cases.push({ id: c.id, query: c.query, intended: c.intended, indices });
    }

    const out = {
        protocol: {
            filter: 'candidate folds to a string that starts with the folded prefix, or whose leading window is within `allowance` OSA edits of it',
            allowance: '0 for prefixes of 1–2 characters, else 1 (Elasticsearch AUTO)',
            evaluated: 'intended passes the filter and the pool has ≥ 2 candidates'
        },
        source: 'ranking-data.json: catalog and per-case {id, query, intended}; its planted pools are not used',
        total: src.cases.length,
        dropped: { filterMiss, singleCandidate },
        catalog,
        popularity: src.popularity || null,
        cases
    };

    fs.writeFileSync(path.join(set.dir, 'pools.json'), JSON.stringify(out));

    const pairs = cases.reduce((sum, c) => sum + c.indices.length, 0);

    console.log(`${set.name}: ${src.cases.length} cases → ${cases.length} evaluated; ${filterMiss} filter misses, ${singleCandidate} single-candidate pools; ${pairs} pairs, mean pool ${(pairs / cases.length).toFixed(1)}`);
}


if (require.main === module) {
    for (let i = 0; i < SETS.length; i++) {
        build(SETS[i]);
    }
}


// build-rule-pools.js reuses the filter, so the "what the prefix filter would
// have returned" bucket of the whole-catalogue groups is this filter exactly.
module.exports = { allowance, fuzzyPrefix, prefixPool };
