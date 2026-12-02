// Ranking dimension, second harness: the four groups where Kyori's rules
// decide the order (build-rule-pools.js). Kept apart from index.js because
// the whole-catalogue groups take over an hour for every contestant.
//
// --set picks the split: aqc_train (default), the held-out train sample the
// groups were designed on, or aqc, the official test split, run once to
// confirm a change (versions/v8-experiment.md, "Confirmation on the test
// split").

const { loadRuleSet } = require('./rule-pools.js');

const setArg = process.argv.indexOf('--set');
const set = setArg === -1 ? 'aqc_train' : process.argv[setArg + 1];

module.exports = Object.assign({ set }, loadRuleSet(set));
