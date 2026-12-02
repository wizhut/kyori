// Similarity dimension — pairwise resemblance (higher better).
// Hand-built pools: intended should be the most similar string in the set.

module.exports = [
    {
        id: 'same-keywords-order',
        group: 'resemblance',
        query: 'hotel bel-air',
        intended: 'bel-air hotel',
        candidates: ['bel-air hotel', 'hotel belvedere', 'air hotel', 'hotel bel']
    },
    {
        id: 'token-overlap-partial',
        group: 'resemblance',
        query: 'foo bar',
        intended: 'foo bar baz',
        candidates: ['foo bar baz', 'bar only', 'food barn', 'zzz']
    },
    {
        id: 'fold-cafe',
        group: 'resemblance',
        query: 'cafe',
        intended: 'café',
        candidates: ['café', 'cave', 'safe', 'caffeine']
    },
    {
        id: 'hyphen-space',
        group: 'resemblance',
        query: 'foo-bar',
        intended: 'foo bar',
        candidates: ['foo bar', 'foobar', 'food bar', 'foo', 'bar']
    },
    {
        id: 'case-fold',
        group: 'resemblance',
        query: 'New York',
        intended: 'new york',
        candidates: ['new york', 'newark', 'york new', 'newton']
    },
    {
        id: 'near-duplicate-name',
        group: 'resemblance',
        query: 'apple pan the',
        intended: 'apple pan  the',
        candidates: ['apple pan  the', 'apple farm', 'pan asian', 'the pantry']
    }
];
