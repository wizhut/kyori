#!/usr/bin/env node

// A quick timing of the whole-catalogue job: rank all 18 846 held-out
// catalogue terms for one typed prefix, the way an application calls the
// library (kyori.rank, fuzzysort.go), on the first 1 000 held-out queries.
// Three timed passes after one warm-up; median and 95th percentile per
// query. Not the efficiency benchmark (eval/efficiency.js), which times the
// filter-derived pools; this is the RESULTS.md note on the catalogue job.

const path = require('path');
const { methods } = require('@wizhut_tech/kyori');
const fuzzysort = require('fuzzysort');

const data = require(path.join(__dirname, '..', '..', 'data', 'amazon-qac-train', 'ranking-data.json'));
const catalog = data.catalog;
const queries = data.cases.slice(0, 1000).map((c) => c.query);
const PASSES = 3;

const contestants = [
    { name: 'kyori.rank()', run: (q) => methods.kyori.rank(q, catalog) },
    { name: 'fuzzysort.go()', run: (q) => fuzzysort.go(q, catalog) }
];


function percentile(sorted, p) {
    return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}


console.log(`Whole catalogue: ${catalog.length} terms, ${queries.length} queries, ${PASSES} timed passes after one warm-up (one core, Node ${process.version}).`);
console.log('contestant        median µs/query   p95 µs/query');

for (const c of contestants) {
    const times = [];
    let sink = 0;

    for (let pass = 0; pass <= PASSES; pass++) {
        for (let i = 0; i < queries.length; i++) {
            const t0 = process.hrtime.bigint();
            const out = c.run(queries[i]);

            const us = Number(process.hrtime.bigint() - t0) / 1000;

            sink += out.length;

            if (pass > 0) {
                times.push(us);
            }
        }
    }

    times.sort((a, b) => a - b);
    console.log(c.name.padEnd(16) + percentile(times, 0.5).toFixed(1).padStart(16) + percentile(times, 0.95).toFixed(1).padStart(15) + (sink < 0 ? '' : ''));
}
