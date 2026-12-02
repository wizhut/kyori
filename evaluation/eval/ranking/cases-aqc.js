// AmazonQAC official test split (Everaert et al., EMNLP 2024 Industry):
// natural typed prefixes, pools derived from the catalog by the prefix filter.
// See data/amazon-qac/SOURCE.md and build-pools.js.

const path = require('path');
const { loadPools } = require('./pools.js');

module.exports = loadPools('aqc', path.join(__dirname, '..', '..', 'data', 'amazon-qac', 'pools.json'));
