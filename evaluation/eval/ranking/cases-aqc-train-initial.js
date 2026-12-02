// Held-out AmazonQAC train sample, pools of every catalogue term sharing the
// query's first folded character (LIKE 'c%'): a looser filter than the
// ranker's own tolerance, so rule 3's allowance and rule 4 decide inside the
// pool. See build-rule-pools.js and rule-pools.js.

const fs = require('fs');
const path = require('path');
const { loadRulePools } = require('./rule-pools.js');

const file = path.join(__dirname, '..', '..', 'data', 'amazon-qac-train', 'rule-pools.json');

module.exports = fs.existsSync(file)
    ? loadRulePools('aqc_train_initial', file)
    : { group: 'aqc_train_initial', cases: [], note: 'aqc_train_initial: data/amazon-qac-train/rule-pools.json missing — run eval/ranking/build-rule-pools.js.' };
