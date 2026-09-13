# Data Detective — Can You Trust This Claim?

Interactive data-literacy lesson for approximately age 15. Static HTML/CSS/JS.

Taskmarket task `0x95c8e16df43973aff8db7c08ca4e21da4cf28ae880d675f81c23d4a04db317fe` (ref **TSK-5DV55M47**).

## What learners do

1. **Graph Framing** — two views of the same synthetic Rivertown / Pagebridge library visits; manipulate the vertical-axis range; identify appearance vs identical numbers; explain context.
2. **Sampling Probe** — biased (robotics-fair) vs less-biased (roster) samples from a documented Summit High synthetic population; compare composition and summaries; see that a larger biased sample need not fix bias.
3. **Correlation Challenge** — ice-cream scoops vs beach safety incidents with temperature as a third variable; stratify/compare groups; choose a justified conclusion; forge a fictional headline combining ≥2 lesson issues.

An **evidence notebook** records key locks locally. All labels and places are **fictional**.

## Requirements

- A modern browser: Chrome, Firefox, Safari, or Edge (last two years).
- **Node.js 18+** only for running automated tests (optional for playing).
- No install required to play. No network required after files are on disk (except first fetch of local JSON when using `file://` — prefer a static server).

## Run locally

```bash
# From this folder
python3 -m http.server 4174
# or:
npx --yes serve -l 4174 .
```

Open `http://localhost:4174/`.

## Development

No bundler. Edit files and refresh.

```bash
npm test
# equivalent:
node tests/test-domain.js
```

## Project layout

```
index.html
css/styles.css
js/domain.js          # pure domain logic (also required by Node tests)
js/app.js             # UI, charts, notebook, localStorage
data/                 # synthetic JSON + dictionary/provenance
tests/test-domain.js
ARCHITECTURE.md
EDUCATOR_GUIDE.md
TEST_REPORT.md
LICENSE
```

## Privacy & safety

- No login, ads, analytics, tracking pixels, wallets, or external APIs.
- Progress / notebook use `localStorage` key `data-detective-v1` in this browser only; **Reset all progress** clears it.
- No AI features.

## Accessibility & responsive

- Skip link, visible focus, 44px targets, keyboard navigation.
- Charts paired with data tables; colour is not the only signal.
- `prefers-reduced-motion` and `prefers-color-scheme` respected.
- Layout checked for ~360 / 768 / 1280 CSS px widths.

## Known limitations

- Bar and scatter visuals are lightweight DOM charts (not a charting library).
- localStorage may be unavailable in some private browsing modes; the lesson still works in memory for the session.
- Synthetic data illustrate teaching patterns; they are not empirical research claims.

## License

MIT — see `LICENSE`.
