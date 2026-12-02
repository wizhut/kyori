// Ranking dimension: three prefix sets, all with filter-derived pools. The
// hand-built prefix/phrase pools are gone — they were v1–v4's own worked
// examples, and a pool here is whatever the filter returns, not a list.

const aqc = require('./cases-aqc.js');
const synth = require('./cases-synth.js');
const aqcTrain = require('./cases-aqc-train.js');

module.exports = {
    cases: aqc.cases.concat(synth.cases, aqcTrain.cases),
    notes: [aqc.note, synth.note, aqcTrain.note]
};
