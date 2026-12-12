'use strict';
/**
 * Misconception Lens — reasoning diagnostic engine.
 * Detects "right answer, wrong reason" in fraction arithmetic by validating
 * each student step against mathematically sound rules, naming the flawed
 * rule, and generating a counterfactual problem where that flawed rule fails.
 * Pure functions; shared by UI and tests.
 */

// ---------- exact fraction arithmetic ----------
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
function frac(n, d = 1) {
  if (d === 0) throw new Error('zero denominator');
  const g = gcd(n, d);
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g, d: Math.abs(d) / g };
}
function parseFrac(str) {
  const m = String(str).trim().match(/^(-?\d+)\s*(?:\/\s*(-?\d+))?$/);
  if (!m) return null;
  return frac(Number(m[1]), m[2] === undefined ? 1 : Number(m[2]));
}
const eq = (a, b) => a && b && a.n === b.n && a.d === b.d;
const add = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => frac(a.n * b.n, a.d * b.d);
const div = (a, b) => frac(a.n * b.d, a.d * b.n);
const fmt = (f) => (f.d === 1 ? `${f.n}` : `${f.n}/${f.d}`);
const OPS = { '+': add, '-': sub, '*': mul, '/': div };

// ---------- misconception catalogue ----------
// Each entry: how the flawed rule computes, and the concept it reveals.
const MISCONCEPTIONS = {
  'add-across': {
    name: 'Adding across (numerator+denominator separately)',
    apply: (a, b) => frac(a.n + b.n, a.d + b.d),
    concept: 'fraction-as-two-whole-numbers',
    explain: 'Treats a fraction as two independent whole numbers. The denominator names the size of the parts — parts of different sizes cannot be counted together until they are re-cut to a common size.',
  },
  'cancel-across-sum': {
    name: 'Cancelling a common factor across a sum',
    apply: (a, b) => { // (a.n + b.n) style bug: cancels gcd(a.n, b.d) etc. — modeled on single-fraction steps below
      return frac(a.n + b.n, a.d + b.d);
    },
    concept: 'cancellation-scope',
    explain: 'Cancelling is division of numerator AND denominator of one fraction by the same factor. It never applies across a + or − sign.',
  },
  'flip-wrong': {
    name: 'Flipping the first fraction when dividing',
    apply: (a, b) => mul(frac(a.d, a.n), b),
    concept: 'reciprocal-meaning',
    explain: 'Dividing by a fraction asks "how many of these fit?" — so we multiply by the reciprocal of the DIVISOR (the second fraction), not the first.',
  },
  'multiply-denominators-only': {
    name: 'Multiplying numerators but adding denominators',
    apply: (a, b) => frac(a.n * b.n, a.d + b.d),
    concept: 'fraction-multiplication-meaning',
    explain: 'Multiplying fractions takes a part of a part: denominators multiply too, because the whole is re-cut into a.d × b.d smaller parts.',
  },
  'bigger-denominator-bigger': {
    name: 'Bigger denominator means bigger fraction',
    apply: null, // comparison misconception, handled in diagnoseComparison
    concept: 'unit-fraction-size',
    explain: 'The denominator says how many equal parts the whole was cut into — more parts means each part is SMALLER.',
  },
};

// ---------- concept graph (prerequisites) ----------
const CONCEPTS = {
  'fraction-as-number': { label: 'A fraction is one number', prereq: [] },
  'unit-fraction-size': { label: 'Unit fractions: more parts = smaller parts', prereq: ['fraction-as-number'] },
  'equivalent-fractions': { label: 'Equivalent fractions (re-cutting parts)', prereq: ['unit-fraction-size'] },
  'common-denominator': { label: 'Common denominator before adding', prereq: ['equivalent-fractions'] },
  'fraction-as-two-whole-numbers': { label: 'Overcoming "two whole numbers" thinking', prereq: ['fraction-as-number', 'common-denominator'] },
  'cancellation-scope': { label: 'When cancelling is legal', prereq: ['equivalent-fractions'] },
  'reciprocal-meaning': { label: 'Reciprocals and division as "how many fit"', prereq: ['fraction-as-number'] },
  'fraction-multiplication-meaning': { label: 'Multiplication as "part of a part"', prereq: ['unit-fraction-size'] },
};

function conceptPath(concept) {
  const seen = [];
  const visit = (c) => {
    for (const p of (CONCEPTS[c]?.prereq || [])) visit(p);
    if (!seen.includes(c)) seen.push(c);
  };
  visit(concept);
  return seen.map((c) => ({ id: c, label: CONCEPTS[c]?.label || c }));
}

// ---------- step diagnosis ----------
/**
 * Diagnose one computation step "a/b OP c/d = result".
 * Returns verdict: sound | lucky (right answer, wrong rule) | flawed | arithmetic-slip
 */
function diagnoseStep(aStr, op, bStr, resultStr) {
  const a = parseFrac(aStr), b = parseFrac(bStr), claimed = parseFrac(resultStr);
  if (!a || !b || !claimed || !OPS[op]) return { verdict: 'unparseable' };
  const correct = OPS[op](a, b);

  // Which flawed rules reproduce the claimed result?
  // Rules are gated to the operations where they can occur — otherwise a
  // coincidental numeric match mislabels the diagnosis.
  const OP_RULES = {
    '+': ['add-across', 'cancel-across-sum'],
    '-': ['add-across', 'cancel-across-sum'],
    '*': ['multiply-denominators-only'],
    '/': ['flip-wrong'],
  };
  const matches = [];
  for (const id of OP_RULES[op] || []) {
    const m = MISCONCEPTIONS[id];
    if (!m?.apply) continue;
    try { if (eq(m.apply(a, b), claimed)) matches.push(id); } catch { /* ignore */ }
  }

  if (eq(claimed, correct)) {
    // Right answer. Could a flawed rule ALSO produce it here? Then the
    // correct answer may be hiding the misconception — flag as "lucky-risk"
    // only when a flawed rule coincides AND differs from the sound rule.
    const coinciding = matches.filter((id) => {
      try { return !eq(MISCONCEPTIONS[id].apply(a, b), correct) === false; } catch { return false; }
    });
    return {
      verdict: 'sound',
      correct: fmt(correct),
      note: coinciding.length
        ? 'Correct — but note: a flawed rule also gives this answer on these numbers. A counterfactual probe can confirm the reasoning is sound.'
        : 'Correct, and no known flawed rule produces this answer here.',
      probe: makeProbe(a, op, b, matches[0]),
    };
  }

  if (matches.length) {
    const m = MISCONCEPTIONS[matches[0]];
    return {
      verdict: 'flawed-rule',
      misconception: matches[0],
      misconceptionName: m.name,
      correct: fmt(correct),
      claimed: fmt(claimed),
      explain: m.explain,
      conceptPath: conceptPath(m.concept),
      probe: makeProbe(a, op, b, matches[0]),
    };
  }
  return { verdict: 'arithmetic-slip', correct: fmt(correct), claimed: fmt(claimed),
    note: 'The result matches neither the correct value nor a known flawed rule — likely a calculation slip rather than a misconception.' };
}

/**
 * Counterfactual probe: same flawed rule, new numbers where it visibly fails.
 * This is the core move — a correct answer cannot hide a wrong rule twice.
 */
function makeProbe(a, op, b, misconceptionId) {
  if (!misconceptionId || !MISCONCEPTIONS[misconceptionId]?.apply) return null;
  const candidates = [
    [frac(1, 2), frac(1, 3)], [frac(2, 3), frac(1, 4)], [frac(3, 4), frac(2, 5)],
    [frac(1, 3), frac(1, 6)], [frac(4, 5), frac(1, 2)], [frac(2, 5), frac(3, 10)],
  ];
  for (const [x, y] of candidates) {
    const sound = OPS[op](x, y);
    const flawed = MISCONCEPTIONS[misconceptionId].apply(x, y);
    if (!eq(sound, flawed)) {
      return {
        question: `${fmt(x)} ${op} ${fmt(y)} = ?`,
        soundAnswer: fmt(sound),
        flawedAnswer: fmt(flawed),
        why: 'On these numbers the flawed rule and the sound rule disagree — the student\'s answer reveals which rule they are really using.',
      };
    }
  }
  return null;
}

/** Comparison diagnosis: "which is bigger, a/b or c/d?" */
function diagnoseComparison(aStr, bStr, chosenStr) {
  const a = parseFrac(aStr), b = parseFrac(bStr), chosen = parseFrac(chosenStr);
  if (!a || !b || !chosen) return { verdict: 'unparseable' };
  const bigger = a.n * b.d > b.n * a.d ? a : b;
  if (eq(chosen, bigger)) return { verdict: 'sound', correct: fmt(bigger) };
  const byDenominator = a.d > b.d ? a : b;
  if (eq(chosen, byDenominator)) {
    const m = MISCONCEPTIONS['bigger-denominator-bigger'];
    return { verdict: 'flawed-rule', misconception: 'bigger-denominator-bigger',
      misconceptionName: m.name, correct: fmt(bigger), explain: m.explain,
      conceptPath: conceptPath(m.concept) };
  }
  return { verdict: 'arithmetic-slip', correct: fmt(bigger) };
}

/** A short, targeted micro-lesson for a misconception (worked example + check). */
function microLesson(misconceptionId) {
  const lessons = {
    'add-across': {
      title: 'Why we re-cut before we add',
      worked: '1/2 + 1/3: halves and thirds are different-sized parts. Re-cut both into sixths: 3/6 + 2/6 = 5/6. Adding across would give 2/5 — smaller than 1/2 alone, which is impossible when adding a positive amount. That sanity check ("the sum must exceed each part") catches the error every time.',
      check: { question: '2/3 + 1/4 = ?', answer: '11/12', trap: '3/7 (adding across)' },
    },
    'flip-wrong': {
      title: 'Division asks "how many fit?"',
      worked: '3/4 ÷ 1/2 asks: how many halves fit in three-quarters? One and a half — 3/2. Multiplying by the reciprocal of the divisor (2/1) gives 3/4 × 2 = 3/2. Flipping the first fraction instead gives 2/3, which would mean fewer than one half fits — visibly wrong.',
      check: { question: '2/3 ÷ 1/4 = ?', answer: '8/3', trap: '3/8 (flipping the first fraction)' },
    },
    'multiply-denominators-only': {
      title: 'Part of a part',
      worked: '1/2 × 1/3: take a third, then half of it. The whole ends up cut into 2 × 3 = 6 parts, so the answer is 1/6 — denominators multiply because the cutting multiplies.',
      check: { question: '2/5 × 1/2 = ?', answer: '1/5', trap: '2/7 (adding denominators)' },
    },
    'bigger-denominator-bigger': {
      title: 'More slices, smaller slices',
      worked: '1/8 vs 1/4: cutting a pizza into 8 gives smaller slices than cutting into 4. The denominator counts slices; the numerator counts how many you take. 1/4 = 2/8, so 1/4 is bigger.',
      check: { question: 'Which is bigger: 1/6 or 1/9?', answer: '1/6', trap: '1/9 (bigger denominator)' },
    },
    'cancel-across-sum': {
      title: 'Cancelling is dividing one fraction',
      worked: '6/10 simplifies to 3/5 because numerator and denominator are both divided by 2. In 6/10 + 1/5 there is nothing to cancel across the + sign — first re-cut to a common denominator: 6/10 + 2/10 = 8/10 = 4/5.',
      check: { question: '4/6 + 1/3 = ?', answer: '1', trap: 'cancelling across the +' },
    },
  };
  return lessons[misconceptionId] || null;
}

window.MisconceptionLens = { frac, parseFrac, fmt, diagnoseStep, diagnoseComparison, makeProbe, microLesson, conceptPath, MISCONCEPTIONS, CONCEPTS };
