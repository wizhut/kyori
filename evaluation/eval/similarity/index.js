const hand = require('./cases.js');
const fodors = require('./cases-fodors.js');
const abt = require('./cases-abt.js');
const amazonGoogle = require('./cases-amazon-google.js');
const dblpAcm = require('./cases-dblp-acm.js');

module.exports = hand.concat(fodors, abt, amazonGoogle, dblpAcm);
