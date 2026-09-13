/**
 * Automated domain tests for Data Detective (Node, no browser).
 * Run: node tests/test-domain.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const D = require('../js/domain.js');

const root = path.join(__dirname, '..');
let passed = 0;
let failed = 0;
const results = [];

function assert(cond, name, detail) {
  if (cond) {
    passed++;
    results.push({ name, ok: true });
  } else {
    failed++;
    results.push({ name, ok: false, detail: detail || '' });
    console.error('FAIL:', name, detail || '');
  }
}

function mulberry32(a) {
  return function () {
    let t = (a += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14) >>> 0) / 4294967296);
  };
}

// --- axis / graph ---
{
  const values = [142, 145, 148, 151, 149, 152, 155, 158];
  const zoom = D.axisDramaRatio(values, 140, 160);
  const full = D.axisDramaRatio(values, 0, 200);
  assert(zoom.valid && full.valid, 'axisDramaRatio valid for zoom and full');
  assert(zoom.fill > full.fill, 'zoomed axis has higher data-fill ratio', `zoom=${zoom.fill} full=${full.fill}`);
  assert(D.sameSeries(values, values.slice()), 'sameSeries true for identical');
  assert(!D.sameSeries(values, values.map(v => v + 1)), 'sameSeries false when shifted');

  const ok = D.evaluateGraphClaim(values, 140, 160, 'identical_numbers');
  const bad = D.evaluateGraphClaim(values, 140, 160, 'dramatic_real');
  assert(ok.correct === true, 'evaluateGraphClaim accepts identical_numbers');
  assert(bad.correct === false, 'evaluateGraphClaim rejects dramatic_real');
}

// --- pearson / correlation ---
{
  const xs = [1, 2, 3, 4, 5];
  const ys = [2, 4, 6, 8, 10];
  const r = D.pearson(xs, ys);
  assert(Math.abs(r - 1) < 1e-9, 'pearson perfect positive', String(r));
  const rNeg = D.pearson(xs, [10, 8, 6, 4, 2]);
  assert(Math.abs(rNeg + 1) < 1e-9, 'pearson perfect negative', String(rNeg));
  assert(Number.isNaN(D.pearson([1], [1])), 'pearson NaN for n<2');
}

// --- load correlation JSON & stratify ---
{
  const corrPath = path.join(root, 'data', 'correlation.json');
  const corr = JSON.parse(fs.readFileSync(corrPath, 'utf8'));
  assert(Array.isArray(corr.days) && corr.days.length >= 40, 'correlation dataset loaded', String(corr.days.length));
  const stats = D.correlateByBand(corr.days);
  assert(Number.isFinite(stats.overall) && stats.overall > 0.5, 'overall r strongly positive', String(stats.overall));
  // Within-band absolute r should typically be below overall (teaching pattern)
  const bandRs = ['cool', 'mild', 'hot'].map(b => Math.abs(stats.bands[b].r || 0));
  const maxBand = Math.max(...bandRs);
  assert(maxBand < stats.overall + 0.05, 'stratified |r| not stronger than overall by much',
    `overall=${stats.overall} maxBand=${maxBand}`);

  assert(D.gradeConclusion('third').correct === true, 'third-variable conclusion correct');
  assert(D.gradeConclusion('causes').correct === false, 'causes conclusion incorrect');
  assert(D.gradeConclusion('prevents').correct === false, 'prevents conclusion incorrect');
  assert(D.gradeConclusion('identical').correct === false, 'identical-band conclusion incorrect');
}

// --- sampling bias persistence ---
{
  const popPath = path.join(root, 'data', 'population.json');
  const pop = JSON.parse(fs.readFileSync(popPath, 'utf8'));
  assert(pop.people.length === 1000, 'population n=1000');
  assert(pop.meta.seed === 42, 'population seed documented');
  const popPct = pop.meta.overall_robotics_pct;
  assert(popPct > 15 && popPct < 30, 'population robotics % in expected band', String(popPct));

  const biased = D.sampleBiased(pop.people, 200, mulberry32(7));
  const random = D.sampleRandom(pop.people, 80, mulberry32(8));
  const sB = D.sampleSummary(biased);
  const sR = D.sampleSummary(random);
  assert(sB.n === 200, 'biased sample size honored', String(sB.n));
  assert(sR.n === 80, 'roster sample size honored', String(sR.n));
  assert(sB.robotics_pct > popPct + 25, 'biased sample interest strongly elevated',
    `biased=${sB.robotics_pct} pop=${popPct}`);
  assert(Math.abs(sR.robotics_pct - popPct) < Math.abs(sB.robotics_pct - popPct),
    'roster closer to population than biased',
    `biased=${sB.robotics_pct} roster=${sR.robotics_pct} pop=${popPct}`);
  const persist = D.biasPersistence(popPct, sB.robotics_pct, sR.robotics_pct, 200, 80);
  assert(persist.biasedErr > persist.randomErr, 'biased error exceeds roster error',
    JSON.stringify(persist));
  assert(persist.largerBiasedStillOff === true, 'larger biased still off flag true');
  // Even a larger biased draw stays elevated vs population
  const biasedBig = D.sampleBiased(pop.people, 300, mulberry32(11));
  const sBig = D.sampleSummary(biasedBig);
  assert(sBig.robotics_pct > popPct + 20, 'larger biased sample still elevated',
    `big=${sBig.robotics_pct} pop=${popPct}`);
}

// --- graph series file ---
{
  const g = JSON.parse(fs.readFileSync(path.join(root, 'data', 'graph-series.json'), 'utf8'));
  assert(g.series.length === 8, 'graph series 8 weeks');
  assert(D.sameSeries(g.series.map(r => r.visits), [142, 145, 148, 151, 149, 152, 155, 158]),
    'graph visits match authored values');
}

// --- headline builder ---
{
  const one = D.buildHeadline(['axis']);
  assert(one.ok === false, 'headline requires ≥2 tags');
  const two = D.buildHeadline(['axis', 'corr']);
  assert(two.ok === true && /truncated|chart|scoop|visit/i.test(two.headline), 'headline builds with 2 tags', two.headline);
  const three = D.buildHeadline(['axis', 'sample', 'corr']);
  assert(three.ok && three.issues.length === 3, 'headline with 3 tags');
}

// --- dictionary present ---
{
  const dict = JSON.parse(fs.readFileSync(path.join(root, 'data', 'dictionary.json'), 'utf8'));
  assert(dict.datasets.length >= 3, 'dictionary lists ≥3 datasets');
  assert(dict.datasets.every(d => d.provenance && d.fields && d.fields.length), 'each dataset has fields+provenance');
}

console.log('\nData Detective domain tests:', passed, 'passed,', failed, 'failed');
const out = {
  when: new Date().toISOString(),
  passed,
  failed,
  results
};
fs.writeFileSync(path.join(__dirname, 'last-run.json'), JSON.stringify(out, null, 2));
process.exit(failed ? 1 : 0);
