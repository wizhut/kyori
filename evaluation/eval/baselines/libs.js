// The typeahead libraries people actually reach for in JavaScript, used as
// shipped: each scores a (query, candidate) pair with its own key, and a
// candidate the library refuses to match is ineligible (sorts last, tied with
// the other refusals). Research-only — not dependencies of @wizhut_tech/kyori.

const Fuse = require('fuse.js');
const fuzzysort = require('fuzzysort');
const { matchSorter, rankings } = require('match-sorter');


/**
 * Fuse.js (Bitap fuzzy match). Score 0 is exact, 1 is worst. `threshold: 1`
 * so the library scores the whole pool instead of filtering it a second time;
 * everything else is the default, including location weighting.
 */
function makeFuseScorer() {
    let pool = null;
    let fuse = null;
    let lastQuery = null;
    let cache = null;

    return {
        name: 'fuse',
        lowerIsBetter: true,
        ineligible: (raw) => raw == null,
        prepare(candidates) {
            if (candidates === pool) {
                return;
            }

            pool = candidates;
            fuse = new Fuse(candidates, { includeScore: true, threshold: 1 });
            lastQuery = null;
        },
        score(query, candidate) {
            if (query !== lastQuery) {
                cache = new Map();

                const hits = fuse.search(query);

                for (let i = 0; i < hits.length; i++) {
                    cache.set(hits[i].item, hits[i].score);
                }

                lastQuery = query;
            }

            return cache.has(candidate) ? cache.get(candidate) : null;
        }
    };
}


/** fuzzysort (subsequence match). Score in 0..1, higher better; null when the query is not a subsequence. */
function makeFuzzysortScorer() {
    return {
        name: 'fuzzysort',
        lowerIsBetter: false,
        ineligible: (raw) => raw == null,
        score(query, candidate) {
            const r = fuzzysort.single(query, candidate);

            return r ? r.score : null;
        }
    };
}


/**
 * match-sorter (tiered ranking: equal > starts-with > word-starts-with >
 * contains > acronym > fuzzy). The tier is the key; ties inside a tier are
 * real. NO_MATCH is ineligible.
 */
function makeMatchSorterScorer() {
    let pool = null;
    let lastQuery = null;
    let cache = null;

    return {
        name: 'match_sorter',
        lowerIsBetter: false,
        ineligible: (raw) => raw == null || raw === rankings.NO_MATCH,
        prepare(candidates) {
            pool = candidates;
            lastQuery = null;
        },
        score(query, candidate) {
            if (query !== lastQuery) {
                cache = new Map();

                matchSorter(pool, query, {
                    threshold: rankings.NO_MATCH,
                    sorter: (items) => {
                        for (let i = 0; i < items.length; i++) {
                            cache.set(items[i].item, items[i].rank);
                        }

                        return items;
                    }
                });

                lastQuery = query;
            }

            return cache.has(candidate) ? cache.get(candidate) : null;
        }
    };
}


module.exports = {
    makeFuseScorer,
    makeFuzzysortScorer,
    makeMatchSorterScorer
};
