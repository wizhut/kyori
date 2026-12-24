const { AbstractIndex } = require('./abstract_index.js');
const { prepare, distancePrepared, lengthTieBreak } = require('../methods/similarity/kyori_core.js');
const { rankByKey } = require('../common/method_api.js');


function pushIndex(map, key, index) {
    const list = map.get(key);

    if (list === undefined) {
        map.set(key, [index]);
    } else {
        list.push(index);
    }
}


/**
 * A list of terms ordered by Kyori's cost. Each term is folded and tokenised
 * when it is added, so search() folds only the query. Lookup lists by first
 * folded character and by the first character of each token are kept for a
 * later skip; search() still scores every stored term, so a later-word hit
 * and a first-letter typo stay in the result, in the same order as rank().
 */
class KyoriIndex extends AbstractIndex {
    constructor() {
        super();
        this.prepared = [];
        this.byFirstChar = new Map();
        this.byTokenChar = new Map();
    }

    addOne(term) {
        super.addOne(term);

        const prepared = prepare(term);
        const index = this.prepared.length;

        this.prepared.push(prepared);

        if (prepared.text.length > 0) {
            pushIndex(this.byFirstChar, prepared.text[0], index);
        }

        const seen = new Set();

        for (let i = 0; i < prepared.tokens.length; i++) {
            const token = prepared.tokens[i];

            if (!seen.has(token[0])) {
                seen.add(token[0]);
                pushIndex(this.byTokenChar, token[0], index);
            }
        }
    }

    search(term) {
        const query = prepare(term);
        const prepared = this.prepared;

        return rankByKey(this.terms, (candidate, i) => {
            const text = prepared[i];
            const score = distancePrepared(query, text);

            return { score, key: score + lengthTieBreak(text.text.length) };
        });
    }
}


module.exports = {
    KyoriIndex
};
