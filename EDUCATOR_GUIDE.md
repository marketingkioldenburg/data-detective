# Educator guide — Data Detective

## Audience & prerequisites

- **Approximate age:** 15 (individual differences expected; not a diagnostic tool).
- **Prerequisites:** Comfort reading tables and percentages; informal idea of “average” and “sample.” Algebra not required; Pearson *r* is shown as a signed association number with plain-language framing.
- **Session length:** About 15–25 minutes for one focused pass; longer if debating headlines in pairs.

## Learning objectives

Learners will be able to:

1. Explain how **vertical-axis range** changes the *appearance* of a trend without changing the underlying numbers.
2. Contrast a **biased venue sample** with a **less-biased roster sample**, including composition summaries.
3. Argue why a **larger biased sample need not fix bias**.
4. Distinguish **correlation** from **causation**, using stratification by a third variable (temperature band) as evidence for a confounding story.
5. Critique a **fictional headline** that stacks two or more of these issues.

**Not taught:** That every truncation is malicious, that random samples are perfect, or that stratification always eliminates confounding.

## Activity walkthrough

### Briefing
Define the three traps (framing, sampling, correlation≠cause). Point learners at the evidence notebook and data-dictionary note.

### 1 · Graph Framing
- Synthetic Pagebridge Branch weekly visits (8 weeks).
- Presets: zoomed (140–160) vs full (0–200); sliders for custom ymin/ymax.
- Live chart vs reference chart; **identical table**.
- Learners choose the correct claim and write a short context explanation.
- Hints / retry / axis reset available.

### 2 · Sampling Probe
- Summit High synthetic roster (N=1000, seed 42). Interest rates differ by grade.
- Biased draw: robotics-fair weighting. Less-biased: approximate SRS from roster.
- Compare interest % and grade mix; discuss \|error\| vs population.
- Correct takeaway: **method can dominate size**.

### 3 · Correlation Challenge
- Northbay Soft-Serve scoops vs beach safety incidents (synthetic; seed 99).
- Scatter coloured by cool / mild / hot.
- Compute overall and within-band *r*; means by band.
- Correct conclusion: third-factor (temperature/crowding) explanation.
- Build a flawed headline using ≥2 tags (axis / sampling / correlation-as-cause).

### Case summary
Unlocks after all three. Reviews takeaways and shows the notebook.

## Differentiation & co-play

- **Support:** Use hints; stay on presets before custom axes; start with default sample sizes; discuss the scatter legend aloud.
- **Extension:** Ask learners to invent a fourth flawed headline; change sample sizes and re-run; write a “responsible” caption for the library chart.
- **Co-play:** Adult asks “What stayed the same?” (numbers / population) vs “What changed?” (axis / who was sampled / grouping). Avoid ranking students.

## Adaptations

- Keyboard-only navigation; large touch targets; visible focus; skip link.
- `prefers-reduced-motion` disables non-essential motion.
- Tables accompany charts; colour is not the only signal (labels, titles, numbers).
- Light/dark via `prefers-color-scheme`.
- Responsive targets ≈360 / 768 / 1280 CSS pixels.

## Model limitations (be explicit with learners)

- All people, places, and measurements are **fictional / synthetic**.
- Weighted sampling and Pearson *r* are simplified classroom models.
- Stratification illustrates a confounding *pattern*; it does not prove the true causal graph.
- No claim of validated learning gains or universal age suitability is made.

## Synthetic data provenance

See `data/dictionary.json` plus:

- `data/graph-series.json` — hand-authored visits
- `data/population.json` — Mulberry32 seed 42
- `data/correlation.json` — constructed bands, seed 99

## Content sources (reputable references)

These adult-facing references informed framing language, sampling-bias messaging, and correlation-vs-causation pedagogy. Links are for educators — not a child outbound-link maze.

1. **NIST / SEMATECH e-Handbook of Statistical Methods — Graphical techniques**  
   Title: *Exploratory Data Analysis — Graphical techniques*.  
   URL: https://www.itl.nist.gov/div898/handbook/eda/section3/eda33.htm  
   Supports: reading scale and graphical context before interpreting how “steep” a trend looks.

2. **Khan Academy — “Correlation and causality”**  
   Title: *Correlation and causality* (scatterplots / statistical studies).  
   URL: https://www.khanacademy.org/math/probability/xa88397b6:scatterplots/estimating-trend-lines/v/correlation-and-causality  
   Supports: correlation ≠ causation; why headlines often over-claim cause from observational association.

3. **Australian Bureau of Statistics — “Types of error”**  
   Title: *Types of error* (sampling error vs non-sampling / systematic bias).  
   URL: https://www.abs.gov.au/statistics/understanding-statistics/statistical-terms-and-concepts/types-error  
   Supports: sample size reduces sampling error but does not automatically remove systematic selection bias.

Use references 1–3 when citing sources in planning documents; all listed URLs are real public pages suitable for adult preview.
