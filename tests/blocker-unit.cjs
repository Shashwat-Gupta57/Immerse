// Self-check for the site blocker's address handling. Run: node tests/blocker-unit.cjs
const assert = require('node:assert');
const { normalizePattern, ruleRegex, addRule, BLOCKER_DEFAULTS } = require('../site-blocker/blocker/common.js');

const n = normalizePattern;
assert.equal(n('youtube.com'), 'youtube.com');
assert.equal(n('https://www.YouTube.com/'), 'youtube.com');
assert.equal(n('https://www.reddit.com/r/all/?sort=new#top'), 'reddit.com/r/all');
assert.equal(n('m.youtube.com:8080/feed'), 'm.youtube.com/feed');
assert.equal(n('localhost'), 'localhost');
assert.equal(n(''), null);
assert.equal(n('hello'), null);
assert.equal(n('chrome://extensions'), null);

const hits = (pattern, url) => new RegExp(ruleRegex(pattern), 'i').test(url);
assert(hits('youtube.com', 'https://youtube.com/'));
assert(hits('youtube.com', 'https://www.youtube.com/watch?v=abc'));
assert(hits('youtube.com', 'https://m.youtube.com/'));
assert(hits('youtube.com', 'http://YouTube.com:443/x'));
assert(!hits('youtube.com', 'https://notyoutube.com/'));        // different site that ends the same
assert(!hits('youtube.com', 'https://youtube.com.evil.io/'));   // lookalike
assert(!hits('youtube.com', 'https://google.com/?q=youtube.com'));
assert(hits('reddit.com/r/all', 'https://www.reddit.com/r/all'));
assert(hits('reddit.com/r/all', 'https://www.reddit.com/r/all/top?t=day'));
assert(!hits('reddit.com/r/all', 'https://www.reddit.com/r/allergies'));
assert(!hits('reddit.com/r/all', 'https://www.reddit.com/r/news'));

const b = structuredClone(BLOCKER_DEFAULTS);
b.defaults.allowOnce = true;
const r1 = addRule(b, 'https://youtube.com/');
assert.equal(r1.id, 1);
assert.equal(r1.allowOnce, true);
assert.equal(addRule(b, 'www.youtube.com'), r1); // no duplicates
assert.equal(addRule(b, 'not a site'), null);
assert.equal(addRule(b, 'x.com').id, 2);

console.log('blocker-unit: all checks passed');
