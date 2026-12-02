#!/usr/bin/env node

const { runPoolEval, distanceScorers } = require('../lib.js');
const cases = require('./index.js');

runPoolEval({
    title: 'Distance eval: intended should have the lowest cost.',
    blurb: [
        'Library distance() (kyori, damerau, jaro_winkler) and char_cosine under the same pool protocol.',
        'Groups: typo, fold, cognitive, spell (Norvig / Birkbeck lineage misspellings).'
    ].join('\n'),
    cases,
    scorers: distanceScorers()
});
