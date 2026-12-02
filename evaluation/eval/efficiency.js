#!/usr/bin/env node

// Per-query cost of every contestant, measured the way an application pays
// it: for each query, rank the whole pool -- per-pool preparation when the
// pool changes, one score per candidate, and a numeric sort by the method's
// key. Corpus-wide preparation (IDF tables, vectors) is timed once, outside
// the per-query region, with the heap it retains.
//
// Workloads
//   A  aqc_train: 11 607 filtered autocomplete pools, short prefixes, a new
//      pool per query (so per-pool preparation is paid per query).
//   B  Abt-Buy: 1 081 product names against one fixed 1 079-name pool,
//      long strings on both sides.
//
// Protocol: one untimed warm-up pass per method and workload, so the JIT has
// compiled the hot paths and fuzzysort's per-target cache is filled; then
// PASSES timed passes, the method order rotated each pass, a full GC before
// every pass (run with --expose-gc). Reported: median and 95th-percentile
// latency per query over all timed passes, and throughput in candidate pairs
// per microsecond. One process, one core; nothing else is measured.
// --limit N runs the first N queries of each workload (a quick check).

const path = require('path');
const { methods } = require('@wizhut_tech/kyori');
const { rankingScorers } = require('./lib.js');
const { similarityBaselines } = require('./baselines/index.js');

const PASSES = 3;


function gc() {
    if (typeof global.gc === 'function') {
        global.gc();
    }
}


function heapMB() {
    return process.memoryUsage().heapUsed / 1048576;
}


/** One scorer per distinct method, fresh per workload (scorers cache their corpus). */
function contestants() {
    const byName = {};
    const pick = (list) => list.forEach((s) => { if (!byName[s.name]) byName[s.name] = s; });

    pick(rankingScorers());
    pick(similarityBaselines());

    const order = ['kyori', 'kyori_dist', 'kyori_sim', 'damerau', 'jaro_winkler', 'startswith', 'char_cosine',
        'tfidf_cosine', 'soft_tfidf', 'monge_elkan', 'fuse', 'fuzzysort', 'match_sorter', 'mpc'];
    const list = order.map((n) => byName[n]);

    // The library's own rank(): its sort breaks exact ties alphabetically.
    list.push({
        name: 'kyori.rank()',
        library: true,
        rank: (q, pool) => methods.kyori.rank(q, pool)
    });

    return list;
}


function rankPool(scorer, kase) {
    const pool = kase.candidates;

    if (scorer.library) {
        return scorer.rank(kase.query, pool);
    }

    if (typeof scorer.prepare === 'function') {
        scorer.prepare(pool, kase.corpus, kase);
    }

    const n = pool.length;
    const keys = new Float64Array(n);

    for (let i = 0; i < n; i++) {
        const raw = scorer.score(kase.query, pool[i]);
        const ineligible = raw == null || Number.isNaN(raw) || (scorer.ineligible ? scorer.ineligible(raw) : false);

        keys[i] = ineligible ? Number.POSITIVE_INFINITY : (scorer.lowerIsBetter ? raw : -raw);
    }

    const order = new Array(n);

    for (let i = 0; i < n; i++) {
        order[i] = i;
    }

    order.sort((a, b) => keys[a] - keys[b]);

    return order;
}


function quantile(sorted, p) {
    return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}


function runWorkload(label, cases) {
    const scorers = contestants().filter((s) => !s.applies || s.applies(cases[0]));
    const pairs = cases.reduce((sum, c) => sum + c.candidates.length, 0);
    const prep = {};
    const latencies = {};
    const totals = {};

    // Corpus-wide preparation, once, outside the per-query region.
    for (let s = 0; s < scorers.length; s++) {
        const scorer = scorers[s];

        latencies[scorer.name] = [];
        totals[scorer.name] = 0;

        if (scorer.library || typeof scorer.prepare !== 'function' || scorer.name === 'fuse' || scorer.name === 'match_sorter' || scorer.name === 'mpc') {
            continue;
        }

        gc();
        const before = heapMB();
        const t0 = process.hrtime.bigint();

        scorer.prepare(cases[0].candidates, cases[0].corpus, cases[0]);

        const ms = Number(process.hrtime.bigint() - t0) / 1e6;

        gc();
        prep[scorer.name] = { ms, mb: heapMB() - before };
    }

    // Warm-up: one full, untimed pass per method.
    for (let s = 0; s < scorers.length; s++) {
        for (let i = 0; i < cases.length; i++) {
            rankPool(scorers[s], cases[i]);
        }
    }

    for (let pass = 0; pass < PASSES; pass++) {
        for (let k = 0; k < scorers.length; k++) {
            const scorer = scorers[(k + pass) % scorers.length];
            const lat = latencies[scorer.name];

            gc();

            const start = process.hrtime.bigint();

            for (let i = 0; i < cases.length; i++) {
                const t0 = process.hrtime.bigint();

                rankPool(scorer, cases[i]);
                lat.push(Number(process.hrtime.bigint() - t0) / 1e3);
            }

            totals[scorer.name] += Number(process.hrtime.bigint() - start) / 1e3;
        }
    }

    const rows = scorers.map((scorer) => {
        const lat = latencies[scorer.name].slice().sort((a, b) => a - b);

        return {
            name: scorer.name,
            median: quantile(lat, 0.5),
            p95: quantile(lat, 0.95),
            throughput: (pairs * PASSES) / totals[scorer.name],
            prep: prep[scorer.name] || null
        };
    });

    console.log(`\n${label}: ${cases.length} queries, ${pairs} candidate pairs per pass, ${PASSES} timed passes after one warm-up`);
    console.log('method          median µs/query   p95 µs/query   pairs/µs    corpus prep');

    for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const prepText = r.prep ? `${r.prep.ms.toFixed(0)} ms, ${r.prep.mb.toFixed(1)} MB` : '-';

        console.log(
            r.name.padEnd(16) + r.median.toFixed(1).padStart(15) + r.p95.toFixed(1).padStart(15) +
            r.throughput.toFixed(2).padStart(11) + '    ' + prepText
        );
    }

    return { rows, latencies };
}


function bucketTable(cases, latencies, names) {
    const buckets = [...new Set(cases.map((c) => c.bucket))].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

    console.log('\nA by pool size: median µs/query');
    console.log('method          ' + buckets.map((b) => b.padStart(11)).join(''));

    for (let i = 0; i < names.length; i++) {
        const lat = latencies[names[i]];
        const cells = buckets.map((b) => {
            const xs = [];

            for (let pass = 0; pass < PASSES; pass++) {
                for (let j = 0; j < cases.length; j++) {
                    if (cases[j].bucket === b) {
                        xs.push(lat[pass * cases.length + j]);
                    }
                }
            }

            xs.sort((x, y) => x - y);

            return quantile(xs, 0.5).toFixed(1).padStart(11);
        });

        console.log(names[i].padEnd(16) + cells.join(''));
    }
}


function main() {
    if (typeof global.gc !== 'function') {
        console.error('run with node --expose-gc (npm run eval:efficiency does)');
        process.exit(2);
    }

    const os = require('os');

    console.log(`Efficiency: ${os.cpus()[0].model}, ${os.cpus().length} cores (one used), ${Math.round(os.totalmem() / 1073741824)} GB, Node ${process.version}, ${os.type()} ${os.release()}.`);

    const limitAt = process.argv.indexOf('--limit');
    const limit = limitAt === -1 ? Infinity : parseInt(process.argv[limitAt + 1], 10);
    const a = require(path.join(__dirname, 'ranking', 'cases-aqc-train.js')).cases.slice(0, limit);
    const b = require(path.join(__dirname, 'similarity', 'cases-abt.js')).slice(0, limit);
    const resultA = runWorkload('A  aqc_train (autocomplete pools)', a);

    bucketTable(a, resultA.latencies, resultA.rows.map((r) => r.name));
    runWorkload('B  abt (fixed pool, long strings)', b);
}


main();
