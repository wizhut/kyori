// Held-out sample of the AmazonQAC *train* split: 20 000 rows from three row
// groups of one shard, one typed prefix per row as in the test split, pools
// derived by the same filter. Kyori v2–v5 were designed from test-split
// cases and results; these rows were never looked at. Carries Amazon's
// per-term train popularity for the mpc baseline.
// See data/amazon-qac-train/SOURCE.md and build_train_sample.py.

const fs = require('fs');
const path = require('path');
const { loadPools } = require('./pools.js');

const file = path.join(__dirname, '..', '..', 'data', 'amazon-qac-train', 'pools.json');

module.exports = fs.existsSync(file)
    ? loadPools('aqc_train', file)
    : { group: 'aqc_train', cases: [], note: 'aqc_train: data/amazon-qac-train/pools.json missing — run build_train_sample.py, then eval/ranking/build-pools.js.' };
