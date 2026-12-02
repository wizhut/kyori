#!/usr/bin/env node

// Run one or all eval dimensions: similarity | distance | ranking | all

const { spawnSync } = require('child_process');
const path = require('path');

const DIMENSIONS = ['similarity', 'distance', 'ranking'];

function usage() {
    console.error('Usage: node eval/run.js [--dimension similarity|distance|ranking|all] [--group <name>] [--verbose]');
    process.exit(2);
}


function argValue(flag) {
    const i = process.argv.indexOf(flag);

    if (i === -1 || i + 1 >= process.argv.length) {
        return null;
    }

    return process.argv[i + 1];
}


function main() {
    const dim = argValue('--dimension') || 'all';
    const selected = dim === 'all' ? DIMENSIONS : [dim];

    if (selected.some((d) => DIMENSIONS.indexOf(d) === -1)) {
        usage();
    }

    const passthrough = process.argv.slice(2).filter((arg, i, arr) => {
        if (arg === '--dimension') {
            return false;
        }

        if (i > 0 && arr[i - 1] === '--dimension') {
            return false;
        }

        return true;
    });

    let failed = false;

    for (let i = 0; i < selected.length; i++) {
        const name = selected[i];
        const harness = path.join(__dirname, name, 'harness.js');

        console.log(`\n======== ${name} ========`);

        const result = spawnSync(process.execPath, [harness, ...passthrough], {
            stdio: 'inherit',
            cwd: path.join(__dirname, '..')
        });

        if (result.status !== 0) {
            failed = true;
        }
    }

    process.exit(failed ? 1 : 0);
}


main();
