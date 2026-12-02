#!/usr/bin/env node

const { runPoolEval, rankingScorers } = require('../lib.js');
const { cases, notes, set } = require('./index-rules.js');

runPoolEval({
    title: 'Ranking eval where the rules decide: the intended completion should come first where Kyori\'s rules 2, 3 and 4 order the candidates, not its length tie-break.',
    blurb: [
        `Four groups on the AmazonQAC ${set === 'aqc' ? 'official test split, run once to confirm' : 'held-out train sample'} (eval/ranking/build-rule-pools.js --set ${set}): the whole catalogue as the pool,`,
        'the first-character pool, the substring pool, and the prefix filter\'s own misses over the whole catalogue.',
        'Same contestants as eval:ranking: library ranking keys (kyori, kyori_dist, kyori_sim, damerau, jaro_winkler),',
        'startswith, char_cosine, Fuse.js, fuzzysort, match-sorter and mpc (most popular completion, on the train popularity).'
    ].join('\n'),
    notes,
    cases,
    scorers: rankingScorers(),
    bucketLabel: 'bucket'
});
