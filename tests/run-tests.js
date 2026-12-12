'use strict';
const assert = require('node:assert');
const E = require('../src/engine');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log(`PASS ${name}`); }
  catch (e) { fail++; console.log(`FAIL ${name}: ${e.message}`); }
}

t('parse + format fractions', () => {
  assert.strictEqual(E.fmt(E.parseFrac('6/8')), '3/4');
  assert.strictEqual(E.fmt(E.parseFrac('5')), '5');
  assert.strictEqual(E.parseFrac('abc'), null);
});
t('sound addition is sound', () => {
  const d = E.diagnoseStep('1/2', '+', '1/3', '5/6');
  assert.strictEqual(d.verdict, 'sound');
});
t('adding across is caught', () => {
  const d = E.diagnoseStep('1/2', '+', '1/3', '2/5');
  assert.strictEqual(d.verdict, 'flawed-rule');
  assert.strictEqual(d.misconception, 'add-across');
  assert.strictEqual(d.correct, '5/6');
});
t('flipping wrong fraction is caught', () => {
  const d = E.diagnoseStep('3/4', '/', '1/2', '2/3');
  assert.strictEqual(d.misconception, 'flip-wrong');
  assert.strictEqual(d.correct, '3/2');
});
t('denominator bug in multiplication is caught', () => {
  const d = E.diagnoseStep('1/2', '*', '1/3', '1/5');
  assert.strictEqual(d.misconception, 'multiply-denominators-only');
  assert.strictEqual(d.correct, '1/6');
});
t('random wrong answer = arithmetic slip, not misconception', () => {
  const d = E.diagnoseStep('1/2', '+', '1/3', '7/9');
  assert.strictEqual(d.verdict, 'arithmetic-slip');
});
t('counterfactual probe separates flawed from sound rule', () => {
  const d = E.diagnoseStep('1/2', '+', '1/3', '2/5');
  assert.ok(d.probe);
  assert.notStrictEqual(d.probe.soundAnswer, d.probe.flawedAnswer);
});
t('comparison: bigger-denominator misconception', () => {
  const d = E.diagnoseComparison('1/8', '1/4', '1/8');
  assert.strictEqual(d.misconception, 'bigger-denominator-bigger');
  assert.strictEqual(d.correct, '1/4');
});
t('comparison: sound choice passes', () => {
  assert.strictEqual(E.diagnoseComparison('1/8', '1/4', '1/4').verdict, 'sound');
});
t('concept path is ordered prerequisites-first', () => {
  const path = E.conceptPath('fraction-as-two-whole-numbers').map((c) => c.id);
  assert.ok(path.indexOf('fraction-as-number') < path.indexOf('fraction-as-two-whole-numbers'));
});
t('every misconception has a micro-lesson with a check', () => {
  for (const id of Object.keys(E.MISCONCEPTIONS)) {
    const l = E.microLesson(id);
    assert.ok(l && l.check && l.check.answer, id);
  }
});
t('micro-lesson check answers are actually correct', () => {
  assert.strictEqual(E.diagnoseStep('2/3', '+', '1/4', '11/12').verdict, 'sound');
  assert.strictEqual(E.diagnoseStep('2/3', '/', '1/4', '8/3').verdict, 'sound');
  assert.strictEqual(E.diagnoseStep('2/5', '*', '1/2', '1/5').verdict, 'sound');
  assert.strictEqual(E.diagnoseStep('4/6', '+', '1/3', '1').verdict, 'sound');
});
t('unparseable input handled', () => {
  assert.strictEqual(E.diagnoseStep('x', '+', '1/3', '1/2').verdict, 'unparseable');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
