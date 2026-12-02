// Mitra & Craswell–style synthetic prefixes over the AmazonQAC test catalog,
// pools derived by the same filter. See data/synth-qac/SOURCE.md. Not the
// 2006 AOL dump.

const path = require('path');
const { loadPools } = require('./pools.js');

module.exports = loadPools('synth', path.join(__dirname, '..', '..', 'data', 'synth-qac', 'pools.json'));
