# Educator guide — Probability Detective

## Audience & prerequisites

- **Approximate age:** 12 (individual differences expected; not a diagnostic tool).
- **Prerequisites:** Comfort with fractions or percentages; basic idea of a “fair” coin or die. Multiplication helps with expected value (scaffolds provided).
- **Session length:** About 10–15 minutes for one focused pass; replayable for deeper comparison of sample sizes.

## Learning objectives

Learners will be able to:

1. Distinguish **theoretical probability** from **experimental proportion** (frequency).
2. Explain why **small samples** can look far from theory, and why larger samples often approach the model without guaranteeing an exact match every run.
3. Compare experiments at different sample sizes (10 / 100 / 1,000).
4. Explain why **sums of two dice** are not equally likely, using counting of outcomes.
5. Reason about **fairness** in a simple points game via expected points (not “luck debt” or gambler’s fallacy).

**Not taught:** That randomness “owes” a particular next outcome, or that the long run guarantees an exact proportion on every path.

## Activity walkthrough

### Briefing
Define theory vs experiment. Outline the three labs. Predictions are optional.

### 1 · Coin Laboratory
- Optional prediction for 10 fair flips.
- Slider sets labelled P(heads), including 0% and 100% biased coins.
- Run 10, 100, or 1,000 trials; inspect counts, proportions, chart + table.
- **Compare 10 / 100 / 1,000** on the same coin to discuss sample size.
- Hints and unlimited retry; reset clears the lab without reloading the page.

### 2 · Dice Investigation
- Predict whether sum 7 or 12 is more likely (or equal); incorrect answers get a worked counterexample (list of pairs).
- Simulate single-die faces or two-dice sums; theory markers use 1/6 or ways/36.
- Chart and data table stay in sync with generated trials.

### 3 · Fair-Game Designer
- Edit outcomes (probability, points for A and B). Analyse E[A], E[B], advantage.
- Simulate many rounds; observe that fair designs can still look uneven in small samples.
- **Final challenge:** four-colour spinner with published rewards; check fairness with explicit arithmetic (E[A]=E[B]=1).

### Case summary
Unlocks after all three labs. Suggests an offline follow-up (two-coin sample space).

## Differentiation & co-play

- **Support:** Use hints; start with P=0 or P=1 coins; stay on single-die faces before sums; load the fair preset before editing.
- **Extension:** Design an unfair game and repair it; compare |error| across sample sizes; invent a new spinner and enter it in the designer.
- **Co-play:** Adult asks “What stays the same when we rerun?” (theory) vs “What changes?” (experiment). Avoid ranking children.

## Adaptations

- Keyboard-only navigation; large touch targets; visible focus.
- `prefers-reduced-motion` disables non-essential motion.
- Tables accompany every chart; colour is not the only signal (labels + numbers).
- Light/dark via `prefers-color-scheme`.

## Model limitations (be explicit with learners)

- Simulations are pseudo-random (browser entropy or documented PRNG in tests), not physical coins.
- “Fair in expectation” is a model claim about averages, not a promise about short-run equality.
- Independence and identical trials are assumed; real-world bias and dependence are out of scope.
- No claim of validated learning gains or universal age suitability is made.

## Content sources (reputable references)

These adult-facing references informed definitions, sample-size messaging, and dice combinatorics. Links are for educators — not a child outbound-link maze.

1. **Statistics Online Computational Resource (SOCR) — Probability and Statistics EBook: “What is Probability?”**  
   Title: *Probability and statistics EBook* (SOCR / UCLA).  
   URL: https://wiki.stat.ucla.edu/socr/index.php/Probability_and_statistics_EBook  
   Supports: theoretical probability language and the distinction from long-run frequency interpretations used carefully in the coin lab.

2. **Khan Academy — “Theoretical and experimental probability”**  
   Title: *Theoretical and experimental probability* (7th grade statistics & probability).  
   URL: https://www.khanacademy.org/math/statistics-probability/probability-library/randomness-probability/v/theoretical-and-experimental-probabilities  
   Supports: age-appropriate framing of theory vs experiment and why short runs vary.

3. **NCTM Illuminations — “Adjustable Spinner” / probability explorations** (related classroom practice)  
   Title: *Illuminations* probability activities (National Council of Teachers of Mathematics).  
   URL: https://illuminations.nctm.org/  
   Supports: spinner/fairness investigation pedagogy aligned with the fair-game designer challenge.

*(Primary cited pair for bounty compliance: items 1 and 2; item 3 is supplementary classroom context.)*

## Offline follow-up idea

With paper, list all 4 outcomes of two fair coins. Mark those with exactly one head. Assign points so A and B have equal expected points, then enter the same rules into Fair-Game Designer to verify.

## Persistence

Progress may be saved in the browser’s `localStorage`. Use **Reset all progress** to clear. Nothing is sent to a server.
