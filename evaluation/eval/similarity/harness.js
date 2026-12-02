#!/usr/bin/env node

const { runPoolEval, similarityScorers } = require('../lib.js');
const cases = require('./index.js');

runPoolEval({
    title: 'Similarity eval: intended should have the highest resemblance.',
    blurb: [
        'Library similarity() (kyori, damerau, jaro_winkler) against the name-matching baselines',
        'tfidf_cosine, soft_tfidf, monge_elkan (Cohen, Ravikumar & Fienberg 2003) and char_cosine.',
        'Fodors / Abt / Amazon–Google / DBLP–ACM: Magellan EM → gold match ranks first in the name/title pool.'
    ].join('\n'),
    cases,
    scorers: similarityScorers()
});
