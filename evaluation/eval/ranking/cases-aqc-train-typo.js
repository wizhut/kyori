// Held-out AmazonQAC train sample, the cases the prefix filter dropped
// because the intended did not pass it, ranked over the whole catalogue:
// the typo regime, bucketed by the prefix edit distance to the intended.
// See build-rule-pools.js and rule-pools.js.

const fs = require('fs');
const path = require('path');
const { loadRulePools } = require('./rule-pools.js');

const file = path.join(__dirname, '..', '..', 'data', 'amazon-qac-train', 'rule-pools.json');

module.exports = fs.existsSync(file)
    ? loadRulePools('aqc_train_typo', file)
    : { group: 'aqc_train_typo', cases: [], note: 'aqc_train_typo: data/amazon-qac-train/rule-pools.json missing — run eval/ranking/build-rule-pools.js.' };
