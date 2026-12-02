// Research baselines per dimension. Everything here is distinct from
// everything else in its table: one edit-distance row lives in lib.js, the
// prefix/popularity trio is gone (it was one ranker, and its popularity came
// from the test labels), and the redundant token-overlap rows collapsed into
// the library's own similarity surface.

const {
    startswithScore,
    makeMpcScorer,
    makeTfidfCosineScorer,
    makeCharCosineScorer,
    makeMongeElkanScorer,
    makeSoftTfidfScorer
} = require('./ir.js');
const { makeFuseScorer, makeFuzzysortScorer, makeMatchSorterScorer } = require('./libs.js');


/** Name-matching baselines from the entity-matching literature. */
function similarityBaselines() {
    return [
        makeTfidfCosineScorer(),
        makeSoftTfidfScorer(),
        makeMongeElkanScorer(),
        makeCharCosineScorer()
    ];
}


/** Only the soft-match row earned a place against edit costs. */
function distanceBaselines() {
    return [
        makeCharCosineScorer()
    ];
}


/** What an application would use instead of Kyori to order a filtered list. */
function rankingBaselines() {
    return [
        {
            name: 'startswith',
            lowerIsBetter: false,
            score: startswithScore
        },
        makeCharCosineScorer(),
        makeFuseScorer(),
        makeFuzzysortScorer(),
        makeMatchSorterScorer(),
        makeMpcScorer()
    ];
}


module.exports = {
    similarityBaselines,
    distanceBaselines,
    rankingBaselines
};
