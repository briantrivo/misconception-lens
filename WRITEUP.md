# Misconception Lens — Project Write-up (ConstructEd 2026)

**Track:** App/Software Development + ML/AI Workflow · **Theme:** Understand and Diagnose
**Author:** Tri Vo (Vo Quoc Tri), Ho Chi Minh City, Vietnam

## The educational problem

Grading checks answers. Learning depends on reasoning. Between the two sits a quiet failure mode every math teacher knows: the student whose answer is right and whose method is wrong.

A student writes 1/2 + 1/3 = 2/5 — "adding across," treating a fraction as two whole numbers. Another divides 3/4 ÷ 1/2 and flips the first fraction instead of the divisor. A third insists 1/8 > 1/4 because 8 is bigger than 4. Each flawed rule works *sometimes*: adding across gives the right answer whenever one denominator divides the other in disguise; flipping the wrong fraction is invisible when both fractions are equal. So the misconception survives homework, survives quizzes, and detonates months later in algebra, where nobody traces it back to fractions.

The scale of the problem is structural, not anecdotal. Fraction misconceptions are among the most documented obstacles in mathematics education research, and they compound: proportional reasoning, ratios, percentages, and algebraic fractions all stand on this foundation. Meanwhile, a teacher with forty students cannot interview each child's reasoning on every problem. Automated checkers, for their part, verify final answers — precisely the signal that flawed rules can fake.

The problem, stated sharply: **we need a tool that tests the rule a student is using, not just the answer they produced — and then repairs the exact concept that rule is missing.**

## The solution: diagnose the rule, probe it counterfactually, repair the concept

Misconception Lens is a browser-based diagnostic for fraction arithmetic built around three moves:

**1. Validate the step, match the rule.** Each student computation (a/b OP c/d = result) is checked with exact rational arithmetic, then tested against a catalogue of documented flawed rules: adding across, cancelling across a sum, flipping the wrong fraction in division, adding denominators when multiplying, and "bigger denominator means bigger fraction." Crucially, rules are gated to the operations where they can occur — during development, our own test suite caught an addition rule coincidentally matching a division answer, the exact false-diagnosis failure this tool exists to prevent. A wrong answer matching no known rule is reported honestly as a likely arithmetic slip, not dressed up as a misconception.

**2. The counterfactual probe.** This is the core idea. For any detected rule, the engine generates the same problem type with new numbers chosen so the flawed rule and the sound rule *disagree*. If a student "added across" to get 2/5, the probe asks 2/3 + 1/4: sound reasoning gives 11/12, adding across gives 3/7. One answer reveals which rule is really running. A wrong rule can luck into a right answer once; it cannot survive the probe. This turns diagnosis from inference into evidence.

**3. Repair along the concept graph.** Every misconception maps to the prerequisite concept it violates — fraction-as-a-single-number, unit-fraction size, equivalent fractions, common denominators, reciprocal meaning. The diagnosis renders the ordered path to rebuild, plus a two-minute micro-lesson: a worked example anchored on a sanity check students can reuse ("a sum of positives must exceed each part — 2/5 is smaller than 1/2, so it cannot be 1/2 + 1/3"), and a check question whose trap answer is precisely what the old rule would produce.

## Process of creation

The engine is a single pure-function module (exact fraction arithmetic, rule catalogue, probe generator, concept graph, lessons) shared unchanged between the browser UI and a Node test suite. Thirteen automated tests verify every detection, every probe separation, prerequisite ordering, and — a detail we care about — that every micro-lesson's stated answer is itself mathematically correct. A teaching tool that teaches a wrong answer would be worse than none.

Two genuine bugs were caught and fixed by the tests during the build: the operation-gating false match above, and a probe-generation edge case. Both fixes are the kind of correctness work this project argues for: verify the reasoning, not just the output.

The prototype runs entirely client-side. No student data leaves the page, no accounts exist, and it works offline after load — deliberate choices for classrooms with shared devices and weak connectivity, common in Vietnam and much of the world.

## Evaluation and planning

**What we can already evidence:** 13/13 tests pass; each catalogued misconception is detected on its canonical example; probes provably separate flawed from sound rules (asserted in tests); lesson answers are machine-verified. A live demonstration shows the full loop: flawed step → named rule → concept path → probe → micro-lesson → check.

**Honest limits:** the catalogue covers five high-frequency fraction misconceptions, not the full research taxonomy; diagnosis is single-step (multi-step chains are next); no classroom trial has run yet, so we claim diagnostic correctness, not measured learning gains.

**Evaluation plan:** (1) a two-week classroom pilot with a Vietnamese middle-school class — pre/post probe sets measuring misconception prevalence before and after micro-lessons; (2) teacher interviews on whether concept-path output matches their own diagnosis; (3) expansion of the catalogue from pilot error data. Success metric: reduction in flawed-rule answers on delayed probes (one week later), not immediate post-lesson scores — because the entire premise is that immediate correctness can lie.

**Roadmap:** multi-step solution diagnosis (find the first flawed step in a chain), integers/decimals/early-algebra catalogues, a teacher dashboard aggregating misconception frequency across a class, and bilingual Vietnamese/English lessons.

## Why this fits ConstructEd

ConstructEd asks us to build beyond the right answer. Misconception Lens takes that literally: it treats the right answer as the *least* informative signal in the room, and builds the tooling to see — and fix — the reasoning underneath. AI assistance was used in development, as ConstructEd permits and encourages disclosing; every mathematical claim the tool makes is verified by its test suite.

## Links (fill at submission)
- Prototype: [deploy public/ to GitHub Pages]
- Repository: [public GitHub repo]
- Demo video (optional, no time limit): script in VIDEO_SCRIPT.md
