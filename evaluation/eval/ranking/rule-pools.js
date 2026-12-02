// Load the groups where Kyori's rules decide (see build-rule-pools.js) as
// harness cases, for the held-out train sample (aqc_train_*) or the official
// test split (aqc_*, the run-once confirmation).
//
// The filter-derived pools of pools.json leave every surviving candidate at
// cost 0 under rule 3, so Kyori's order there is its length tie-break. These
// four groups put the ranker where rules 2, 3 and 4 order the candidates:
//
//   aqc_train_all        the pool is the whole catalogue, for every query
//   aqc_train_initial    every catalogue term sharing the query's first folded character
//   aqc_train_substring  every catalogue term containing the folded query (LIKE '%q%')
//   aqc_train_typo       the cases the prefix filter dropped, over the whole catalogue
//
// A pool is what its filter returns. The first-character and substring pools
// are a pure function of the folded query over the catalogue and would be
// 100–200 MB as index lists, so rule-pools.json stores each case with the
// size its filter returned and the loader runs the same filter again, from
// this file, and refuses to load if a size differs. The whole-catalogue
// groups share one candidates array, so corpus-level preparation runs once.

const fs = require('fs');
const path = require('path');
const { fold } = require('../baselines/ir.js');
const { bucketOf } = require('./pools.js');


/** `LIKE 'c%'` on the first folded character: the indices of the terms that share it. */
function initialPool(q, folded) {
    const indices = [];
    const q0 = q.charCodeAt(0);

    for (let i = 0; i < folded.length; i++) {
        if (folded[i].charCodeAt(0) === q0) {
            indices.push(i);
        }
    }

    return indices;
}


/** `LIKE '%q%'`: the indices of the terms containing the folded query. */
function substringPool(q, folded) {
    const indices = [];

    for (let i = 0; i < folded.length; i++) {
        if (folded[i].indexOf(q) !== -1) {
            indices.push(i);
        }
    }

    return indices;
}


/** The sets a rule-pools.json can be built on: set name → data directory. */
const SETS = {
    aqc_train: 'amazon-qac-train',
    aqc: 'amazon-qac'
};

const KINDS = ['initial', 'substring', 'typo', 'all'];

const POOL_FILTERS = {
    initial: initialPool,
    substring: substringPool
};


function rulePoolsFile(set) {
    if (!SETS[set]) {
        throw new Error(`unknown set ${set}; one of ${Object.keys(SETS).join(', ')}`);
    }

    return path.join(__dirname, '..', '..', 'data', SETS[set], 'rule-pools.json');
}


function loadRulePools(group, file) {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const g = data.groups[group];

    if (!g) {
        throw new Error(`${file} has no group ${group}`);
    }

    const catalog = data.catalog;
    const popularity = data.popularity || null;
    const filter = POOL_FILTERS[group.slice(group.lastIndexOf('_') + 1)] || null;
    const folded = filter ? catalog.map(fold) : null;
    const cases = g.cases.map((c) => {
        let candidates = catalog;
        let bucket = c.bucket;

        if (filter) {
            const indices = filter(fold(c.query), folded);

            if (indices.length !== c.size) {
                throw new Error(`${group} ${c.id}: the filter returned ${indices.length} candidates, rule-pools.json says ${c.size}; rebuild with eval/ranking/build-rule-pools.js`);
            }

            candidates = indices.map((i) => catalog[i]);
            bucket = bucketOf(indices.length);
        }

        return {
            id: c.id,
            group,
            bucket,
            query: c.query,
            intended: c.intended,
            candidates,
            corpus: catalog,
            popularity
        };
    });

    return { group, cases, note: `${group}: ${g.note}` };
}


/**
 * The four groups of a set in the harness's order (initial, substring, typo,
 * all), as { cases, notes }; a set whose rule-pools.json is missing gives
 * empty groups and a note saying how to build it.
 */
function loadRuleSet(set) {
    const file = rulePoolsFile(set);
    const groups = KINDS.map((kind) => {
        const group = `${set}_${kind}`;

        return fs.existsSync(file)
            ? loadRulePools(group, file)
            : { group, cases: [], note: `${group}: ${path.relative(path.join(__dirname, '..', '..'), file)} missing — run eval/ranking/build-rule-pools.js --set ${set}.` };
    });

    return {
        cases: groups.flatMap((g) => g.cases),
        notes: groups.map((g) => g.note)
    };
}


module.exports = { SETS, KINDS, rulePoolsFile, loadRulePools, loadRuleSet, initialPool, substringPool };
