// Load a filter-derived pool file (see build-pools.js) as harness cases.
// Each case carries the catalog as `corpus` so corpus-level scorers build
// their statistics once, a pool-size bucket so results can be read by how
// much there was to order, and -- when the extraction supplied one -- the
// popularity map that the most-popular-completion baseline needs.

const fs = require('fs');

const BUCKETS = [
    [2, 9, '2–9'],
    [10, 49, '10–49'],
    [50, 199, '50–199'],
    [200, 999, '200–999'],
    [1000, Infinity, '1000+']
];


function bucketOf(size) {
    for (let i = 0; i < BUCKETS.length; i++) {
        if (size >= BUCKETS[i][0] && size <= BUCKETS[i][1]) {
            return BUCKETS[i][2];
        }
    }

    return String(size);
}


function loadPools(group, file) {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const cases = data.cases.map((c) => ({
        id: c.id,
        group,
        bucket: bucketOf(c.indices.length),
        query: c.query,
        intended: c.intended,
        candidates: c.indices.map((i) => data.catalog[i]),
        corpus: data.catalog,
        popularity: data.popularity || null
    }));
    const { filterMiss, singleCandidate } = data.dropped;
    const recall = (100 * (data.total - filterMiss) / data.total).toFixed(1);

    return {
        group,
        cases,
        note: `${group}: ${data.total} prefixes → ${cases.length} evaluated. ${filterMiss} dropped because the filter did not return the intended (filter recall ${recall}%), ${singleCandidate} because the intended was the only match.`
    };
}


module.exports = { loadPools, bucketOf };
