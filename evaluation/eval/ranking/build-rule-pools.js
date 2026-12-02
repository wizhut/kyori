#!/usr/bin/env node

// Build the ranking groups where Kyori's rules decide, on the held-out
// AmazonQAC train sample (data/amazon-qac-train/ranking-data.json) or, with
// --set aqc, on the official test split (data/amazon-qac/ranking-data.json):
// the run-once confirmation of a change designed on the train groups.
//
// On the prefix filter's pools (build-pools.js) every surviving candidate
// starts with the typed prefix, or is one edit from it, so Kyori's rule 3
// gives nearly all of them cost 0 and the order falls to the length
// tie-break. These groups are built so that rules 2, 3 and 4 order the
// candidates, and each is still what a filter returns — nothing planted,
// nothing sampled:
//
//   aqc_train_all        no filter: the pool is the whole catalogue (18 846
//                        terms) for every one of the 20 000 queries, the job
//                        KyoriIndex.search does. Every case is evaluated (the
//                        catalogue is closed, so the intended is always in
//                        it). Bucket = what the prefix filter would have
//                        returned for the same query: `0 miss` (it would have
//                        lost the intended), `1 sole` (the intended alone),
//                        then the usual pool-size bands.
//   aqc_train_initial    LIKE 'c%' on the first folded character: a looser
//                        filter than the ranker's own tolerance, so rule 3's
//                        allowance and rule 4 decide inside the pool. Same
//                        rules as pools.json: the intended must pass, and the
//                        pool must hold two or more. Bucket = pool size.
//   aqc_train_substring  LIKE '%q%': the filter EVALUATION.md keeps out of the
//                        prefix pools. Same evaluation rules; the header says
//                        how many intendeds it rescues over the prefix filter
//                        and how many it loses (a substring filter tolerates
//                        no typo). Bucket = pool size.
//   aqc_train_typo       the cases the prefix filter dropped because the
//                        intended did not pass it, over the whole catalogue:
//                        the typo regime. Bucket = the prefix edit distance
//                        from the folded query to the folded intended (the
//                        fewest OSA edits to any prefix of it).
//
// Output: data/<set>/rule-pools.json — the catalogue and the popularity
// (train only) once, then per group the protocol, the counts and the cases;
// the groups are named <set>_all, <set>_initial, <set>_substring, <set>_typo.
// The first-character and substring pools are not stored as index lists
// (they would be 100–200 MB); each case carries the size its filter
// returned, and rule-pools.js runs the same filter again at load time and
// checks the size. The whole-catalogue groups need no indices at all.

const fs = require('fs');
const path = require('path');
const { fold } = require('../baselines/ir.js');
const { allowance, prefixPool } = require('./build-pools.js');
const { initialPool, substringPool } = require('./rule-pools.js');
const { bucketOf } = require('./pools.js');

const { SETS } = require('./rule-pools.js');


/** The fewest OSA edits from q to some prefix of t: standard OSA with D[0][j] = j, then min over the last row. */
function prefixEdits(q, t) {
    const n = q.length;
    const m = t.length;
    let prev2 = new Int32Array(m + 1);
    let prev = new Int32Array(m + 1);
    let cur = new Int32Array(m + 1);

    for (let j = 0; j <= m; j++) {
        prev[j] = j;
    }

    for (let i = 1; i <= n; i++) {
        cur[0] = i;

        for (let j = 1; j <= m; j++) {
            const cost = q.charCodeAt(i - 1) === t.charCodeAt(j - 1) ? 0 : 1;
            let best = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);

            if (i > 1 && j > 1 && q.charCodeAt(i - 1) === t.charCodeAt(j - 2) && q.charCodeAt(i - 2) === t.charCodeAt(j - 1)) {
                best = Math.min(best, prev2[j - 2] + 1);
            }

            cur[j] = best;
        }

        const next = prev2;

        prev2 = prev;
        prev = cur;
        cur = next;
    }

    let w = Number.POSITIVE_INFINITY;

    for (let j = 0; j <= m; j++) {
        if (prev[j] < w) {
            w = prev[j];
        }
    }

    return w;
}


function typoBucket(w) {
    return w >= 4 ? '4+ edits' : `${w} edit${w === 1 ? '' : 's'}`;
}


function main() {
    const setArg = process.argv.indexOf('--set');
    const set = setArg === -1 ? 'aqc_train' : process.argv[setArg + 1];

    if (!SETS[set]) {
        throw new Error(`unknown set ${set}; one of ${Object.keys(SETS).join(', ')}`);
    }

    const DIR = path.join(__dirname, '..', '..', 'data', SETS[set]);
    const src = JSON.parse(fs.readFileSync(path.join(DIR, 'ranking-data.json'), 'utf8'));
    const catalog = src.catalog;
    const folded = catalog.map(fold);
    const index = new Map();

    for (let i = 0; i < catalog.length; i++) {
        index.set(catalog[i], i);
    }

    const all = [];
    const initial = [];
    const substring = [];
    const typo = [];
    const counts = {
        initial: { filterMiss: 0, singleCandidate: 0, pairs: 0 },
        substring: { filterMiss: 0, singleCandidate: 0, pairs: 0, rescued: 0, rescuedEvaluated: 0, lost: 0, unionPass: 0 },
        all: { prefixMiss: 0, prefixSole: 0 },
        typo: { withinAllowance: 0, firstCharDiffers: 0, byEdits: {} }
    };

    for (let n = 0; n < src.cases.length; n++) {
        const c = src.cases[n];
        const q = fold(c.query);
        const intendedIndex = index.get(c.intended);

        if (intendedIndex === undefined) {
            throw new Error(`${c.id}: intended not in the catalogue`);
        }

        if (!q) {
            throw new Error(`${c.id}: the query folds to nothing`);
        }

        // The prefix filter's verdict, for the whole-catalogue bucket and the typo group.
        const prefixIndices = prefixPool(q, folded);
        const prefixHit = prefixIndices.indexOf(intendedIndex) !== -1;
        let bucket;

        if (!prefixHit) {
            bucket = '0 miss';
            counts.all.prefixMiss += 1;
        } else if (prefixIndices.length === 1) {
            bucket = '1 sole';
            counts.all.prefixSole += 1;
        } else {
            bucket = bucketOf(prefixIndices.length);
        }

        all.push({ id: c.id, query: c.query, intended: c.intended, bucket });

        if (!prefixHit) {
            const t = folded[intendedIndex];
            const w = prefixEdits(q, t);
            const sameFirst = q.charCodeAt(0) === t.charCodeAt(0);

            if (!sameFirst) {
                counts.typo.firstCharDiffers += 1;
            }

            if (sameFirst && w <= Math.floor(q.length / 3)) {
                counts.typo.withinAllowance += 1;
            }

            const tb = typoBucket(w);

            counts.typo.byEdits[tb] = (counts.typo.byEdits[tb] || 0) + 1;
            typo.push({ id: c.id, query: c.query, intended: c.intended, bucket: tb, edits: w, sameFirst });
        }

        // First folded character.
        const initialIndices = initialPool(q, folded);

        if (initialIndices.indexOf(intendedIndex) === -1) {
            counts.initial.filterMiss += 1;
        } else if (initialIndices.length < 2) {
            counts.initial.singleCandidate += 1;
        } else {
            counts.initial.pairs += initialIndices.length;
            initial.push({ id: c.id, query: c.query, intended: c.intended, size: initialIndices.length });
        }

        // Substring.
        const subIndices = substringPool(q, folded);
        const subHit = subIndices.indexOf(intendedIndex) !== -1;

        if (subHit || prefixHit) {
            counts.substring.unionPass += 1;
        }

        if (subHit && !prefixHit) {
            counts.substring.rescued += 1;
        }

        if (prefixHit && !subHit) {
            counts.substring.lost += 1;
        }

        if (!subHit) {
            counts.substring.filterMiss += 1;
        } else if (subIndices.length < 2) {
            counts.substring.singleCandidate += 1;
        } else {
            counts.substring.pairs += subIndices.length;
            substring.push({ id: c.id, query: c.query, intended: c.intended, size: subIndices.length });

            if (!prefixHit) {
                counts.substring.rescuedEvaluated += 1;
            }
        }

        if ((n + 1) % 2000 === 0) {
            console.log(`  … ${n + 1}/${src.cases.length}`);
        }
    }

    const total = src.cases.length;
    const pct = (x, of) => (100 * x / of).toFixed(1) + '%';
    const editsLine = Object.keys(counts.typo.byEdits)
        .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
        .map((k) => `${counts.typo.byEdits[k]} at ${k}`)
        .join(', ');

    const out = {
        set,
        source: 'ranking-data.json: catalogue, per-case {id, query, intended}' + (src.popularity ? ' and Amazon\'s train-split popularity' : ''),
        built: new Date().toISOString().slice(0, 10),
        catalog,
        popularity: src.popularity || null,
        groups: {
            [`${set}_all`]: {
                protocol: 'no filter: every query is ranked over the whole catalogue; bucket = what the prefix filter of build-pools.js would have returned for the query (0 miss, 1 sole, else its pool size)',
                total,
                evaluated: all.length,
                prefixFilter: { miss: counts.all.prefixMiss, sole: counts.all.prefixSole },
                note: `${total} prefixes, all evaluated over the whole catalogue of ${catalog.length} terms. For ${counts.all.prefixMiss} the prefix filter would have lost the intended (bucket 0 miss), for ${counts.all.prefixSole} it would have returned the intended alone (1 sole).`,
                cases: all
            },
            [`${set}_initial`]: {
                protocol: "LIKE 'c%' on the first folded character; evaluated if the intended shares it and the pool holds two or more; pools recomputed at load from this filter",
                total,
                evaluated: initial.length,
                dropped: { filterMiss: counts.initial.filterMiss, singleCandidate: counts.initial.singleCandidate },
                pairs: counts.initial.pairs,
                note: `${total} prefixes → ${initial.length} evaluated. ${counts.initial.filterMiss} dropped because the intended does not share the first character (filter recall ${pct(total - counts.initial.filterMiss, total)}), ${counts.initial.singleCandidate} because the intended was the only match. Mean pool ${(counts.initial.pairs / initial.length).toFixed(1)}.`,
                cases: initial
            },
            [`${set}_substring`]: {
                protocol: "LIKE '%q%' on the folded query; evaluated if the intended contains it and the pool holds two or more; pools recomputed at load from this filter",
                total,
                evaluated: substring.length,
                dropped: { filterMiss: counts.substring.filterMiss, singleCandidate: counts.substring.singleCandidate },
                overPrefixFilter: { rescued: counts.substring.rescued, rescuedEvaluated: counts.substring.rescuedEvaluated, lost: counts.substring.lost, unionRecall: counts.substring.unionPass },
                pairs: counts.substring.pairs,
                note: `${total} prefixes → ${substring.length} evaluated. ${counts.substring.filterMiss} dropped because the intended does not contain the query (filter recall ${pct(total - counts.substring.filterMiss, total)}), ${counts.substring.singleCandidate} because the intended was the only match. Over the prefix filter it rescues ${counts.substring.rescued} intendeds (${pct(counts.substring.rescued, total)}; ${counts.substring.rescuedEvaluated} of them evaluated) and loses ${counts.substring.lost} (${pct(counts.substring.lost, total)}, the typo-tolerated ones); the two together pass ${counts.substring.unionPass} (${pct(counts.substring.unionPass, total)}). Mean pool ${(counts.substring.pairs / substring.length).toFixed(1)}.`,
                cases: substring
            },
            [`${set}_typo`]: {
                protocol: 'the cases the prefix filter dropped because the intended did not pass it, ranked over the whole catalogue; bucket = prefix edit distance (fewest OSA edits from the folded query to a prefix of the folded intended)',
                total: counts.all.prefixMiss,
                evaluated: typo.length,
                withinAllowance: counts.typo.withinAllowance,
                firstCharDiffers: counts.typo.firstCharDiffers,
                byEdits: counts.typo.byEdits,
                note: `${typo.length} prefixes the prefix filter dropped, each ranked over the whole catalogue of ${catalog.length} terms. By edits to the intended: ${editsLine}. Kyori's rule 3 reaches the intended (same first character, within ⌊|q|/3⌋ edits) in ${counts.typo.withinAllowance}; in ${counts.typo.firstCharDiffers} the first character differs, which rule 3 never tolerates.`,
                cases: typo
            }
        }
    };

    fs.writeFileSync(path.join(DIR, 'rule-pools.json'), JSON.stringify(out));

    for (const name of Object.keys(out.groups)) {
        console.log(`${name}: ${out.groups[name].note}`);
    }
}


main();
