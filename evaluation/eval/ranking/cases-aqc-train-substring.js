// Held-out AmazonQAC train sample, pools from a substring filter
// (LIKE '%q%'): the filter EVALUATION.md keeps out of the prefix pools
// because it rescues few intendeds and multiplies short-prefix pools. Inside
// such a pool a prefix match (rule 3) competes with later-word and mid-word
// matches (rule 4). See build-rule-pools.js and rule-pools.js.

const fs = require('fs');
const path = require('path');
const { loadRulePools } = require('./rule-pools.js');

const file = path.join(__dirname, '..', '..', 'data', 'amazon-qac-train', 'rule-pools.json');

module.exports = fs.existsSync(file)
    ? loadRulePools('aqc_train_substring', file)
    : { group: 'aqc_train_substring', cases: [], note: 'aqc_train_substring: data/amazon-qac-train/rule-pools.json missing — run eval/ranking/build-rule-pools.js.' };
