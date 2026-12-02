// Shared eval harness. Each dimension scores its pool through the matching
// library surface — similarity (higher better), distance (lower better),
// ranking (each method's native key) — and records where the intended lands.
//
// Ties are reported, not hidden. A method that gives the intended and eleven
// other candidates the same score has not ranked it first; it has ranked it
// somewhere in a group of twelve. So the rank is a distribution over the tie
// group, every metric is its expectation under random tie-break, and the
// best/worst band is printed alongside. Raw scores are never compared across
// methods — only where the intended lands.

const fs = require('fs');
const { methods } = require('@wizhut_tech/kyori');
const { similarityBaselines, distanceBaselines, rankingBaselines } = require('./baselines/index.js');
const { makeKyoriV8Scorer } = require('./ranking/kyori-v8.js');

// The research scorer 0.7.0 (v8) was ported from (eval/ranking/kyori-v8.js):
// the `kyori_v8` row of the ranking tables, identical to `kyori`'s since the
// release and kept as that check. KYORI_V8_ALT=<variant> adds the
// experiment's other variant as `kyori_v8_alt` (versions/v8-experiment.md).
const V8_VARIANT = 'missing';

// Cutoff for MRR@K / Success@K: an autocomplete list shows about ten rows.
const K = 10;

const editIneligible = (raw) => raw === -1;


function similarityScorers() {
    return [
        {
            name: 'kyori',
            lowerIsBetter: false,
            score: (q, c) => methods.kyori.similarity(q, c)
        },
        {
            name: 'damerau',
            lowerIsBetter: false,
            ineligible: editIneligible,
            score: (q, c) => methods.damerau_levensthein.similarity(q, c)
        },
        {
            name: 'jaro_winkler',
            lowerIsBetter: false,
            score: (q, c) => methods.jaro_winkler.similarity(q, c)
        }
    ].concat(similarityBaselines());
}


function distanceScorers() {
    return [
        {
            name: 'kyori',
            lowerIsBetter: true,
            score: (q, c) => methods.kyori.distance(q, c)
        },
        {
            name: 'damerau',
            lowerIsBetter: true,
            ineligible: editIneligible,
            score: (q, c) => methods.damerau_levensthein.distance(q, c)
        },
        {
            name: 'jaro_winkler',
            lowerIsBetter: true,
            score: (q, c) => methods.jaro_winkler.distance(q, c)
        }
    ].concat(distanceBaselines());
}


function rankingScorers() {
    // Native ranking keys. `kyori` is the library's rank() order as one number
    // (distance, then shorter first); `kyori_v8` the research scorer v8 was
    // ported from, in the same order. `kyori_dist` is the distance alone -- the
    // tie-breaker ablation. `kyori_sim` is the ablation the three-contract
    // design rests on: the similarity surface used as a sort key, against the
    // ranking cost it argues for.
    return [
        {
            name: 'kyori',
            lowerIsBetter: true,
            score: (q, c) => methods.kyori.rankKey(q, c)
        },
        makeKyoriV8Scorer(V8_VARIANT, 'kyori_v8'),
        {
            name: 'kyori_dist',
            lowerIsBetter: true,
            score: (q, c) => methods.kyori.distance(q, c)
        },
        {
            name: 'kyori_sim',
            lowerIsBetter: false,
            score: (q, c) => methods.kyori.similarity(q, c)
        },
        {
            name: 'damerau',
            lowerIsBetter: true,
            ineligible: editIneligible,
            score: (q, c) => methods.damerau_levensthein.distance(q, c)
        },
        {
            name: 'jaro_winkler',
            lowerIsBetter: false,
            score: (q, c) => methods.jaro_winkler.similarity(q, c)
        }
    ].concat(rankingBaselines(), process.env.KYORI_V8_ALT ? [makeKyoriV8Scorer(process.env.KYORI_V8_ALT, 'kyori_v8_alt')] : []);
}


function intendedList(intended) {
    return Array.isArray(intended) ? intended : [intended];
}


/** Sort keys for every candidate: ascending is better, +Infinity is ineligible. */
function scoreAll(scorer, query, candidates) {
    const keys = new Array(candidates.length);
    const raws = new Array(candidates.length);

    for (let i = 0; i < candidates.length; i++) {
        const raw = scorer.score(query, candidates[i]);
        const ineligible = raw == null || Number.isNaN(raw) || (scorer.ineligible ? scorer.ineligible(raw) : false);

        raws[i] = raw;
        keys[i] = ineligible ? Number.POSITIVE_INFINITY : (scorer.lowerIsBetter ? raw : -raw);
    }

    return { keys, raws };
}


/**
 * Where the intended lands: `better` candidates strictly ahead of it, then a
 * tie group holding `m` intended and `k` other candidates at the same key.
 */
function tieGroup(keys, candidates, intended) {
    const want = new Set(intendedList(intended));
    let best = Number.POSITIVE_INFINITY;
    let found = false;

    for (let i = 0; i < candidates.length; i++) {
        if (want.has(candidates[i])) {
            found = true;

            if (keys[i] < best) {
                best = keys[i];
            }
        }
    }

    if (!found) {
        return { better: candidates.length, k: 0, m: 1 };
    }

    let better = 0;
    let k = 0;
    let m = 0;

    for (let i = 0; i < candidates.length; i++) {
        if (keys[i] < best) {
            better += 1;
        } else if (keys[i] === best) {
            if (want.has(candidates[i])) {
                m += 1;
            } else {
                k += 1;
            }
        }
    }

    return { better, k, m };
}


/**
 * Expected metrics under a random order inside the tie group. The first
 * intended sits at offset j (1..k+1) with probability P(j); rank = better + j.
 */
function caseMetrics(group) {
    const { better, k, m } = group;
    let pNotYet = 1;
    let remainingOther = k;
    let remainingAll = k + m;
    const out = {
        top1: 0,
        rr: 0,
        rrK: 0,
        sK: 0,
        best: 1 / (better + 1),
        worst: 1 / (better + k + 1),
        tied: k > 0 ? 1 : 0
    };

    for (let j = 1; j <= k + 1 && remainingAll > 0; j++) {
        const pHere = pNotYet * (m / remainingAll);
        const rank = better + j;

        out.rr += pHere / rank;

        if (rank <= K) {
            out.rrK += pHere / rank;
            out.sK += pHere;
        }

        if (rank === 1) {
            out.top1 += pHere;
        }

        pNotYet *= remainingOther / remainingAll;
        remainingOther -= 1;
        remainingAll -= 1;
    }

    return out;
}


function emptyBucket() {
    return { n: 0, top1: 0, rr: 0, rrK: 0, sK: 0, best: 0, worst: 0, tied: 0 };
}


function addTo(bucket, metrics) {
    bucket.n += 1;
    bucket.top1 += metrics.top1;
    bucket.rr += metrics.rr;
    bucket.rrK += metrics.rrK;
    bucket.sK += metrics.sK;
    bucket.best += metrics.best;
    bucket.worst += metrics.worst;
    bucket.tied += metrics.tied;
}


function pad(value, width, right) {
    const s = String(value);

    if (s.length >= width) {
        return s;
    }

    return right ? ' '.repeat(width - s.length) + s : s + ' '.repeat(width - s.length);
}


function f3(x) {
    return x.toFixed(3);
}


function formatRaw(raw) {
    if (raw == null || Number.isNaN(raw)) {
        return 'n/a';
    }

    if (typeof raw === 'number' && !Number.isInteger(raw)) {
        return raw.toFixed(3);
    }

    return String(raw);
}


function printCase(c, results, verbose) {
    const pool = c.candidates.length;

    console.log(`${c.id}  [${c.group}${c.bucket ? ' / ' + c.bucket : ''}]  query=${JSON.stringify(c.query)}  intended=${JSON.stringify(c.intended)}  pool=${pool}`);

    for (let i = 0; i < results.length; i++) {
        const r = results[i];
        const { better, k } = r.group;
        const mark = better === 0 && k === 0 ? '*' : (better === 0 ? '~' : ' ');
        const band = k === 0 ? `rank ${better + 1}` : `rank ${better + 1}–${better + k + 1} (tied with ${k})`;

        if (verbose) {
            const order = r.raws
                .map((raw, idx) => ({ term: c.candidates[idx], raw, key: r.keys[idx] }))
                .sort((a, b) => a.key - b.key || a.term.localeCompare(b.term))
                .slice(0, 12)
                .map((item) => `${item.term}:${formatRaw(item.raw)}`)
                .join('  ');

            console.log(`  ${mark} ${pad(r.name, 13)} ${pad(band, 28)} ${order}${pool > 12 ? '  …' : ''}`);
        } else {
            console.log(`  ${mark} ${pad(r.name, 13)} ${band}`);
        }
    }

    console.log('');
}


function printTable(title, buckets, methodNames) {
    const tableN = Math.max(...methodNames.map((m) => (buckets[m] ? buckets[m].n : 0)));

    console.log(title);
    console.log(pad('method', 15) + pad('top-1', 7, true) + pad('MRR', 7, true) + pad('[worst  best]', 16, true) + pad(`MRR@${K}`, 8, true) + pad(`S@${K}`, 7, true) + pad('ties', 7, true));

    for (let i = 0; i < methodNames.length; i++) {
        const b = buckets[methodNames[i]];

        if (!b || b.n === 0) {
            console.log(pad(methodNames[i], 15) + pad('-', 7, true));
            continue;
        }

        console.log(
            pad(methodNames[i], 15) +
            pad(f3(b.top1 / b.n), 7, true) +
            pad(f3(b.rr / b.n), 7, true) +
            pad(`[${f3(b.worst / b.n)} ${f3(b.best / b.n)}]`, 16, true) +
            pad(f3(b.rrK / b.n), 8, true) +
            pad(f3(b.sK / b.n), 7, true) +
            pad(`${(100 * b.tied / b.n).toFixed(1)}%`, 7, true) +
            (b.n !== tableN ? `  n=${b.n}` : '')
        );
    }
}


function printBucketTable(group, perBucket, bucketNames, methodNames) {
    const col = 14;

    console.log(`\n${group}: MRR by ${perBucket.label}`);
    console.log(pad('method', 15) + bucketNames.map((b) => pad(`${b} (${perBucket.n[b]})`, col, true)).join(''));

    for (let i = 0; i < methodNames.length; i++) {
        const line = [pad(methodNames[i], 15)];

        for (let j = 0; j < bucketNames.length; j++) {
            const b = perBucket.data[methodNames[i]][bucketNames[j]];

            line.push(pad(b && b.n ? f3(b.rr / b.n) : '-', col, true));
        }

        console.log(line.join(''));
    }
}


function argValue(argv, flag) {
    const i = argv.indexOf(flag);

    if (i === -1 || i + 1 >= argv.length) {
        return null;
    }

    return argv[i + 1];
}


function orderedUnique(values) {
    const out = [];

    for (let i = 0; i < values.length; i++) {
        if (values[i] != null && out.indexOf(values[i]) === -1) {
            out.push(values[i]);
        }
    }

    return out;
}


/**
 * Pool protocol shared by every dimension: score all candidates, find the
 * intended's tie group, accumulate expected metrics overall, per group and,
 * where cases carry one, per bucket.
 *
 * Cases: { id, group, query, intended, candidates, bucket?, corpus?, popularity? }.
 * Scorers: { name, lowerIsBetter, score(q, c), ineligible?(raw), prepare?(candidates, corpus, kase), applies?(kase) }.
 * A scorer whose applies(kase) is false is skipped for that case and its rows
 * say how many cases it covered. With --dump <file>, each case's expected
 * reciprocal rank per method is written as JSON for eval/significance.js.
 */
function runPoolEval(options) {
    const {
        title,
        blurb,
        cases,
        scorers,
        bucketLabel = 'bucket',
        notes = [],
        argv = process.argv
    } = options;

    const verbose = argv.indexOf('--verbose') !== -1;
    const groupFilter = argValue(argv, '--group');
    const dumpPath = argValue(argv, '--dump');
    const dump = dumpPath ? [] : null;
    const selected = groupFilter ? cases.filter((c) => c.group === groupFilter) : cases;
    const methodNames = scorers.map((s) => s.name);
    const printEach = verbose || selected.length <= 40;

    if (selected.length === 0) {
        console.error('no cases' + (groupFilter ? ` in group ${groupFilter}` : ''));
        process.exit(1);
    }

    console.log(title);
    console.log(blurb);

    for (let i = 0; i < notes.length; i++) {
        console.log(notes[i]);
    }

    console.log(`Running ${selected.length} case(s)` + (groupFilter ? ` [group=${groupFilter}]` : '') + (printEach ? '' : ' (summary only; pass --verbose for per-case)') + '.\n');

    const overall = {};
    const byGroup = {};
    const byBucket = {};

    for (let i = 0; i < methodNames.length; i++) {
        overall[methodNames[i]] = emptyBucket();
    }

    let preparedFor = null;

    for (let i = 0; i < selected.length; i++) {
        const c = selected[i];

        if (c.candidates !== preparedFor) {
            for (let s = 0; s < scorers.length; s++) {
                if (typeof scorers[s].prepare === 'function') {
                    scorers[s].prepare(c.candidates, c.corpus, c);
                }
            }

            preparedFor = c.candidates;
        }

        if (!byGroup[c.group]) {
            byGroup[c.group] = {};
            byBucket[c.group] = { label: bucketLabel, n: {}, data: {} };

            for (let s = 0; s < methodNames.length; s++) {
                byGroup[c.group][methodNames[s]] = emptyBucket();
                byBucket[c.group].data[methodNames[s]] = {};
            }
        }

        if (c.bucket) {
            byBucket[c.group].n[c.bucket] = (byBucket[c.group].n[c.bucket] || 0) + 1;
        }

        const results = [];
        const perCase = dump ? {} : null;

        for (let s = 0; s < scorers.length; s++) {
            const scorer = scorers[s];

            if (typeof scorer.applies === 'function' && !scorer.applies(c)) {
                continue;
            }

            const { keys, raws } = scoreAll(scorer, c.query, c.candidates);
            const group = tieGroup(keys, c.candidates, c.intended);
            const metrics = caseMetrics(group);

            addTo(overall[scorer.name], metrics);
            addTo(byGroup[c.group][scorer.name], metrics);

            if (perCase) {
                perCase[scorer.name] = metrics.rr;
            }

            if (c.bucket) {
                const slot = byBucket[c.group].data[scorer.name];

                if (!slot[c.bucket]) {
                    slot[c.bucket] = emptyBucket();
                }

                addTo(slot[c.bucket], metrics);
            }

            if (printEach) {
                results.push({ name: scorer.name, group, keys, raws });
            }
        }

        if (dump) {
            dump.push({ id: c.id, group: c.group, bucket: c.bucket || null, rr: perCase });
        }

        if (printEach) {
            printCase(c, results, verbose);
        } else if ((i + 1) % 2000 === 0 || i + 1 === selected.length) {
            console.log(`  … ${i + 1}/${selected.length}`);
        }
    }

    if (!printEach) {
        console.log('');
    }

    const groups = orderedUnique(selected.map((c) => c.group));

    console.log(`Expected values under random tie-break; [worst best] is the MRR band the tie policy alone can move. ties = share of cases where the intended is tied.\n`);
    printTable(`overall  (n=${selected.length})`, overall, methodNames);

    for (let g = 0; g < groups.length; g++) {
        const n = selected.filter((c) => c.group === groups[g]).length;

        console.log('');
        printTable(`${groups[g]}  (n=${n})`, byGroup[groups[g]], methodNames);

        const bucketNames = orderedUnique(selected.filter((c) => c.group === groups[g]).map((c) => c.bucket))
            .sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b));

        if (bucketNames.length > 1) {
            printBucketTable(groups[g], byBucket[groups[g]], bucketNames, methodNames);
        }
    }

    if (dumpPath) {
        fs.writeFileSync(dumpPath, JSON.stringify({ cases: dump }));
        console.log(`\nPer-case expected reciprocal ranks written to ${dumpPath}.`);
    }
}


module.exports = {
    K,
    similarityScorers,
    distanceScorers,
    rankingScorers,
    runPoolEval,
    tieGroup,
    caseMetrics
};
