# Architecture — Data Detective

## Overview

Static client-side lesson (HTML/CSS/JS). No build step, no backend, no analytics, no secrets.

```
index.html          Panels: briefing, graph, sampling, correlation, summary
css/styles.css      Mature dark/light theme, a11y focus, 360/768/1280 layout
js/domain.js        Pure functions: axis drama, sampling, Pearson r, grading, headlines
js/app.js           Navigation, charts, notebook, localStorage, activity gates
data/*.json         Synthetic datasets + dictionary/provenance
tests/              Node assertions over domain.js + data files
```

## Activity state

Held in an in-memory `state` object inside `app.js`:

- `completed.{graph,sample,corr}` — lesson progress
- `notebook[]` — evidence lines with timestamps
- `graph` / `sample` / `corr` — lab-specific flags and last results
- `data` — loaded JSON (series, population, correlation)

Optional persistence: `localStorage` key `data-detective-v1` stores `completed` and `notebook` only. **Reset all progress** clears memory and storage. Persistence is disclosed in the UI footer and educator guide.

## Content vs UI

- Learning copy lives primarily in `index.html`.
- Scoring / model rules live in `domain.js` (shared with Node tests).
- Presentation (bars, scatter dots, tables, feedback chrome) lives in `app.js` + CSS.

## Domain model

| Activity | Model |
|----------|--------|
| Graph framing | Same visit series; `axisDramaRatio(values, ymin, ymax)`; claim graded by `evaluateGraphClaim` |
| Sampling | Weighted sampling without replacement; biased boost on `robotics_interest`; `biasPersistence` compares \|error\| vs population |
| Correlation | Pearson r overall and within `temp_band`; `gradeConclusion`; `buildHeadline` requires ≥2 issue tags |

Learner-facing draws use seeded Mulberry32 for reproducible classroom demos (seeds 2026/2027 for samples). Population generation used seed 42; correlation construction used seed 99 (see `data/dictionary.json`).

## Navigation & completion

Single-page panels toggled by the case-desk nav. Soft gates:

1. Graph — correct claim + context text → unlock complete / next
2. Sampling — run comparison + correct takeaway + explanation → unlock
3. Correlation — compute r + correct conclusion + ≥2-tag headline → unlock
4. Case summary — unlocks when all three are marked complete

Hints, retry, and per-lab reset do not clear global progress unless **Reset all progress** is used.

## Evidence notebook

Append-only list (capped) mirrored in the side panel (wide screens), mobile card, and summary. Stored with progress in localStorage.

## Charts

- Bar heights map visits into `[ymin, ymax]` (live) vs fixed `[0, 200]` (reference). Sibling HTML table lists the unchanged numbers.
- Scatter positions scoops × incidents; colour encodes temperature band with text legend + titles.

## Deployment

GitHub Pages serves the repo root (static). `.nojekyll` present. No CI secrets required.
