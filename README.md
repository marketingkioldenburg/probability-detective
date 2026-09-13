# Probability Detective — Chance Lab

Interactive probability lesson for approximately age **12**. Static HTML/CSS/JS.  
Taskmarket task `0x8687cc2e53bad236419d2b7f941f57d3bad812cac01add414b45c5d824c38444` (ref **TSK-MG8KF2RH**).

**Live preview (GitHub Pages):** https://marketingkioldenburg.github.io/probability-detective/

## What learners do

1. **Coin Laboratory** — predict, then run 10 / 100 / 1,000 flips on fair or labelled biased coins; compare sample sizes.
2. **Dice Investigation** — simulate fair d6 faces or two-dice sums; see why sums are not equally likely (chart + table + ways reference).
3. **Fair-Game Designer** — edit outcome probabilities and points, analyse expected value, simulate, then solve a new spinner challenge.

## Requirements

- A modern browser: Chrome, Firefox, Safari, or Edge (last two years).
- **Node.js 18+** only for running automated tests (optional for playing).
- No install required to play. No network required after files are on disk.

## Run locally

```bash
# From this folder — any static file server works:
npx --yes serve -l 4173 .
# or:
python3 -m http.server 4173
# or:
npm start
```

Open `http://localhost:4173/` (or open `index.html` via `file://` — core features work offline).

## Development & tests

There is no bundler. Edit files and refresh.

```bash
npm test
# equivalent:
node tests/test-probability.js
```

Tests use a seeded Mulberry32 RNG so domain checks are reproducible.

## Project layout

```
index.html
css/styles.css
js/rng.js
js/probability.js
js/app.js
data/ways-two-dice.json
tests/test-probability.js
ARCHITECTURE.md
EDUCATOR_GUIDE.md
TEST_REPORT.md
LICENSE
```

## Privacy & safety

- No login, wallet, ads, analytics, tracking pixels, or external AI chat.
- Progress may use `localStorage` in this browser only; **Reset all progress** clears it.
- No gambling, real money, or casino incentives — points are abstract.

## Known limitations

- Visualizations are CSS bar charts (not a charting library); sufficient for lesson goals.
- `localStorage` may be unavailable in some private browsing modes; the lesson still works in memory.
- Optional audio is not used (avoids autoplay / audio-only dependence).

## License

MIT — see `LICENSE`.
