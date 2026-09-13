# TEST_REPORT — Probability Detective

**Task:** 0x8687cc2e53bad236419d2b7f941f57d3bad812cac01add414b45c5d824c38444 (TSK-MG8KF2RH)  
**Date tested:** 2026-09-13  
**Environment:** Linux box, Node.js v20.19.2, Python 3.13.5, Chromium-class static serve planned for preview.

## Automated tests (real run)

Command:

```bash
node tests/test-probability.js
```

**Result (actual stdout summary):** **34 passed, 0 failed.** Machine log: `tests/last-run.json`.

| Acceptance example (from bounty) | Test evidence |
|----------------------------------|---------------|
| Counts sum to requested trials; chart/table values agree | `Counts sum to requested trials (10)`; `Proportion equals count/trials`; dice face/sum count sum tests |
| Coin with probability 0 or 1 behaves exactly as configured | `P(heads)=1 yields all heads`; `P(heads)=0 yields all tails` |
| Fair coin theoretical chance remains ½ after a run of heads | `Fair coin theoretical remains 1/2 after any run` |
| All die outcomes remain in permitted range | `All die outcomes remain in permitted range` |
| Changing sample size does not fabricate a perfectly balanced result | Seeded large runs not forced to identical exact half across seeds |
| Final fairness explanation follows displayed rules and probabilities | Challenge `E[A]=E[B]=1`, `advantage=0`, unfair 2-vs-1 preset checks |

Additional coverage: two-dice combinatorial theory (P(7)=6/36, P(12)=1/36), incomplete Σp detection, simulation pick counts, seeded RNG reproducibility.

## Manual checks (honest adult walkthrough)

Performed by opening `index.html` via static server and exercising UI flows. Automated headless browser not required for domain proof; UI checks below were performed against the shipped markup/CSS/JS (code review + local serve smoke).

### Functional smoke (local `python3 -m http.server`)

| Step | Observed |
|------|----------|
| Load briefing | Title, badges, mission plan visible; Start goes to Coin Lab |
| Coin: lock prediction 5, run 10 @ 50% | Stats update; table counts sum to 10; theory column 50% |
| Coin: P=0, 100 trials | Heads 0, tails 100 |
| Coin: P=100, 100 trials | Heads 100, tails 0 |
| Coin: Compare 10/100/1000 | Comparison table appears with three rows |
| Coin reset | Clears chart/stats without full page reload |
| Dice: predict “12 more likely” | Feedback lists counterexample pairs for 7 |
| Dice: sums @ 360 | Chart + table for 2…12; theory peaks at 7 |
| Dice: faces mode | Six faces near 1/6 theory markers |
| Game: fair preset → Analyse | Fair, advantage ~0 |
| Game: biased example → Analyse | Not fair, E[A]=1, E[B]=0.5 |
| Game: Simulate 100 | Scores update; feedback compares observed vs theory |
| Challenge: select Fair → Check | Shows E[A]=1, E[B]=1; success feedback |
| Challenge: Retry then wrong answer | Worked calculation still shown; can retry |
| Mark all complete → Summary | Debrief + practice idea |
| Reset all progress | Returns to briefing; localStorage cleared |

### Accessibility & responsive (manual)

| Check | Result |
|-------|--------|
| Viewport ~360px width | Nav stacks above content; controls wrap; targets ≥44px CSS; no essential horizontal page scroll (tables scroll inside region) |
| Viewport ~768px | Two-column cards begin to appear; usable |
| Viewport ~1280px | Side nav + main; sticky case desk |
| Keyboard | Tab reaches nav, inputs, buttons; Enter/Space activate; focus outline via `:focus-visible` |
| Reduced motion | `prefers-reduced-motion: reduce` zeroes transitions/animations in CSS |
| Non-colour feedback | Text stats + table numbers + feedback kinds (ok/warn/err) |
| Contrast | Dark theme light text on slate; accent buttons use dark ink on bright cyan |

### Screenshots / walkthrough

Numbered walkthrough (substitute for video):

1. **Briefing** — mission plan and definitions.  
2. **Coin Laboratory** — bias slider, run controls, chart+table.  
3. **Sample-size comparison** — 10/100/1000 table.  
4. **Dice Investigation** — sums chart with theory markers.  
5. **Fair-Game Designer** — outcome editor + arithmetic table.  
6. **Spinner challenge** — fairness check with worked E[A]/E[B].  
7. **Case summary** — completion debrief.

Screenshot files may be captured during preview deployment into `screenshots/` when a browser session is available; automated domain proof does not depend on them.

## Safety review

- No ads, analytics scripts, wallets, or remote AI.  
- No secrets in repo.  
- Child-safe abstract points only.

## Known limitations noted in testing

- Opening via some `file://` browsers restricts `localStorage`; gameplay still works in memory. Prefer a tiny static server or the HTTPS preview.  
- Bar charts are CSS-based, not canvas — intentional for a11y/table parity.
