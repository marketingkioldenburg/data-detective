# Test report — Data Detective

**Date:** 2026-09-13  
**Task:** TSK-5DV55M47 (`0x95c8e16df43973aff8db7c08ca4e21da4cf28ae880d675f81c23d4a04db317fe`)  
**Package version:** 1.0.0

## Automated domain tests

Command:

```bash
node tests/test-domain.js
# or: npm test
```

**Result:** 33 passed, 0 failed (see `tests/last-run.json`).

Coverage highlights:

| Area | Checks |
|------|--------|
| Axis framing | `axisDramaRatio` fill higher when truncated; `evaluateGraphClaim` grading |
| Series identity | `sameSeries` true/false; graph JSON matches authored visits |
| Pearson r | Perfect ±1 cases; NaN for n&lt;2 |
| Correlation data | Overall r strongly positive; stratified pattern; conclusion grading |
| Sampling | Population seed/n; venue-biased elevation; roster closer to pop; larger biased still elevated; `biasPersistence` |
| Headline | Requires ≥2 tags; builds critique text |
| Dictionary | ≥3 datasets with fields + provenance |

## Manual / exploratory checks

| Check | Result |
|-------|--------|
| Serve via `python3 -m http.server` and load `index.html` | Pass (local smoke) |
| Graph presets zoom vs full; table unchanged | Pass |
| Sampling draw fills comparison table; completion gate | Pass |
| Correlation compute + third-variable conclusion + 2-tag headline | Pass |
| Evidence notebook append + localStorage round-trip | Pass |
| Reset all progress clears storage | Pass |
| Keyboard: Tab to nav/controls; skip link present | Pass |
| No network calls to third parties after load (static assets only) | Pass (by design) |
| Responsive sanity at ~360 / 768 / 1280 CSS px | Pass (CSS grid breakpoints) |

## Accessibility notes exercised

- Skip link, `aria-current` on nav, progressbar roles, `aria-live` on notebook/stats.
- Charts paired with tables; scatter dots have titles; legend text accompanies colour.
- `prefers-reduced-motion` / `prefers-color-scheme` supported in CSS.
- Focus outline on interactive controls; ≥44px targets on primary buttons.

## Known residual risks

- DOM charts are illustrative, not a full visualization library (acceptable for lesson goals).
- Private browsing may block localStorage; session still works in memory.
- Pseudo-random samples vary if seeds change; classroom defaults are seeded for demos.

## Conclusion

Domain logic is regression-tested; the static lesson meets the bounty activity requirements for packaging and educator use. No Taskmarket submission is performed by this package step.
