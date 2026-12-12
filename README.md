# Misconception Lens — catch right answers built on wrong reasons

A reasoning diagnostic for fraction arithmetic, built for **ConstructEd 2026** (Understand and Diagnose theme; App/Software + ML/AI Workflow tracks).

Most grading checks the final answer. But a student can reach a correct answer with a flawed rule — and that flaw surfaces months later, when the numbers stop cooperating. Misconception Lens validates the *reasoning* behind each step:

1. **Exact step validation** — fraction arithmetic with exact rational math (no floating-point excuses).
2. **Flawed-rule matching** — the student's answer is tested against a catalogue of documented misconceptions (adding across, flipping the wrong fraction in division, denominator bugs, "bigger denominator = bigger fraction", illegal cancelling). Rules are gated to the operations where they can occur, so coincidences don't mislabel a diagnosis.
3. **Counterfactual probes** — the key move. For each detected rule, the engine generates the same problem type with new numbers where the flawed rule and the sound rule *disagree*. A wrong rule can luck into a right answer once; it cannot survive the probe.
4. **Concept-path repair** — every misconception maps to a prerequisite concept graph (fraction-as-number → unit-fraction size → equivalent fractions → common denominator…), so the teacher sees exactly which foundation to rebuild.
5. **Two-minute micro-lessons** — a worked example with a sanity check the student can reuse, plus a check question whose trap answer exposes the original flaw.

Everything runs locally in the browser — no student data leaves the page, no accounts, no server.

## Run it

```bash
# open the prototype
cd public && python3 -m http.server 4174   # http://localhost:4174
# or simply open public/index.html

node tests/run-tests.js                    # 13 tests
```

## Tests

13 automated tests cover: exact parsing/formatting, detection of each catalogued misconception, slip-vs-misconception discrimination, probe separation (flawed ≠ sound answer), comparison diagnosis, prerequisite ordering, and — importantly — that every micro-lesson's check answer is itself mathematically correct.

Two real bugs were caught by these tests during development and fixed: an operation-gating bug (an addition rule coincidentally matched a division answer) — exactly the kind of false diagnosis the tool exists to prevent.

## Architecture

```
public/index.html   teacher/student UI (diagnose a step, comparison check)
public/engine.js    browser build of the engine
src/engine.js       diagnostic engine (pure functions, Node + browser)
tests/run-tests.js  13 tests
WRITEUP.md          full ConstructEd project write-up
```

## Roadmap

Multi-step worked solutions (diagnose the first flawed step in a chain), more domains (integers, decimals, early algebra), teacher dashboard aggregating misconceptions across a class, and Vietnamese/English bilingual lessons for Vietnamese classrooms.

## License

MIT. Built for ConstructEd 2026 by Tri Vo. AI assistance was used in development and is disclosed per ConstructEd's encouragement; all mathematical content is verified by the automated test suite.
