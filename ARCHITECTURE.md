# Architecture note — Probability Detective

## Overview

Static client-side lesson (HTML/CSS/JS). No build step, no backend, no analytics, no secrets.

```
index.html          UI structure & copy
css/styles.css      Layout, themes, a11y focus, reduced-motion
js/rng.js           Documented sampling (crypto / Math.random; seeded Mulberry32 for tests)
js/probability.js   Domain model: coin, dice, two-dice sums, expected-value games
js/app.js           Activity state, feedback/hints, charts/tables, localStorage
data/               Static reference JSON (two-dice ways)
tests/              Node assertions over domain logic with injected RNG
```

## Activity state

Held in a single in-memory `state` object inside `app.js`:

- `completed.{coin,dice,game}` — lesson progress
- `coin` — prediction, last trial result, sample-size comparison, P(heads)
- `dice` — prediction, last simulation, mode (faces | sums)
- `game` — outcome rows, last analysis/simulation, challenge flags

Optional persistence: `localStorage` key `probability-detective-v1` stores progress, coin bias, outcomes, and challenge success. **Reset all progress** clears memory and storage. Persistence is explained in the UI footer and educator guide.

## Content vs UI

- Learning copy lives primarily in `index.html` (briefing, definitions, challenge text).
- Numeric rules and fairness arithmetic live in `probability.js` (`analyzeGame`, `challengeGameDefinition`).
- Presentation (bars, tables, feedback chrome) lives in `app.js` + CSS.

## Scoring / model logic

| Activity | Model |
|----------|--------|
| Coin | Bernoulli trials with configurable `p`. Theory markers use `p` and `1-p`. |
| Dice faces | Uniform `{1..6}`. |
| Dice sums | Two independent uniform dice; theoretical P(sum)=ways/36. |
| Fair game | `E[A]=Σ p_i a_i`, `E[B]=Σ p_i b_i`, advantage `E[A]-E[B]`. Fair iff advantage≈0 and Σp=1. |
| Challenge | Fixed four-colour spinner (each 1/4) with published points; E[A]=E[B]=1. |

Learner-facing experiments use browser randomness (`crypto.getRandomValues` when available). Automated tests call `RNG.useSeed` / `RNG.useFn` so acceptance checks are reproducible.

## Charts

Bar widths reflect **experimental** proportions from the latest generated trials. A vertical marker shows the **theoretical** value. Every chart has a sibling HTML table with the same numbers (accessible non-canvas alternative).

## Navigation

Single-page panels toggled by the case-desk nav. No router dependency. Completion gates soft-require a real experiment before marking an activity done.
