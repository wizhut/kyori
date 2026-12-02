#!/usr/bin/env node

// Build the Magellan / DeepMatcher similarity cases from the raw tables under
// data/. One generator, one protocol (EVALUATION.md):
//
//   query    = the side-A name/title
//   pool     = every distinct side-B name/title -- the whole table, as a set of
//              strings (B records with identical names are one candidate)
//   intended = the gold side-B name(s) for that query
//
// One case per distinct query string. An A record with two gold matches, or
// two A records that share a name, is one case whose intended is the list of
// its gold B names: a string method ranks identical queries identically, so
// the only question is where the first gold match lands.
//
// Output: eval/similarity/cases-<suite>.js -- POOL, PAIRS, and harness cases
// that all share the one POOL array reference (the harness prepares a pool
// once per reference). Do not edit those files by hand; run this instead.

const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '..', '..', 'data');
const SUITES = [
    { name: 'fodors', file: 'cases-fodors.js', dir: 'fodors-zagats', a: 'name', b: 'name', matchA: 'fodors_id', matchB: 'zagats_id', quote: '\'' },
    { name: 'abt', file: 'cases-abt.js', dir: 'abt-buy', a: 'name', b: 'name', matchA: 'idAbt', matchB: 'idBuy', quote: '"' },
    { name: 'amazon_google', file: 'cases-amazon-google.js', dir: 'amazon-google', a: 'title', b: 'name', matchA: 'idAmazon', matchB: 'idGoogleBase', quote: '"' },
    { name: 'dblp_acm', file: 'cases-dblp-acm.js', dir: 'dblp-acm', a: 'title', b: 'title', matchA: 'idDBLP', matchB: 'idACM', quote: '"' }
];


/**
 * Minimal CSV reader for the two dialects in data/: RFC-style double quotes
 * (a doubled quote escapes) and the Fodors tables' single quotes (a backslash
 * escapes). Quoted fields may span lines.
 */
function parseCsv(text, quote) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;
    let i = 0;

    while (i < text.length) {
        const ch = text[i];

        if (quoted) {
            if (quote === '"' && ch === '"') {
                if (text[i + 1] === '"') {
                    field += '"';
                    i += 2;
                    continue;
                }

                quoted = false;
                i += 1;
                continue;
            }

            if (quote === '\'' && ch === '\\') {
                field += text[i + 1];
                i += 2;
                continue;
            }

            if (quote === '\'' && ch === '\'') {
                quoted = false;
                i += 1;
                continue;
            }

            field += ch;
            i += 1;
            continue;
        }

        if (ch === quote && field === '') {
            quoted = true;
        } else if (ch === ',') {
            row.push(field);
            field = '';
        } else if (ch === '\n') {
            row.push(field);
            rows.push(row);
            row = [];
            field = '';
        } else if (ch !== '\r') {
            field += ch;
        }

        i += 1;
    }

    if (field !== '' || row.length > 0) {
        row.push(field);
        rows.push(row);
    }

    return rows;
}


/** The DBLP-ACM tables carry Latin-1 bytes; read strictly as UTF-8 and fall back per file. */
function readText(file) {
    const buf = fs.readFileSync(file);

    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(buf);
    } catch (e) {
        return buf.toString('latin1');
    }
}


function readTable(file, quote) {
    const rows = parseCsv(readText(file), quote);
    const header = rows[0];

    return rows.slice(1).filter((r) => r.length > 1).map((r) => {
        const obj = {};

        for (let i = 0; i < header.length; i++) {
            obj[header[i]] = r[i] == null ? '' : r[i];
        }

        return obj;
    });
}


function build(suite) {
    const dir = path.join(DATA, suite.dir);
    const tableA = readTable(path.join(dir, 'tableA.csv'), suite.quote);
    const tableB = readTable(path.join(dir, 'tableB.csv'), suite.quote);
    const matches = readTable(path.join(dir, 'matches.csv'), suite.quote);
    const aById = new Map(tableA.map((r) => [r.id, r[suite.a].trim()]));
    const bById = new Map(tableB.map((r) => [r.id, r[suite.b].trim()]));

    const pool = [];
    const seen = new Set();

    for (const r of tableB) {
        const value = r[suite.b].trim();

        if (value && !seen.has(value)) {
            seen.add(value);
            pool.push(value);
        }
    }

    const order = [];
    const gold = new Map();
    let skipped = 0;

    for (const m of matches) {
        const q = aById.get(m[suite.matchA]);
        const g = bById.get(m[suite.matchB]);

        if (!q || !g) {
            skipped += 1;
            continue;
        }

        if (!gold.has(q)) {
            gold.set(q, []);
            order.push(q);
        }

        if (gold.get(q).indexOf(g) === -1) {
            gold.get(q).push(g);
        }
    }

    const width = String(order.length).length;
    const pairs = order.map((q, i) => ({
        id: `${suite.name}-${String(i + 1).padStart(width, '0')}`,
        query: q,
        intended: gold.get(q).length === 1 ? gold.get(q)[0] : gold.get(q)
    }));
    const multi = pairs.filter((p) => Array.isArray(p.intended)).length;

    const out = [
        `// ${suite.name}: Magellan / DeepMatcher similarity adaptation. Generated by`,
        '// eval/similarity/build-magellan-cases.js from the raw tables under',
        `// data/${suite.dir}/ (see SOURCE.md) -- do not edit by hand, run the generator.`,
        `// query = side-A ${suite.a}; pool = every distinct side-B ${suite.b}; intended = gold side-B ${suite.b}(s).`,
        '',
        `const POOL = ${JSON.stringify(pool, null, 2)};`,
        '',
        `const PAIRS = ${JSON.stringify(pairs, null, 2)};`,
        '',
        'module.exports = PAIRS.map((p) => ({',
        '    id: p.id,',
        `    group: '${suite.name}',`,
        '    query: p.query,',
        '    intended: p.intended,',
        '    candidates: POOL',
        '}));',
        ''
    ].join('\n');

    fs.writeFileSync(path.join(__dirname, suite.file), out);

    console.log(`${suite.name.padEnd(14)} A ${String(tableA.length).padStart(5)}  B ${String(tableB.length).padStart(5)}  matches ${String(matches.length).padStart(5)}  → pool ${String(pool.length).padStart(5)}  cases ${String(pairs.length).padStart(5)}  (${multi} with several gold, ${skipped} skipped)`);
}


for (let i = 0; i < SUITES.length; i++) {
    build(SUITES[i]);
}
