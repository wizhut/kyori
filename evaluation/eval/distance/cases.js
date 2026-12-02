// Distance dimension — edit + cognitive cost (lower better).
// Intended should be the cheapest candidate in the pool.

module.exports = [
    {
        id: 'typo-substitution',
        group: 'typo',
        query: 'fod',
        intended: 'food',
        candidates: ['food', 'bar', 'fold', 'ofo']
    },
    {
        id: 'typo-transposition',
        group: 'typo',
        query: 'ofo',
        intended: 'foo',
        candidates: ['foo', 'of', 'bar', 'food']
    },
    {
        id: 'typo-saturday',
        group: 'typo',
        query: 'satudray',
        intended: 'saturday',
        candidates: ['saturday', 'sunday', 'sated', 'sad']
    },
    {
        id: 'equal-length-typo',
        group: 'typo',
        query: 'sittng',
        intended: 'sitting',
        candidates: ['sitting', 'kitten', 'mitten', 'kitchen']
    },
    {
        id: 'case-fold',
        group: 'fold',
        query: 'Foo',
        intended: 'foo',
        candidates: ['foo', 'food', 'ofoo', 'bar']
    },
    {
        id: 'diacritics',
        group: 'fold',
        query: 'cafe',
        intended: 'café',
        candidates: ['café', 'cave', 'safe', 'caffeine']
    },
    {
        id: 'hyphen-vs-space',
        group: 'fold',
        query: 'foo-bar',
        intended: 'foo bar',
        candidates: ['foo bar', 'foobar', 'bar-foo', 'foo', 'bar']
    },
    {
        id: 'exact-in-pool',
        group: 'fold',
        query: 'paris',
        intended: 'paris',
        candidates: ['paris', 'pairs', 'parks', 'prague']
    },
    {
        id: 'keyword-order',
        group: 'cognitive',
        query: 'hotel bel-air',
        intended: 'bel-air hotel',
        candidates: ['bel-air hotel', 'hotel belvedere', 'air hotel', 'the hotel']
    },
    {
        id: 'typed-prefix-window',
        group: 'cognitive',
        query: 'chore lo',
        intended: 'chore list for wall',
        candidates: ['chore list for wall', 'choreography', 'chrome logo', 'wall list']
    }
];
