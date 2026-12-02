#!/usr/bin/env node

// Paired significance tests for the comparisons the results rest on.
//
// The unit is a case: d_i is the difference between two methods' expected
// reciprocal ranks on the same case (ties already integrated out, as in the
// harness), so mean(d) is the difference in MRR. Reported per comparison: a
// 95% percentile interval from a paired bootstrap over cases, and the p-value
// of a two-sided paired randomization (sign-flip) test, Holm-adjusted across
// the whole family. The generator is seeded, so the numbers reproduce.
//
// Per-case data comes from each harness's --dump option. Dumps are cached in
// eval/.dumps/ (gitignored); --fresh recomputes them. The similarity harness
// takes several minutes and the ranking-rules harness (the four groups where
// Kyori's rules decide, over the whole catalogue) over an hour.
//
// Three families: the comparisons the claims rest on (one Holm family, the
// papers' numbers), then the candidate v8 cost's own on the held-out train
// groups it was designed on, then its run-once confirmation on the test
// split's rules groups (versions/v8-experiment.md); --v8 prints the last
// two alone.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { reachByCase } = require('./ranking/typo-split.js');

const DUMPS = path.join(__dirname, '.dumps');
const ITERATIONS = 10000;
const SEED = 20260923;

/** Which harness writes each dump, with the arguments it takes before --dump. */
const HARNESSES = {
    ranking: [path.join('ranking', 'harness.js')],
    ranking_rules: [path.join('ranking', 'harness-rules.js')],
    ranking_rules_test: [path.join('ranking', 'harness-rules.js'), '--set', 'aqc'],
    similarity: [path.join('similarity', 'harness.js')],
    distance: [path.join('distance', 'harness.js')]
};

/** Kyori against every other contestant on each group where its rules decide (mpc runs on all four: they carry the train popularity). */
const RULE_GROUPS = ['aqc_train_all', 'aqc_train_initial', 'aqc_train_substring', 'aqc_train_typo'];
const RULE_CONTESTANTS = ['fuzzysort', 'fuse', 'match_sorter', 'startswith', 'char_cosine', 'jaro_winkler', 'damerau', 'kyori_dist', 'kyori_sim'];

const COMPARISONS = [
    // RQ1: order on a filtered list, held-out split
    { dim: 'ranking', group: 'aqc_train', a: 'kyori', b: 'startswith' },
    { dim: 'ranking', group: 'aqc_train', a: 'kyori', b: 'fuzzysort' },
    { dim: 'ranking', group: 'aqc_train', a: 'kyori', b: 'fuse' },
    { dim: 'ranking', group: 'aqc_train', a: 'kyori', b: 'match_sorter' },
    { dim: 'ranking', group: 'aqc_train', a: 'mpc', b: 'kyori' },
    { dim: 'ranking', group: 'aqc_train', bucket: '2–9', a: 'mpc', b: 'kyori' },
    // RQ2: the ablations, both splits
    { dim: 'ranking', group: 'aqc_train', a: 'kyori', b: 'kyori_dist' },
    { dim: 'ranking', group: 'aqc_train', a: 'kyori', b: 'kyori_sim' },
    { dim: 'ranking', group: 'aqc', a: 'kyori', b: 'kyori_dist' },
    { dim: 'ranking', group: 'aqc', a: 'kyori', b: 'kyori_sim' },
    // RQ1 on the test split, for the "same order on both splits" claim
    { dim: 'ranking', group: 'aqc', a: 'kyori', b: 'startswith' },
    { dim: 'ranking', group: 'aqc', a: 'kyori', b: 'fuzzysort' },
    { dim: 'ranking', group: 'aqc', a: 'kyori', b: 'fuse' },
    // RQ3: resemblance on the two suites that discriminate, and edit cost
    { dim: 'similarity', group: 'abt', a: 'char_cosine', b: 'kyori' },
    { dim: 'similarity', group: 'abt', a: 'soft_tfidf', b: 'kyori' },
    { dim: 'similarity', group: 'amazon_google', a: 'char_cosine', b: 'kyori' },
    { dim: 'similarity', group: 'amazon_google', a: 'soft_tfidf', b: 'kyori' },
    { dim: 'distance', group: 'spell', a: 'jaro_winkler', b: 'kyori' },
    { dim: 'distance', group: 'spell', a: 'damerau', b: 'kyori' }
].concat(
    // RQ1 where the rules decide: the four held-out groups of build-rule-pools.js
    RULE_GROUPS.flatMap((group) => RULE_CONTESTANTS
        .map((b) => ({ dim: 'ranking_rules', group, a: 'kyori', b }))
        .concat([{ dim: 'ranking_rules', group, a: 'mpc', b: 'kyori' }]))
);

/**
 * The candidate v8 cost (eval/ranking/kyori-v8.js, versions/v8-experiment.md)
 * against v7, char cosine and Fuse.js on the held-out pools and on each
 * group where the rules decide, the typo group also by whether rule 3
 * reaches the intended (`split`, printed as `reach` / `miss`), and against its other rule-4 variant where
 * the dump carries one (KYORI_V8_ALT). A second Holm family of its own, so
 * the family above and the numbers the papers cite do not move.
 */
const V8_RIVALS = ['kyori', 'char_cosine', 'fuse'];
const V8_TEST_RIVALS = ['kyori', 'fuse', 'char_cosine', 'fuzzysort', 'startswith'];
const TEST_RULE_GROUPS = ['aqc_all', 'aqc_initial', 'aqc_substring', 'aqc_typo'];
const V8_COMPARISONS = V8_RIVALS.map((b) => ({ dim: 'ranking', group: 'aqc_train', a: 'kyori_v8', b })).concat(
    RULE_GROUPS.flatMap((group) => V8_RIVALS.map((b) => ({ dim: 'ranking_rules', group, a: 'kyori_v8', b }))),
    ['reaches', 'misses'].flatMap((split) => V8_RIVALS.map((b) => ({ dim: 'ranking_rules', group: 'aqc_train_typo', split, a: 'kyori_v8', b }))),
    RULE_GROUPS.map((group) => ({ dim: 'ranking_rules', group, a: 'kyori_v8', b: 'kyori_v8_alt' })),
    ['reaches', 'misses'].map((split) => ({ dim: 'ranking_rules', group: 'aqc_train_typo', split, a: 'kyori_v8', b: 'kyori_v8_alt' }))
);

/**
 * The run-once confirmation of the candidate on the test split's rules
 * groups (build-rule-pools.js --set aqc): v8 against v7, Fuse.js, char
 * cosine, fuzzysort and startswith on each of the four groups and on the
 * typo group's two halves by rule 3's reach. A third Holm family of its own.
 */
const V8_TEST_COMPARISONS = TEST_RULE_GROUPS.flatMap((group) => V8_TEST_RIVALS.map((b) => ({ dim: 'ranking_rules_test', group, a: 'kyori_v8', b }))).concat(
    ['reaches', 'misses'].flatMap((split) => V8_TEST_RIVALS.map((b) => ({ dim: 'ranking_rules_test', group: 'aqc_typo', split, a: 'kyori_v8', b })))
);


/** mulberry32: small, fast, seedable. */
function generator(seed) {
    let state = seed >>> 0;

    return function next() {
        state = (state + 0x6D2B79F5) >>> 0;

        let t = state;

        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}


function loadDump(dim, fresh) {
    const file = path.join(DUMPS, `${dim}.json`);

    if (fresh || !fs.existsSync(file)) {
        fs.mkdirSync(DUMPS, { recursive: true });
        console.error(`running the ${dim} harness to dump per-case results …`);

        const [script, ...args] = HARNESSES[dim];
        const run = spawnSync(process.execPath, [path.join(__dirname, script), ...args, '--dump', file], {
            cwd: path.join(__dirname, '..'),
            stdio: ['ignore', 'ignore', 'inherit'],
            maxBuffer: 1 << 30
        });

        if (run.status !== 0) {
            console.error(`the ${dim} harness failed`);
            process.exit(1);
        }
    }

    return JSON.parse(fs.readFileSync(file, 'utf8')).cases;
}


const reach = {};


/** Case id → whether rule 3 reaches the intended, for the typo group of the split a comparison names. */
function reachFor(cmp) {
    const set = cmp.group.startsWith('aqc_train') ? 'aqc_train' : 'aqc';

    if (!reach[set]) {
        reach[set] = reachByCase(set);
    }

    return reach[set];
}


function differences(cases, cmp) {
    const d = [];
    const split = cmp.split ? reachFor(cmp) : null;

    for (let i = 0; i < cases.length; i++) {
        const c = cases[i];

        if (c.group !== cmp.group || (cmp.bucket && c.bucket !== cmp.bucket)) {
            continue;
        }

        if (split && split.get(c.id) !== (cmp.split === 'reaches')) {
            continue;
        }

        if (c.rr[cmp.a] === undefined || c.rr[cmp.b] === undefined) {
            continue;
        }

        d.push(c.rr[cmp.a] - c.rr[cmp.b]);
    }

    return Float64Array.from(d);
}


function mean(d) {
    let sum = 0;

    for (let i = 0; i < d.length; i++) {
        sum += d[i];
    }

    return sum / d.length;
}


function bootstrapInterval(d, next) {
    const n = d.length;
    const means = new Float64Array(ITERATIONS);

    for (let b = 0; b < ITERATIONS; b++) {
        let sum = 0;

        for (let i = 0; i < n; i++) {
            sum += d[(next() * n) | 0];
        }

        means[b] = sum / n;
    }

    means.sort();

    return [means[Math.floor(0.025 * ITERATIONS)], means[Math.ceil(0.975 * ITERATIONS) - 1]];
}


function randomizationP(d, next) {
    const n = d.length;
    const observed = Math.abs(mean(d));
    let extreme = 0;

    for (let b = 0; b < ITERATIONS; b++) {
        let sum = 0;

        for (let i = 0; i < n; i++) {
            sum += next() < 0.5 ? d[i] : -d[i];
        }

        if (Math.abs(sum / n) >= observed - 1e-12) {
            extreme += 1;
        }
    }

    return (extreme + 1) / (ITERATIONS + 1);
}


/** Holm step-down adjustment, returned in the input order. */
function holm(ps) {
    const order = ps.map((p, i) => [p, i]).sort((x, y) => x[0] - y[0]);
    const adjusted = new Array(ps.length);
    let running = 0;

    for (let k = 0; k < order.length; k++) {
        running = Math.max(running, Math.min(1, (ps.length - k) * order[k][0]));
        adjusted[order[k][1]] = running;
    }

    return adjusted;
}


function formatP(p) {
    return p < 0.001 ? '<0.001' : p.toFixed(3);
}


function signed(x) {
    return (x >= 0 ? '+' : '') + x.toFixed(4);
}


/** One Holm family: every comparison with data, tested in order on one seeded generator, printed as a table. */
function family(title, comparisons, dumps) {
    const next = generator(SEED);
    const rows = [];

    for (let i = 0; i < comparisons.length; i++) {
        const cmp = comparisons[i];
        const d = differences(dumps[cmp.dim], cmp);

        if (d.length === 0) {
            continue;
        }

        const [lo, hi] = bootstrapInterval(d, next);

        rows.push({ cmp, n: d.length, diff: mean(d), lo, hi, p: randomizationP(d, next) });
    }

    const adjusted = holm(rows.map((r) => r.p));

    console.log(`${title}: ${ITERATIONS} bootstrap resamples (95% percentile interval) and ${ITERATIONS} sign flips (two-sided); p-values Holm-adjusted over ${rows.length} comparisons. Seed ${SEED}.\n`);
    console.log('group                comparison                       n     ΔMRR    95% interval        p        p(Holm)');

    for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const where = r.cmp.group + (r.cmp.bucket ? ` ${r.cmp.bucket}` : '') + (r.cmp.split ? ` ${r.cmp.split === 'reaches' ? 'reach' : 'miss'}` : '');
        const what = `${r.cmp.a} − ${r.cmp.b}`;

        console.log(
            where.padEnd(21) + what.padEnd(28) + String(r.n).padStart(6) + '  ' + signed(r.diff).padStart(8) +
            `  [${signed(r.lo)}, ${signed(r.hi)}]`.padEnd(22) + formatP(r.p).padStart(8) + formatP(adjusted[i]).padStart(11)
        );
    }
}


function main() {
    const fresh = process.argv.indexOf('--fresh') !== -1;
    const v8Only = process.argv.indexOf('--v8') !== -1;
    const families = (v8Only ? [] : [['Paired tests on per-case expected reciprocal rank', COMPARISONS]])
        .concat([
            ['The candidate v8 cost (eval/ranking/kyori-v8.js) on the held-out train groups it was designed on, its own family', V8_COMPARISONS],
            ['The candidate v8 cost on the test split\'s rules groups, run once to confirm, its own family', V8_TEST_COMPARISONS]
        ]);
    const dims = [...new Set(families.flatMap((f) => f[1].map((c) => c.dim)))];
    const dumps = {};

    for (let i = 0; i < dims.length; i++) {
        dumps[dims[i]] = loadDump(dims[i], fresh);
    }

    for (let i = 0; i < families.length; i++) {
        if (i > 0) {
            console.log('');
        }

        family(families[i][0], families[i][1], dumps);
    }
}


main();
