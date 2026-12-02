#!/usr/bin/env node

// The typo group (aqc_train_typo, or aqc_typo with --set aqc) read by whether Kyori's rule 3 reaches
// the intended: same first folded character and a prefix edit distance
// within ⌊|q|/3⌋. Where it does, the cost is the edit count; where it does
// not, rule 4 charges the intended for its length and its displaced words
// while any catalogue term that extends the typed text costs 0. Reads the
// per-case dump the rules harness writes (eval/.dumps/ranking_rules.json;
// `npm run eval:ranking:rules -- --dump eval/.dumps/ranking_rules.json`)
// and prints MRR per method on the two halves, and on the 4+ edits band
// what the pairs look like. eval/significance.js takes the same split from
// reachByCase() for its rows on the two halves.

const fs = require('fs');
const path = require('path');
const { fold } = require('../baselines/ir.js');

const { rulePoolsFile } = require('./rule-pools.js');

const ROOT = path.join(__dirname, '..', '..');


/** Whether Kyori's rule 3 reaches the intended of a typo case: same first folded character, within ⌊|q|/3⌋ prefix edits. */
function reachesIntended(c) {
    return Boolean(c.sameFirst) && c.edits <= Math.floor(fold(c.query).length / 3);
}


/** Case id → whether rule 3 reaches the intended, over the typo group of a set's rule-pools.json (aqc_train by default; aqc for the test split). */
function reachByCase(set = 'aqc_train') {
    const pools = JSON.parse(fs.readFileSync(rulePoolsFile(set), 'utf8'));

    return new Map(pools.groups[`${set}_typo`].cases.map((c) => [c.id, reachesIntended(c)]));
}


module.exports = { reachesIntended, reachByCase };

if (require.main !== module) {
    return;
}

const setArg = process.argv.indexOf('--set');
const set = setArg === -1 ? 'aqc_train' : process.argv[setArg + 1];
const group = `${set}_typo`;
const dumpFile = path.join(ROOT, 'eval', '.dumps', set === 'aqc_train' ? 'ranking_rules.json' : 'ranking_rules_test.json');

if (!fs.existsSync(dumpFile)) {
    console.error(`${dumpFile} missing: run npm run eval:ranking:rules -- --set ${set} --dump ${path.relative(ROOT, dumpFile)}`);
    process.exit(1);
}

const pools = JSON.parse(fs.readFileSync(rulePoolsFile(set), 'utf8'));
const dump = JSON.parse(fs.readFileSync(dumpFile, 'utf8')).cases.filter((c) => c.group === group);
const rr = new Map(dump.map((c) => [c.id, c.rr]));
const cases = pools.groups[group].cases;
const methods = Object.keys(dump[0].rr);
const halves = { 'rule 3 reaches the intended': [], 'rule 3 does not': [] };

for (const c of cases) {
    halves[reachesIntended(c) ? 'rule 3 reaches the intended' : 'rule 3 does not'].push(c);
}

console.log(`${group} (${cases.length}): MRR by whether Kyori's rule 3 reaches the intended (same first character, within ⌊|q|/3⌋ edits)\n`);
console.log('method'.padEnd(15) + Object.keys(halves).map((h) => `${h} (${halves[h].length})`.padStart(34)).join(''));

for (const m of methods) {
    const line = [m.padEnd(15)];

    for (const h of Object.keys(halves)) {
        const list = halves[h];
        const sum = list.reduce((s, c) => s + rr.get(c.id)[m], 0);

        line.push((sum / list.length).toFixed(3).padStart(34));
    }

    console.log(line.join(''));
}

const far = cases.filter((c) => c.edits >= 4);
let shareWord = 0;
let queryLonger = 0;
let firstDiffers = 0;

for (const c of far) {
    const q = fold(c.query);
    const t = fold(c.intended);
    const words = new Set(t.split(' '));

    if (q.split(' ').some((w) => words.has(w))) {
        shareWord += 1;
    }

    if (q.length > t.length) {
        queryLonger += 1;
    }

    if (!c.sameFirst) {
        firstDiffers += 1;
    }
}

console.log(`\n4+ edits (${far.length}): ${shareWord} share a whole word with the intended, ${queryLonger} are longer than the intended, ${firstDiffers} start with a different character.`);
