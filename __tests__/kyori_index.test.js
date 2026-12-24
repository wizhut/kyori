const t = require('tap');

const { AbstractIndex } = require('../src/indices/abstract_index.js');
const { KyoriIndex } = require('../src/indices/kyori.js');


t.test('indices/AbstractIndex search is a stub', (t) => {
    const index = new AbstractIndex();

    t.has(index.search('foo'), []);
    t.end();
});


t.test('indices/KyoriIndex add and count', (t) => {
    const index = new KyoriIndex();

    t.equal(index.count(), 0);

    index.addOne('foo');
    t.equal(index.count(), 1);

    index.addMany(['food', 'ofoo']);
    t.equal(index.count(), 3);

    index.addMany('solo');
    t.equal(index.count(), 4);

    t.end();
});


t.test('indices/KyoriIndex search ranks by kyori score', (t) => {
    const index = new KyoriIndex();

    t.has(index.search('foo'), []);

    index.addMany(['ofoo', 'food', 'foo', 'bar', 'afoo']);

    const ranked = index.search('foo');

    t.equal(ranked.length, 5);
    t.equal(ranked[0].term, 'foo');
    t.equal(ranked[0].score, 0);
    t.equal(ranked[1].term, 'food');
    t.equal(ranked[1].score, 0);
    // the typed word inside a candidate word costs one edit; an unrelated
    // word its whole length
    t.equal(ranked[2].term, 'afoo');
    t.equal(ranked[2].score, 7);
    t.equal(ranked[3].term, 'ofoo');
    t.equal(ranked[3].score, 7);
    t.equal(ranked[4].term, 'bar');
    t.equal(ranked[4].score, 9);
    t.end();
});


t.test('indices/KyoriIndex search prefix before infix', (t) => {
    const index = new KyoriIndex();

    index.addMany(['cart', 'artist', 'art']);

    const ranked = index.search('art');

    t.equal(ranked[0].term, 'art');
    t.equal(ranked[1].term, 'artist');
    t.equal(ranked[2].term, 'cart');
    t.end();
});


t.test('indices/KyoriIndex lookup lists keep later-word and empty terms', (t) => {
    const index = new KyoriIndex();

    index.addMany(['margherita pizza', 'pizza pie', 'pizza', '', 'cart']);

    t.equal(index.byFirstChar.get('m')[0], 0);
    t.equal(index.byTokenChar.get('p').includes(0), true);
    t.equal(index.byTokenChar.get('p').includes(1), true);
    t.equal(index.search('pizza')[0].term, 'pizza');
    t.equal(index.search('pizza').some((row) => row.term === 'margherita pizza'), true);
    t.end();
});
