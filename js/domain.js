/**
 * Data Detective — pure domain logic (testable in Node, used in browser).
 * No DOM. Synthetic teaching models only.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.DataDetectiveDomain = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function mean(arr) {
    if (!arr.length) return NaN;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  }

  function pearson(xs, ys) {
    if (xs.length !== ys.length || xs.length < 2) return NaN;
    const mx = mean(xs);
    const my = mean(ys);
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < xs.length; i++) {
      const a = xs[i] - mx;
      const b = ys[i] - my;
      num += a * b;
      dx += a * a;
      dy += b * b;
    }
    if (dx === 0 || dy === 0) return NaN;
    return num / Math.sqrt(dx * dy);
  }

  /** Truncated y-axis makes a modest change look dramatic. */
  function axisDramaRatio(values, yMin, yMax) {
    const dataMin = Math.min(...values);
    const dataMax = Math.max(...values);
    const dataSpan = dataMax - dataMin;
    const axisSpan = yMax - yMin;
    if (axisSpan <= 0 || dataSpan <= 0) return { valid: false };
    const fill = dataSpan / axisSpan;
    const relativeChange = dataSpan / Math.max(Math.abs(mean(values)), 1e-9);
    return {
      valid: true,
      dataMin,
      dataMax,
      dataSpan,
      axisSpan,
      fill,
      relativeChange,
      truncated: yMin > 0 || yMin > dataMin * 0.5
    };
  }

  function sameSeries(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    return a.every((v, i) => v === b[i]);
  }

  /**
   * Summarize a sample of people with robotics_interest boolean.
   */
  function sampleSummary(people) {
    const n = people.length;
    const interested = people.filter(p => p.robotics_interest).length;
    const byGrade = {};
    for (const g of [9, 10, 11, 12]) {
      const sub = people.filter(p => p.grade === g);
      byGrade[g] = {
        n: sub.length,
        robotics_pct: sub.length ? (100 * sub.filter(p => p.robotics_interest).length / sub.length) : 0
      };
    }
    return {
      n,
      robotics_count: interested,
      robotics_pct: n ? (100 * interested / n) : 0,
      byGrade
    };
  }

  /**
   * Biased sample: robotics-fair venue pool.
   * Attendees ≈ all interested students + a small share of non-interested walk-ins,
   * then draw without replacement from that pool (weights still allow interestBoost).
   * interestBoost: extra weight for interested people inside the pool (default 12).
   * walkInRate: fraction of non-interested who show up (default 0.12).
   */
  function sampleBiased(population, n, rng, interestBoost, walkInRate) {
    interestBoost = interestBoost == null ? 12 : interestBoost;
    walkInRate = walkInRate == null ? 0.12 : walkInRate;
    rng = rng || Math.random;
    const interested = population.filter(p => p.robotics_interest);
    const others = population.filter(p => !p.robotics_interest);
    // Deterministic-ish walk-in selection using rng for reproducibility in tests
    const walkIns = [];
    for (const p of others) {
      if (rng() < walkInRate) walkIns.push(p);
    }
    const pool = interested.concat(walkIns);
    if (pool.length === 0) return sampleRandom(population, n, rng);
    const weights = pool.map(p => (p.robotics_interest ? interestBoost : 1));
    const take = Math.min(n, pool.length);
    return weightedSampleWithoutReplacement(pool, weights, take, rng);
  }

  /** Less-biased: approximate simple random sample without replacement. */
  function sampleRandom(population, n, rng) {
    const weights = population.map(() => 1);
    return weightedSampleWithoutReplacement(population, weights, n, rng);
  }

  function weightedSampleWithoutReplacement(items, weights, n, rng) {
    rng = rng || Math.random;
    const pool = items.map((item, i) => ({ item, w: weights[i] }));
    const out = [];
    const take = Math.min(n, pool.length);
    for (let k = 0; k < take; k++) {
      const total = pool.reduce((s, p) => s + p.w, 0);
      let u = rng() * total;
      let idx = 0;
      for (let i = 0; i < pool.length; i++) {
        u -= pool[i].w;
        if (u <= 0) { idx = i; break; }
      }
      out.push(pool[idx].item);
      pool.splice(idx, 1);
    }
    return out;
  }

  /**
   * Bias is not fixed by n alone when the sampling mechanism is biased.
   * Returns teaching metrics comparing population vs samples.
   */
  function biasPersistence(popPct, biasedPct, randomPct, biasedN, randomN) {
    const biasedErr = Math.abs(biasedPct - popPct);
    const randomErr = Math.abs(randomPct - popPct);
    return {
      popPct,
      biasedPct,
      randomPct,
      biasedN,
      randomN,
      biasedErr,
      randomErr,
      largerBiasedStillOff: biasedN > randomN && biasedErr > randomErr,
      message: biasedN >= randomN && biasedErr > Math.max(5, randomErr)
        ? 'A larger biased sample can still miss the population rate.'
        : 'Compare errors: sampling method matters more than size alone.'
    };
  }

  function correlateByBand(days) {
    const overall = pearson(
      days.map(d => d.ice_cream_scoops),
      days.map(d => d.safety_incidents)
    );
    const bands = {};
    for (const band of ['cool', 'mild', 'hot']) {
      const sub = days.filter(d => d.temp_band === band);
      bands[band] = {
        n: sub.length,
        r: pearson(sub.map(d => d.ice_cream_scoops), sub.map(d => d.safety_incidents)),
        meanIce: mean(sub.map(d => d.ice_cream_scoops)),
        meanInc: mean(sub.map(d => d.safety_incidents))
      };
    }
    return { overall, bands };
  }

  /** Acceptable conclusions for the correlation challenge. */
  const CORRELATION_CONCLUSIONS = {
    causes: {
      id: 'causes',
      text: 'Ice cream sales cause beach safety incidents.',
      correct: false,
      feedback: 'Correlation is not causation. Both may rise with heat and crowding.'
    },
    prevents: {
      id: 'prevents',
      text: 'Buying ice cream prevents beach incidents.',
      correct: false,
      feedback: 'The overall association is positive, not protective — and still not causal.'
    },
    third: {
      id: 'third',
      text: 'A third factor (like temperature/crowding) likely helps explain both rising together.',
      correct: true,
      feedback: 'Strong justification: stratifying by temperature weakens the link, which fits a confounding story.'
    },
    identical: {
      id: 'identical',
      text: 'Within every temperature band the correlation stays as strong as overall.',
      correct: false,
      feedback: 'Check the stratified r values — they usually drop versus the pooled association.'
    }
  };

  function gradeConclusion(id) {
    return CORRELATION_CONCLUSIONS[id] || null;
  }

  /**
   * Fictional headline combining ≥2 lesson issues (axis framing, sampling bias, correlation≠cause).
   */
  function buildHeadline(parts) {
    const templates = {
      axis: 'CHART SHOCK',
      sample: 'SURVEY PROVES',
      corr: 'ICE CREAM BLAMED'
    };
    const chosen = parts.filter(p => templates[p]);
    if (chosen.length < 2) {
      return {
        ok: false,
        headline: '',
        tip: 'Pick at least two issue tags to forge a sensational (flawed) headline.'
      };
    }
    const bits = [];
    if (chosen.includes('axis')) bits.push('Visits “soar” on truncated chart');
    if (chosen.includes('sample')) bits.push('Robotics-fair poll “represents” whole school');
    if (chosen.includes('corr')) bits.push('Scoops linked to beach danger');
    const headline = bits.join(' — ') + ' (fictional tabloid mash-up)';
    return {
      ok: true,
      headline,
      issues: chosen,
      critique: 'This headline stacks misleading framing. Good detectives ask: What is the axis? Who was sampled? What else changed?'
    };
  }

  function evaluateGraphClaim(values, yMin, yMax, claim) {
    const drama = axisDramaRatio(values, yMin, yMax);
    const answers = {
      identical_numbers: claim === 'identical_numbers',
      dramatic_real: claim === 'dramatic_real',
      different_data: claim === 'different_data'
    };
    const correct = claim === 'identical_numbers';
    return {
      correct,
      drama,
      feedback: correct
        ? 'Yes — both charts use the same visits. Axis range changes appearance, not the numbers.'
        : answers.dramatic_real
          ? 'The rise looks big when the axis is zoomed, but the underlying counts are unchanged.'
          : 'The two views are not different datasets; only the vertical scale changed.'
    };
  }

  return {
    mean,
    pearson,
    axisDramaRatio,
    sameSeries,
    sampleSummary,
    sampleBiased,
    sampleRandom,
    weightedSampleWithoutReplacement,
    biasPersistence,
    correlateByBand,
    CORRELATION_CONCLUSIONS,
    gradeConclusion,
    buildHeadline,
    evaluateGraphClaim
  };
});
