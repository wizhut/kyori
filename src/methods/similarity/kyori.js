const { prepare, distancePrepared, similarityPrepared, lengthTieBreak, rankKeyPrepared } = require('./kyori_core.js');
const { rankByKey } = require('../../common/method_api.js');


/**
 * Cognitive / autocomplete cost. Lower is better (0 = best match).
 * rank() orders by this cost, then by length (shorter first); rankKey() is
 * that order as one number.
 */
function fn_distance(terms, text) {
    if (terms === text) {
        return 0;
    }

    return distancePrepared(prepare(terms), prepare(text));
}


/**
 * Word-set Jaccard resemblance after fold, where a word that starts a word of
 * the other side shares the part of it that it covers (0.8.0). Higher is
 * better (1 = identical word sets). Symmetric; measures pairwise similarity,
 * not autocomplete ranking cost.
 */
function fn_similarity(terms, text) {
    return similarityPrepared(prepare(terms), prepare(text));
}


/**
 * The key rank() sorts by, as one number: distance, then length (shorter
 * first). Use it to order candidates yourself with a single score per pair.
 */
function fn_rank_key(terms, text) {
    return rankKeyPrepared(prepare(terms), prepare(text));
}


// The last candidate list `rank()` prepared. Ranking the same array again
// — a catalogue, a pool that did not change — folds each candidate once
// instead of once per query. A caller who mutates that array in place
// must pass a new array so the prepared forms are rebuilt.
let rankedList = null;
let rankedPrepared = null;


function preparedCandidates(candidates) {
    const list = Array.isArray(candidates) ? candidates : [];

    if (list === rankedList && rankedPrepared !== null && rankedPrepared.length === list.length) {
        return rankedPrepared;
    }

    const prepared = new Array(list.length);

    for (let i = 0; i < list.length; i++) {
        prepared[i] = prepare(list[i]);
    }

    rankedList = list;
    rankedPrepared = prepared;

    return prepared;
}


/**
 * Order candidates by distance, then length (shorter first), then the
 * alphabet. The query is folded once per call. Each candidate is folded
 * once per list: ranking the same array again reuses the prepared forms.
 */
function fn_rank(query, candidates) {
    const term = prepare(query);
    const prepared = preparedCandidates(candidates);

    return rankByKey(candidates, (candidate, i) => {
        const text = prepared[i];
        const score = distancePrepared(term, text);

        return { score, key: score + lengthTieBreak(text.text.length) };
    });
}


module.exports = {
    kyori: {
        distance: fn_distance,
        similarity: fn_similarity,
        rank: fn_rank,
        rankKey: fn_rank_key
    }
};
