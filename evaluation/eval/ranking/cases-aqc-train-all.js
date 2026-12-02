// Held-out AmazonQAC train sample, every query ranked over the whole
// catalogue of 18 846 terms — the job KyoriIndex.search does, with no filter
// in front of the ranker. See build-rule-pools.js and rule-pools.js.

const fs = require('fs');
const path = require('path');
const { loadRulePools } = require('./rule-pools.js');

const file = path.join(__dirname, '..', '..', 'data', 'amazon-qac-train', 'rule-pools.json');

module.exports = fs.existsSync(file)
    ? loadRulePools('aqc_train_all', file)
    : { group: 'aqc_train_all', cases: [], note: 'aqc_train_all: data/amazon-qac-train/rule-pools.json missing — run eval/ranking/build-rule-pools.js.' };
