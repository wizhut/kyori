#!/usr/bin/env node

const { runPoolEval, rankingScorers } = require('../lib.js');
const { cases, notes } = require('./index.js');

runPoolEval({
    title: 'Ranking eval: ORDER BY after WHERE — the intended completion should come first in what the prefix filter returned.',
    blurb: [
        'Pools are the filter output for the typed prefix (prefix or one-edit window, no planted distractors).',
        'Contestants: library ranking keys (kyori, kyori_sim as the similarity-as-sort-key ablation, damerau, jaro_winkler),',
        'startswith (LIKE q% ORDER BY length), char_cosine, the typeahead libraries Fuse.js, fuzzysort, match-sorter,',
        'and mpc (most popular completion) where the group carries train popularity. aqc_train is the held-out sample Kyori\'s design never saw.'
    ].join('\n'),
    notes,
    cases,
    scorers: rankingScorers(),
    bucketLabel: 'pool size'
});
