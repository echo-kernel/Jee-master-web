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


const { auditQuestionBank } = require('../bank-audit.js');

test('bank audit detects duplicate question text without changing source rows', () => {
  const rows = [
    { id: 'q1', subject: 'Physics', question_text: 'Find   the velocity?', answer: 'A', question_type: 'single_correct', chapter: 'Kinematics', exam: 'JEE_MAIN' },
    { id: 'q2', subject: 'Physics', question_text: '<p>Find the velocity?</p>', answer: 'A', question_type: 'single_correct', chapter: 'Kinematics', exam: 'JEE_MAIN' }
  ];
  const before = JSON.stringify(rows);
  const report = auditQuestionBank(rows);
  assert.equal(report.totalQuestions, 2);
  assert.equal(report.issueCounts.duplicateQuestions, 2);
  assert.equal(JSON.stringify(rows), before);
});

test('bank audit identifies missing answer and empty question text', () => {
  const report = auditQuestionBank([
    { id: 'q1', question_text: '', answer: null },
    { id: 'q2', question_text: 'A question', answer: '' }
  ]);
  assert.equal(report.issueCounts.missingQuestionText, 1);
  assert.equal(report.issueCounts.missingAnswers, 2);
});

test('bank audit flags choice answers that reference absent option IDs', () => {
  const report = auditQuestionBank([{
    id: 'q1', question_text: 'Choose one', subject: 'Chemistry', chapter: 'Bonding',
    exam: 'JEE_MAIN', question_type: 'single_correct', answer: 'D',
    options: [{ id: 'A' }, { id: 'B' }, { id: 'C' }]
  }]);
  assert.equal(report.issueCounts.invalidAnswerReferences, 1);
  assert.deepEqual(report.findings.invalidAnswerReferences[0].unknownOptions, ['D']);
});

test('bank audit reports missing metadata and accepts valid option references', () => {
  const report = auditQuestionBank([{
    id: 'q1', question_text: 'Choose one', subject: 'Physics', chapter: 'Optics',
    exam: 'JEE_MAIN', question_type: 'single_correct', answer: 'B',
    options: [{ id: 'A' }, { id: 'B' }]
  }]);
  assert.equal(report.issueCounts.invalidAnswerReferences, 0);
  assert.equal(report.issueCounts.incompleteMetadata, 0);
});

test('bank audit handles empty and non-array input', () => {
  assert.equal(auditQuestionBank([]).totalQuestions, 0);
  assert.equal(auditQuestionBank(null).totalQuestions, 0);
});
