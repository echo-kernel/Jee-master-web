const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');

function extract(source, pattern, label) {
  const match = source.match(pattern);
  assert.ok(match, label + ' must exist in the application source');
  return match[0];
}

const answerHasValue = extract(html, /function answerHasValue\(a\)\{[^\n]*\}/, 'answerHasValue');
const answerIsCorrect = extract(html, /function answerIsCorrect\(q,a\)\{[^\n]*\}/, 'answerIsCorrect');
const score = vm.runInNewContext(answerHasValue + '\n' + answerIsCorrect + '\nanswerIsCorrect');
const cachePolicy = extract(sw, /function shouldCacheRequest\(request\)\{[^\n]*\}/, 'shouldCacheRequest');
const shouldCacheRequest = vm.runInNewContext(
  cachePolicy + '\nshouldCacheRequest',
  { URL, self: { location: { origin: 'https://echo-kernel.github.io' } } }
);

test('numerical answers accept equivalent decimal representations', () => {
  const q = { question_type: 'numerical', answer: '25' };
  for (const answer of ['25', '25.0', '025', '+25', '2.5e1']) assert.equal(score(q, answer), true, answer);
});

test('numerical answers use a tight floating-point tolerance', () => {
  const q = { question_type: 'integer', answer: '0.3' };
  assert.equal(score(q, '0.30000000000000004'), true);
  assert.equal(score(q, '0.31'), false);
});

test('invalid and empty numerical answers are rejected', () => {
  const q = { question_type: 'numerical', answer: '25' };
  for (const answer of ['', ' ', '25abc', 'NaN', 'Infinity', null]) assert.equal(score(q, answer), false);
});

test('single- and multiple-correct answers retain exact matching', () => {
  assert.equal(score({ question_type: 'single_correct', answer: 'B' }, 'B'), true);
  assert.equal(score({ question_type: 'single_correct', answer: 'B' }, 'b'), false);
  assert.equal(score({ question_type: 'multiple_correct', answer: ['A', 'C'] }, ['C', 'A']), true);
  assert.equal(score({ question_type: 'multiple_correct', answer: ['A', 'C'] }, ['A']), false);
});

test('service worker caches same-origin GET assets', () => {
  assert.equal(shouldCacheRequest(new Request('https://echo-kernel.github.io/index.html')), true);
});

test('service worker never caches cross-origin API requests', () => {
  assert.equal(shouldCacheRequest(new Request('https://api.example.test/api/questions', { headers: { 'X-App-Password': 'secret' } })), false);
});

test('service worker does not cache non-GET requests', () => {
  assert.equal(shouldCacheRequest(new Request('https://echo-kernel.github.io/api/questions', { method: 'POST' })), false);
});
