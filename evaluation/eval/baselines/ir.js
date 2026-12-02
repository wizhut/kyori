// Research-only IR baselines (not shipped in @wizhut_tech/kyori).
// Higher score is better. Every baseline folds text the way Kyori does, so
// contestants differ in how they score, not in how they normalise.

const { methods } = require('@wizhut_tech/kyori');

const SOFT_TFIDF_THETA = 0.9;


/** Kyori's fold without importing it: strip diacritics, lowercase, dashes to spaces. */
function fold(s) {
    return String(s == null ? '' : s)
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/\p{Pd}/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}


function tokens(s) {
    return fold(s).split(/[^a-z0-9]+/).filter(Boolean);
}


/** The zero-library baseline: LIKE 'q%' ORDER BY length. Non-prefix candidates tie at 0. */
function startswithScore(query, candidate) {
    const q = fold(query);
    const c = fold(candidate);

    if (!q || !c.startsWith(q)) {
        return 0;
    }

    return 1_000_000 - c.length;
}


function vectorFromTf(tf, idf) {
    const keys = Object.keys(tf);
    const vec = {};
    let norm = 0;

    for (let i = 0; i < keys.length; i++) {
        const t = keys[i];
        const w = (tf[t] || 0) * (idf[t] != null ? idf[t] : 1);

        if (w === 0) {
            continue;
        }

        vec[t] = w;
        norm += w * w;
    }

    return { vec, norm: Math.sqrt(norm) };
}


function cosine(a, b) {
    if (!a.norm || !b.norm) {
        return 0;
    }

    let dot = 0;
    const keys = Object.keys(a.vec);

    for (let i = 0; i < keys.length; i++) {
        const t = keys[i];

        if (b.vec[t]) {
            dot += a.vec[t] * b.vec[t];
        }
    }

    return dot / (a.norm * b.norm);
}


function countTf(list) {
    const tf = {};

    for (let i = 0; i < list.length; i++) {
        tf[list[i]] = (tf[list[i]] || 0) + 1;
    }

    return tf;
}


/** IDF over a document list: log((N+1)/(df+1)) + 1, so unseen terms still count. */
function buildIdf(docTfs) {
    const N = docTfs.length;
    const df = {};

    for (let i = 0; i < docTfs.length; i++) {
        const uniq = Object.keys(docTfs[i]);

        for (let j = 0; j < uniq.length; j++) {
            df[uniq[j]] = (df[uniq[j]] || 0) + 1;
        }
    }

    const idf = {};
    const terms = Object.keys(df);

    for (let i = 0; i < terms.length; i++) {
        idf[terms[i]] = Math.log((N + 1) / (df[terms[i]] + 1)) + 1;
    }

    idf.__unseen = Math.log(N + 1) + 1;

    return idf;
}


function idfOf(idf, term) {
    return idf[term] != null ? idf[term] : idf.__unseen;
}


function charNgrams(s, n = 3) {
    const t = ` ${fold(s)} `;
    const grams = {};

    if (t.length <= n) {
        grams[t] = 1;
        return grams;
    }

    for (let i = 0; i + n <= t.length; i++) {
        const g = t.slice(i, i + n);

        grams[g] = (grams[g] || 0) + 1;
    }

    return grams;
}


/**
 * Vector-space scorer over a document set. `featurize` maps a string to a
 * term-frequency object. Stats are built once per document list — the case
 * pool, or the shared `corpus` when a dimension supplies one (ranking pools
 * are filter slices of one catalog, and the IDF belongs to the catalog).
 */
function makeVectorScorer(name, featurize) {
    let prepared = null;
    let stats = null;
    let lastQuery = null;
    let queryVec = null;

    return {
        name,
        lowerIsBetter: false,
        prepare(candidates, corpus) {
            const source = corpus || candidates;

            if (source === prepared) {
                return;
            }

            const docTfs = source.map(featurize);
            const idf = buildIdf(docTfs);
            const vectors = new Map();

            for (let i = 0; i < source.length; i++) {
                vectors.set(source[i], vectorFromTf(docTfs[i], idf));
            }

            prepared = source;
            stats = { idf, vectors };
            lastQuery = null;
        },
        score(query, candidate) {
            if (!stats) {
                return 0;
            }

            const v = stats.vectors.get(candidate);

            if (!v) {
                return 0;
            }

            if (query !== lastQuery) {
                queryVec = vectorFromTf(featurize(query), stats.idf);
                lastQuery = query;
            }

            return cosine(queryVec, v);
        }
    };
}


/** Classic TF–IDF cosine over word tokens (Cohen, Ravikumar & Fienberg 2003). */
function makeTfidfCosineScorer() {
    return makeVectorScorer('tfidf_cosine', (s) => countTf(tokens(s)));
}


/** Character 3-gram TF–IDF cosine: the pg_trgm / soft-match role, no model. */
function makeCharCosineScorer() {
    return makeVectorScorer('char_cosine', (s) => charNgrams(s, 3));
}


/** Jaro–Winkler between tokens, cached for the current query only. */
function makeTokenSim() {
    let lastQuery = null;
    let cache = null;

    return function tokenSim(query, w, v) {
        if (query !== lastQuery) {
            cache = new Map();
            lastQuery = query;
        }

        if (w === v) {
            return 1;
        }

        const key = w + '|' + v;
        let s = cache.get(key);

        if (s === undefined) {
            s = methods.jaro_winkler.similarity(w, v);
            cache.set(key, s);
        }

        return s;
    };
}


/**
 * Token-level scorers that need each document's token list, and IDF for
 * Soft-TFIDF. Same corpus/pool preparation rule as the vector scorers.
 */
function makeTokenScorer(name, scoreTokens) {
    let prepared = null;
    let stats = null;
    let lastQuery = null;
    let queryTokens = null;
    const tokenSim = makeTokenSim();

    return {
        name,
        lowerIsBetter: false,
        prepare(candidates, corpus) {
            const source = corpus || candidates;

            if (source === prepared) {
                return;
            }

            const docTokens = new Map();
            const docTfs = [];

            for (let i = 0; i < source.length; i++) {
                const t = tokens(source[i]);

                docTokens.set(source[i], t);
                docTfs.push(countTf(t));
            }

            prepared = source;
            stats = { docTokens, idf: buildIdf(docTfs) };
            lastQuery = null;
        },
        score(query, candidate) {
            if (!stats) {
                return 0;
            }

            if (query !== lastQuery) {
                queryTokens = tokens(query);
                lastQuery = query;
            }

            const ct = stats.docTokens.get(candidate) || tokens(candidate);

            if (queryTokens.length === 0 || ct.length === 0) {
                return 0;
            }

            return scoreTokens(query, queryTokens, ct, stats.idf, tokenSim);
        }
    };
}


/** Monge–Elkan: mean over query tokens of the best Jaro–Winkler match in the candidate. */
function makeMongeElkanScorer() {
    return makeTokenScorer('monge_elkan', (query, qt, ct, idf, tokenSim) => {
        let sum = 0;

        for (let i = 0; i < qt.length; i++) {
            let best = 0;

            for (let j = 0; j < ct.length && best < 1; j++) {
                const s = tokenSim(query, qt[i], ct[j]);

                if (s > best) {
                    best = s;
                }
            }

            sum += best;
        }

        return sum / qt.length;
    });
}


/**
 * Soft TF–IDF (Cohen, Ravikumar & Fienberg 2003): TF–IDF cosine where a query
 * token may match its closest candidate token when Jaro–Winkler exceeds θ.
 */
function makeSoftTfidfScorer() {
    return makeTokenScorer('soft_tfidf', (query, qt, ct, idf, tokenSim) => {
        const qWeights = unitWeights(qt, idf);
        const cWeights = unitWeights(ct, idf);
        const cTerms = Object.keys(cWeights);
        let score = 0;

        for (const w in qWeights) {
            let best = 0;
            let bestTerm = null;

            for (let j = 0; j < cTerms.length; j++) {
                const s = tokenSim(query, w, cTerms[j]);

                if (s > best) {
                    best = s;
                    bestTerm = cTerms[j];
                }

                if (best === 1) {
                    break;
                }
            }

            if (best > SOFT_TFIDF_THETA) {
                score += qWeights[w] * cWeights[bestTerm] * best;
            }
        }

        return score;
    });
}


function unitWeights(list, idf) {
    const tf = countTf(list);
    const weights = {};
    let norm = 0;

    for (const t in tf) {
        const w = Math.log(tf[t] + 1) * idfOf(idf, t);

        weights[t] = w;
        norm += w * w;
    }

    norm = Math.sqrt(norm) || 1;

    for (const t in weights) {
        weights[t] /= norm;
    }

    return weights;
}


/**
 * Most popular completion (Bar-Yossef & Kraus 2011): among candidates that
 * start with the typed prefix, the most popular first. Popularity must come
 * from outside the evaluated rows -- here Amazon's own train-split metadata,
 * attached to the case as `popularity` -- so the scorer applies only to
 * cases that carry it. Non-prefix candidates are ineligible.
 */
function makeMpcScorer() {
    let popularity = null;

    return {
        name: 'mpc',
        lowerIsBetter: false,
        ineligible: (raw) => raw == null,
        applies: (kase) => Boolean(kase && kase.popularity),
        prepare(candidates, corpus, kase) {
            popularity = kase && kase.popularity ? kase.popularity : null;
        },
        score(query, candidate) {
            const q = fold(query);

            if (!popularity || !q || !fold(candidate).startsWith(q)) {
                return null;
            }

            const pop = popularity[candidate];

            return pop == null ? 0 : pop;
        }
    };
}


module.exports = {
    fold,
    tokens,
    startswithScore,
    makeMpcScorer,
    makeTfidfCosineScorer,
    makeCharCosineScorer,
    makeMongeElkanScorer,
    makeSoftTfidfScorer
};
