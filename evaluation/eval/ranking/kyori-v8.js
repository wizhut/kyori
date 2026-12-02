// Candidate v8 of Kyori's ranking cost, as a research scorer (2026-10-19);
// its 'missing' variant was released as @wizhut_tech/kyori 0.7.0 on
// 2026-10-21 (versions/v8.md) and the package's rankKey equals this scorer
// on every pair checked. The cost below copies kyori_core.js of 0.6.0 (v7)
// rule for rule and changes rule 4 alone. See versions/v8-experiment.md for
// what was tried, what it did and its confirmation on the test split.
//
// Rules 1–3 are v7's: identical → 0; same words in another order → 1; the
// candidate shares the first character and some prefix of it is within
// ⌊|q|/3⌋ edits of the typed text → that edit count.
//
// v7's rule 4 charges |len(t) − len(q)| plus, per typed token, its position
// offset (a mid-word hit +|token|) or a capped typo cost. On the held-out
// typo group that is the weak rule: where rule 3 does not reach the intended
// — mostly a rephrased search sharing a word with the final — Kyori is at
// 0.039 MRR against char cosine's 0.499 (RESULTS.md, "Ranking where the
// rules decide"). The candidate's rule 4 ranks a candidate by what it shares
// with the typed words instead, never by its length:
//
//   for each typed token w, e(w) = the fewest OSA edits from w to a prefix
//   of any candidate token (0 when w starts a candidate word; at most |w|,
//   the cost of deleting it); the cost sits in a tier above every rule-3
//   result, tier = ⌊|q|/3⌋ + 1, and inside the tier
//
//   'missing'  tier + m · (|q| + 1) + min e(w) over the m unmatched tokens
//              (the number of typed words the candidate lacks, then how far
//              the nearest lacking word is from a word it has)
//   'edits'    tier + Σ e(w)
//              (the edits that would make every typed word start a word of
//              the candidate)
//
// then rank()'s length tie-break, shorter first, as before. A 'v7' mode keeps
// v7's rule 4 so the copy can be checked against the package's rankKey.
//
// The fold is kyori_core.js's over the package's transliterate(), reached
// through the installed package's files as eval/profile-fold.js does; keep
// it in step with the package.

const path = require('path');
const { methods } = require('@wizhut_tech/kyori');

const root = path.dirname(require.resolve('@wizhut_tech/kyori/package.json'));
const { transliterate } = require(path.join(root, 'src', 'common', 'transliterate.js'));

const SEPARATORS = /[\s\-‐-—]+/g;


function fold(value) {
    if (value == null) {
        return '';
    }

    return transliterate(value)
        .toLowerCase()
        .replace(SEPARATORS, ' ')
        .trim();
}


function prepare(value) {
    const text = fold(value);

    return {
        text,
        tokens: text.length === 0 ? [] : text.split(' ')
    };
}


function isWordStart(text, index) {
    return index === 0 || text[index - 1] === ' ';
}


function findToken(text, token) {
    let from = 0;
    let infix = -1;

    while (from + token.length <= text.length) {
        const idx = text.indexOf(token, from);

        if (idx === -1) {
            break;
        }

        if (isWordStart(text, idx)) {
            return { index: idx, prefix: true };
        }

        if (infix === -1) {
            infix = idx;
        }

        from = idx + 1;
    }

    if (infix !== -1) {
        return { index: infix, prefix: false };
    }

    return { index: -1, prefix: false };
}


function typoPenalty(token, textTokens) {
    let best = token.length;

    for (let i = 0; i < textTokens.length; i++) {
        const d = methods.damerau_levensthein.distance(token, textTokens[i]);

        if (d < best) {
            best = d;
        }
    }

    return best;
}


/** Prefix edit distance (OSA), as in kyori_core.js: the fewest edits from typed to any prefix of text, over prefixes of up to |typed| + maxEdits characters. */
function prefixEditDistance(typed, text, maxEdits) {
    const m = typed.length;
    const n = Math.min(text.length, m + maxEdits);

    let prev2 = new Int32Array(n + 1);
    let prev = new Int32Array(n + 1);
    let curr = new Int32Array(n + 1);

    for (let j = 0; j <= n; j++) {
        prev[j] = j;
    }

    for (let i = 1; i <= m; i++) {
        curr[0] = i;

        for (let j = 1; j <= n; j++) {
            const cost = typed[i - 1] === text[j - 1] ? 0 : 1;
            let best = prev[j] + 1;

            if (curr[j - 1] + 1 < best) {
                best = curr[j - 1] + 1;
            }

            if (prev[j - 1] + cost < best) {
                best = prev[j - 1] + cost;
            }

            if (i > 1 && j > 1 &&
                typed[i - 1] === text[j - 2] &&
                typed[i - 2] === text[j - 1] &&
                prev2[j - 2] + 1 < best) {
                best = prev2[j - 2] + 1;
            }

            curr[j] = best;
        }

        const spare = prev2;

        prev2 = prev;
        prev = curr;
        curr = spare;
    }

    let min = prev[0];

    for (let j = 1; j <= n; j++) {
        if (prev[j] < min) {
            min = prev[j];
        }
    }

    return min;
}


function sameKeywordBag(a, b) {
    if (a.length !== b.length) {
        return false;
    }

    const counts = {};

    for (let i = 0; i < a.length; i++) {
        counts[a[i]] = (counts[a[i]] || 0) + 1;
    }

    for (let i = 0; i < b.length; i++) {
        const key = b[i];

        if (!counts[key]) {
            return false;
        }

        counts[key] -= 1;
    }

    return true;
}


/** v7's rule 4, verbatim. */
function rule4v7(term, text) {
    const trTerm = term.text;
    const trText = text.text;
    const termTokens = term.tokens;
    const textTokens = text.tokens;
    let score = Math.abs(trText.length - trTerm.length);

    for (let i = 0; i < termTokens.length; i++) {
        const token = termTokens[i];
        const found = findToken(trText, token);

        if (found.index === -1) {
            score += typoPenalty(token, textTokens);
            continue;
        }

        const termIndex = trTerm.indexOf(token);

        score += Math.abs(found.index - termIndex);

        if (!found.prefix) {
            score += token.length;
        }
    }

    return score;
}


/** The fewest edits from a typed token to a prefix of any candidate token: 0 when it starts a candidate word, at most its own length. */
function tokenEdits(token, textTokens) {
    let best = token.length;

    for (let i = 0; i < textTokens.length && best > 0; i++) {
        const d = prefixEditDistance(token, textTokens[i], best);

        if (d < best) {
            best = d;
        }
    }

    return best;
}


/** Candidate rule 4, 'missing': the typed words the candidate lacks, then the nearest lacking word's edits. */
function rule4missing(term, text, tier) {
    const termTokens = term.tokens;
    const textTokens = text.tokens;
    const step = term.text.length + 1;
    let missing = 0;
    let nearest = 0;

    for (let i = 0; i < termTokens.length; i++) {
        const e = tokenEdits(termTokens[i], textTokens);

        if (e > 0) {
            if (missing === 0 || e < nearest) {
                nearest = e;
            }

            missing += 1;
        }
    }

    return tier + missing * step + nearest;
}


/** Candidate rule 4, 'edits': the edits that would make every typed word start a word of the candidate. */
function rule4edits(term, text, tier) {
    const termTokens = term.tokens;
    const textTokens = text.tokens;
    let edits = 0;

    for (let i = 0; i < termTokens.length; i++) {
        edits += tokenEdits(termTokens[i], textTokens);
    }

    return tier + edits;
}


const RULE4 = {
    v7: (term, text) => rule4v7(term, text),
    missing: (term, text, maxEdits) => rule4missing(term, text, maxEdits + 1),
    edits: (term, text, maxEdits) => rule4edits(term, text, maxEdits + 1)
};


function distancePrepared(term, text, rule4) {
    const trTerm = term.text;
    const trText = text.text;

    if (trTerm === trText) {
        return 0;
    }

    const termTokens = term.tokens;
    const textTokens = text.tokens;

    if (termTokens.length > 0 && sameKeywordBag(termTokens, textTokens)) {
        return 1;
    }

    const maxEdits = Math.floor(trTerm.length / 3);

    if (trTerm.length > 0 && trTerm[0] === trText[0]) {
        const prefixDist = prefixEditDistance(trTerm, trText, maxEdits);

        if (prefixDist <= maxEdits) {
            return prefixDist;
        }
    }

    return rule4(term, text, maxEdits);
}


function lengthTieBreak(foldedLength) {
    return foldedLength / (foldedLength + 1);
}


function rankKeyPrepared(term, text, rule4) {
    return distancePrepared(term, text, rule4) + lengthTieBreak(text.text.length);
}


/**
 * A ranking-harness scorer for one rule-4 variant. Candidates are prepared
 * once per pool (the whole-catalogue groups share one array) and the query
 * once per query, as KyoriIndex does; the cost itself is the function above.
 */
function makeKyoriV8Scorer(variant, name) {
    const rule4 = RULE4[variant];

    if (!rule4) {
        throw new Error(`unknown rule 4 variant ${variant}; one of ${Object.keys(RULE4).join(', ')}`);
    }

    let pool = null;
    let prepared = null;
    let lastQuery = null;
    let term = null;

    return {
        name: name || `kyori_v8_${variant}`,
        lowerIsBetter: true,
        variant,
        prepare(candidates) {
            if (candidates === pool) {
                return;
            }

            pool = candidates;
            prepared = new Map();

            for (let i = 0; i < candidates.length; i++) {
                if (!prepared.has(candidates[i])) {
                    prepared.set(candidates[i], prepare(candidates[i]));
                }
            }
        },
        score(query, candidate) {
            if (query !== lastQuery) {
                term = prepare(query);
                lastQuery = query;
            }

            const text = prepared && prepared.has(candidate) ? prepared.get(candidate) : prepare(candidate);

            return rankKeyPrepared(term, text, rule4);
        }
    };
}


/** The pair cost of a variant on raw strings, for checks and worked examples. */
function distance(variant, query, candidate) {
    return distancePrepared(prepare(query), prepare(candidate), RULE4[variant]);
}


module.exports = {
    VARIANTS: Object.keys(RULE4),
    fold,
    prepare,
    distance,
    makeKyoriV8Scorer
};
