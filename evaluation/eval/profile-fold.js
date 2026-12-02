#!/usr/bin/env node

// How much of Kyori's per-candidate time is string folding?
//
// kyori.distance folds both strings on every call, and rankKey too (since
// 0.6.0 the candidate's length is read off the fold already made; 0.5.x
// folded it a third time). This times distance, rankKey and the fold alone
// over every candidate pair of the aqc_train pools (best of three passes
// after two warm-up passes). The fold is not exported, so this one script
// reaches into the installed package's files: fold() below repeats
// kyori_core.js's definition over its transliterate(); keep them in step.

const path = require('path');
const { methods: { kyori } } = require('@wizhut_tech/kyori');

const root = path.dirname(require.resolve('@wizhut_tech/kyori/package.json'));
const { transliterate } = require(path.join(root, 'src', 'common', 'transliterate.js'));
const SEPARATORS = /[\s\-‐-—]+/g;

const fold = (value) => (value == null ? '' : transliterate(value)
    .toLowerCase()
    .replace(SEPARATORS, ' ')
    .trim());


function main() {
    const cases = require('./ranking/cases-aqc-train.js').cases;
    const pairs = [];

    for (const c of cases) {
        for (const t of c.candidates) {
            pairs.push([c.query, t]);
        }
    }

    const time = (label, fn) => {
        for (let r = 0; r < 2; r++) {
            for (const [q, t] of pairs) {
                fn(q, t);
            }
        }

        let best = Infinity;

        for (let rep = 0; rep < 3; rep++) {
            if (typeof global.gc === 'function') {
                global.gc();
            }

            const t0 = process.hrtime.bigint();
            let sink = 0;

            for (const [q, t] of pairs) {
                sink += fn(q, t) ? 1 : 0;
            }

            best = Math.min(best, Number(process.hrtime.bigint() - t0) / 1e3);

            if (sink < 0) {
                console.log(sink);
            }
        }

        const perPair = best / pairs.length;

        console.log(label.padEnd(36) + perPair.toFixed(3).padStart(8) + ' µs/pair');

        return perPair;
    };

    console.log(`aqc_train, ${pairs.length} pairs; best of 3 passes after 2 warm-up passes`);

    const distance = time('kyori.distance(q, t)', (q, t) => kyori.distance(q, t));
    const rankKey = time('kyori.rankKey(q, t)', (q, t) => kyori.rankKey(q, t));
    const both = time('fold(q) + fold(t)', (q, t) => fold(q).length + fold(t).length);
    const one = time('fold(t)', (q, t) => fold(t).length);

    console.log(`\nfolding share of distance: ${(100 * both / distance).toFixed(0)}%`);
    console.log(`folding share of rankKey (two folds): ${(100 * both / rankKey).toFixed(0)}%`);
    console.log(`rankKey − distance: ${(rankKey - distance).toFixed(3)} µs/pair, against ${one.toFixed(3)} for one fold(t)`);
}


main();
