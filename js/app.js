/**
 * Data Detective — UI orchestration, charts, notebook, localStorage.
 * Depends on DataDetectiveDomain (js/domain.js) and JSON under data/.
 */
(function () {
  'use strict';

  const D = window.DataDetectiveDomain;
  const STORAGE_KEY = 'data-detective-v1';

  const state = {
    completed: { graph: false, sample: false, corr: false },
    notebook: [],
    graph: { checked: false, contextOk: false },
    sample: { ran: false, checked: false, last: null },
    corr: { computed: false, checked: false, headlineOk: false, stats: null },
    data: {
      series: null,
      population: null,
      correlation: null
    }
  };

  function $(id) { return document.getElementById(id); }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14) >>> 0) / 4294967296);
    };
  }

  async function loadJSON(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error('Failed to load ' + path);
    return res.json();
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        completed: state.completed,
        notebook: state.notebook
      }));
    } catch (_) { /* private mode */ }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.completed) {
        for (const key of Object.keys(state.completed)) state.completed[key] = parsed.completed[key] === true;
      }
      if (Array.isArray(parsed.notebook)) state.notebook = parsed.notebook.filter(n =>
        n && typeof n.stamp === 'string' && typeof n.text === 'string').slice(-40);
    } catch (_) { /* ignore */ }
  }

  function resetAll() {
    if (!confirm('Reset all progress, notebook entries, and lab state in this browser?')) return;
    state.completed = { graph: false, sample: false, corr: false };
    state.notebook = [];
    state.graph = { checked: false, contextOk: false };
    state.sample = { ran: false, checked: false, last: null };
    state.corr = { computed: false, checked: false, headlineOk: false, stats: null };
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    // UI resets
    $('graphFeedback').hidden = true;
    $('sampleFeedback').hidden = true;
    $('corrFeedback').hidden = true;
    $('headlineOut').hidden = true;
    $('headlineFeedback').hidden = true;
    $('graphComplete').disabled = true;
    $('graphNext').disabled = true;
    $('sampleComplete').disabled = true;
    $('sampleNext').disabled = true;
    $('corrComplete').disabled = true;
    $('corrNext').disabled = true;
    qsa('input[name="graphClaim"]').forEach(r => { r.checked = false; });
    qsa('input[name="sampleClaim"]').forEach(r => { r.checked = false; });
    qsa('input[name="corrClaim"]').forEach(r => { r.checked = false; });
    qsa('.headlineTag').forEach(c => { c.checked = false; });
    $('graphContext').value = '';
    $('sampleExplain').value = '';
    resetAxis();
    renderNotebook();
    updateProgress();
    showPanel('welcome');
  }

  function addNote(text) {
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    state.notebook.push({ stamp, text });
    if (state.notebook.length > 40) state.notebook.shift();
    save();
    renderNotebook();
  }

  function renderNotebook() {
    const html = state.notebook.length
      ? '<ul>' + state.notebook.map(n => '<li><strong>' + escapeHtml(n.stamp) + '</strong> — ' + escapeHtml(n.text) + '</li>').join('') + '</ul>'
      : '<p class="notebook-empty">Notes you lock in will appear here.</p>';
    ['notebookSide', 'notebookMobile', 'notebookSummary'].forEach(id => {
      const el = $(id);
      if (el) el.innerHTML = html;
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showPanel(name) {
    if (name === 'summary' && !(state.completed.graph && state.completed.sample && state.completed.corr)) {
      const st = $('st-summary');
      if (st) st.textContent = 'Complete all 3 first';
      return;
    }
    qsa('.panel').forEach(p => {
      const on = p.id === 'panel-' + name;
      p.hidden = !on;
      p.classList.toggle('active', on);
    });
    qsa('.nav-btn').forEach(btn => {
      const on = btn.getAttribute('data-panel') === name;
      if (on) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    const main = $('main');
    if (main) main.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateProgress() {
    const n = ['graph', 'sample', 'corr'].filter(k => state.completed[k]).length;
    $('progressFill').style.width = ((n / 3) * 100) + '%';
    $('progressBar').setAttribute('aria-valuenow', String(n));
    $('progressLabel').textContent = n + ' of 3 activities complete';
    setStatus('graph', state.completed.graph);
    setStatus('sample', state.completed.sample);
    setStatus('corr', state.completed.corr);
    const sum = $('st-summary');
    if (n === 3) {
      sum.textContent = 'Ready';
      sum.className = 'status done';
    } else {
      sum.textContent = 'Locked';
      sum.className = 'status locked';
    }
    save();
  }

  function setStatus(key, done) {
    const el = $('st-' + key);
    if (!el) return;
    el.textContent = done ? 'Complete' : 'Not started';
    el.className = 'status' + (done ? ' done' : '');
  }

  /* ---------- Graph ---------- */
  function visitValues() {
    return state.data.series.series.map(r => r.visits);
  }

  function renderBars(containerId, values, labels, yMin, yMax) {
    const el = $(containerId);
    if (!el) return;
    const span = Math.max(yMax - yMin, 1);
    el.innerHTML = values.map((v, i) => {
      const h = Math.max(0, Math.min(100, ((v - yMin) / span) * 100));
      return '<div class="bar-col"><div class="bar" style="height:' + h + '%" title="' + labels[i] + ': ' + v + '"></div><span class="bar-label">' + escapeHtml(labels[i]) + '</span></div>';
    }).join('');
  }

  function renderGraphTable() {
    const tb = qs('#graphTable tbody');
    tb.innerHTML = state.data.series.series.map(r =>
      '<tr><td>' + escapeHtml(r.label) + '</td><td>' + r.visits + '</td></tr>'
    ).join('');
  }

  function syncCharts() {
    const values = visitValues();
    const labels = state.data.series.series.map(r => r.label);
    let yMin = Number($('yMin').value);
    let yMax = Number($('yMax').value);
    if (yMin >= yMax) {
      yMax = yMin + 10;
      $('yMax').value = yMax;
    }
    $('yMinLabel').textContent = 'ymin = ' + yMin;
    $('yMaxLabel').textContent = 'ymax = ' + yMax;
    $('liveYMin').textContent = String(yMin);
    $('liveYMax').textContent = String(yMax);
    renderBars('barsLive', values, labels, yMin, yMax);
    renderBars('barsRef', values, labels, 0, 200);
  }

  function resetAxis() {
    $('axisPreset').value = 'zoom';
    applyPreset('zoom');
  }

  function applyPreset(name) {
    if (name === 'zoom') {
      $('yMin').value = 140;
      $('yMax').value = 160;
    } else if (name === 'full') {
      $('yMin').value = 0;
      $('yMax').value = 200;
    }
    syncCharts();
  }

  function checkGraph() {
    state.graph.checked = false;
    state.graph.contextOk = false;
    $('graphComplete').disabled = true;
    $('graphNext').disabled = true;
    const claim = (qs('input[name="graphClaim"]:checked') || {}).value;
    const context = ($('graphContext').value || '').trim();
    const values = visitValues();
    const yMin = Number($('yMin').value);
    const yMax = Number($('yMax').value);
    const box = $('graphFeedback');
    if (!claim) {
      box.hidden = false;
      box.className = 'feedback warn';
      box.textContent = 'Select a statement about the two chart views.';
      return;
    }
    if (context.length < 24) {
      box.hidden = false;
      box.className = 'feedback warn';
      box.textContent = 'Add a short context explanation (at least a sentence about the axis).';
      return;
    }
    const result = D.evaluateGraphClaim(values, yMin, yMax, claim);
    box.hidden = false;
    box.className = 'feedback ' + (result.correct ? 'ok' : 'bad');
    box.innerHTML = '<p>' + escapeHtml(result.feedback) + '</p>';
    state.graph.checked = result.correct;
    state.graph.contextOk = result.correct;
    if (result.correct) {
      addNote('Graph: same visits; axis range changes appearance. Context noted.');
      $('graphComplete').disabled = false;
      $('graphNext').disabled = false;
    } else {
      $('graphComplete').disabled = true;
    }
  }

  /* ---------- Sampling ---------- */
  function renderPopulation() {
    const meta = state.data.population.meta;
    $('popPills').innerHTML =
      '<span class="pill">N = ' + meta.n + '</span>' +
      '<span class="pill">Robotics interest = ' + meta.overall_robotics_pct + '%</span>';
    const tb = qs('#popGradeTable tbody');
    tb.innerHTML = [9, 10, 11, 12].map(g => {
      const row = meta.by_grade[g];
      return '<tr><td>' + g + '</td><td>' + row.n + '</td><td>' + row.robotics_pct + '%</td></tr>';
    }).join('');
  }

  function gradeMixNote(summary) {
    const parts = [9, 10, 11, 12].map(g => g + ':' + Math.round(summary.byGrade[g].n));
    return parts.join(' ');
  }

  function runSampling() {
    const people = state.data.population.people;
    const popPct = state.data.population.meta.overall_robotics_pct;
    let biasedN = Math.max(20, Math.min(400, Number($('biasedN').value) || 200));
    let randomN = Math.max(20, Math.min(400, Number($('randomN').value) || 80));
    $('biasedN').value = biasedN;
    $('randomN').value = randomN;
    const rngB = mulberry32(2026);
    const rngR = mulberry32(2027);
    const biased = D.sampleBiased(people, biasedN, rngB);
    const random = D.sampleRandom(people, randomN, rngR);
    const sB = D.sampleSummary(biased);
    const sR = D.sampleSummary(random);
    const persist = D.biasPersistence(popPct, sB.robotics_pct, sR.robotics_pct, biasedN, randomN);
    state.sample.ran = true;
    state.sample.last = { sB, sR, persist, popPct };
    $('samplePills').innerHTML =
      '<span class="pill">Pop ' + popPct.toFixed(1) + '%</span>' +
      '<span class="pill">Biased ' + sB.robotics_pct.toFixed(1) + '%</span>' +
      '<span class="pill">Roster ' + sR.robotics_pct.toFixed(1) + '%</span>';
    const tb = qs('#sampleTable tbody');
    tb.innerHTML = [
      ['Population', state.data.population.meta.n, popPct.toFixed(1), '—', 'All grades'],
      ['Biased (fair booth)', sB.n, sB.robotics_pct.toFixed(1), persist.biasedErr.toFixed(1), gradeMixNote(sB)],
      ['Less-biased (roster)', sR.n, sR.robotics_pct.toFixed(1), persist.randomErr.toFixed(1), gradeMixNote(sR)]
    ].map(row => '<tr>' + row.map(c => '<td>' + escapeHtml(String(c)) + '</td>').join('') + '</tr>').join('');
    addNote('Sampling: biased n=' + biasedN + ' vs roster n=' + randomN + ' compared to pop ' + popPct + '%.');
  }

  function checkSample() {
    state.sample.checked = false;
    $('sampleComplete').disabled = true;
    $('sampleNext').disabled = true;
    const box = $('sampleFeedback');
    if (!state.sample.ran) {
      box.hidden = false;
      box.className = 'feedback warn';
      box.textContent = 'Draw & compare samples first.';
      return;
    }
    const claim = (qs('input[name="sampleClaim"]:checked') || {}).value;
    const explain = ($('sampleExplain').value || '').trim();
    if (!claim) {
      box.hidden = false;
      box.className = 'feedback warn';
      box.textContent = 'Select a takeaway about bias vs sample size.';
      return;
    }
    if (explain.length < 24) {
      box.hidden = false;
      box.className = 'feedback warn';
      box.textContent = 'Explain briefly why method can dominate size.';
      return;
    }
    const ok = claim === 'method_matters';
    const persist = state.sample.last.persist;
    box.hidden = false;
    box.className = 'feedback ' + (ok ? 'ok' : 'bad');
    if (ok) {
      box.innerHTML = '<p>Correct. ' + escapeHtml(persist.message) + ' Your biased |error| was ' +
        persist.biasedErr.toFixed(1) + ' pts vs roster ' + persist.randomErr.toFixed(1) + ' pts.</p>';
      state.sample.checked = true;
      addNote('Sampling takeaway: method can dominate size; large biased samples still miss.');
      $('sampleComplete').disabled = false;
      $('sampleNext').disabled = false;
    } else if (claim === 'size_fixes') {
      box.innerHTML = '<p>Not quite. Look at your table: the larger fair-booth sample can still sit far from the population rate.</p>';
      state.sample.checked = false;
      $('sampleComplete').disabled = true;
    } else {
      box.innerHTML = '<p>The fair booth over-represents interested students by design — it is not the whole school.</p>';
      state.sample.checked = false;
      $('sampleComplete').disabled = true;
    }
  }

  /* ---------- Correlation ---------- */
  function renderScatter() {
    const days = state.data.correlation.days;
    const xs = days.map(d => d.ice_cream_scoops);
    const ys = days.map(d => d.safety_incidents);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const plot = $('scatterPlot');
    plot.innerHTML = days.map(d => {
      const left = ((d.ice_cream_scoops - minX) / Math.max(maxX - minX, 1)) * 92 + 4;
      const bottom = ((d.safety_incidents - minY) / Math.max(maxY - minY, 1)) * 88 + 6;
      return '<span class="dot ' + d.temp_band + '" style="left:' + left + '%;bottom:' + bottom +
        '%" title="Scoops ' + d.ice_cream_scoops + ', incidents ' + d.safety_incidents +
        ', ' + d.temp_c + '°C"></span>';
    }).join('');
  }

  function computeCorr() {
    const stats = D.correlateByBand(state.data.correlation.days);
    state.corr.computed = true;
    state.corr.stats = stats;
    $('corrPills').innerHTML =
      '<span class="pill">Overall r ≈ ' + stats.overall.toFixed(2) + '</span>';
    const rows = [
      ['Overall', state.data.correlation.days.length, stats.overall,
        D.mean(state.data.correlation.days.map(d => d.ice_cream_scoops)),
        D.mean(state.data.correlation.days.map(d => d.safety_incidents))]
    ];
    for (const band of ['cool', 'mild', 'hot']) {
      const b = stats.bands[band];
      rows.push([band, b.n, b.r, b.meanIce, b.meanInc]);
    }
    qs('#corrTable tbody').innerHTML = rows.map(r =>
      '<tr><td>' + escapeHtml(String(r[0])) + '</td><td>' + r[1] + '</td><td>' +
      (Number.isFinite(r[2]) ? r[2].toFixed(2) : '—') + '</td><td>' +
      (typeof r[3] === 'number' ? r[3].toFixed(1) : r[3]) + '</td><td>' +
      (typeof r[4] === 'number' ? r[4].toFixed(1) : r[4]) + '</td></tr>'
    ).join('');
    addNote('Correlation: overall r≈' + stats.overall.toFixed(2) + '; check within-band r.');
  }

  function checkCorr() {
    state.corr.checked = false;
    maybeUnlockCorrComplete();
    const box = $('corrFeedback');
    if (!state.corr.computed) {
      box.hidden = false;
      box.className = 'feedback warn';
      box.textContent = 'Compute overall & stratified r first.';
      return;
    }
    const claim = (qs('input[name="corrClaim"]:checked') || {}).value;
    if (!claim) {
      box.hidden = false;
      box.className = 'feedback warn';
      box.textContent = 'Choose a conclusion.';
      return;
    }
    const graded = D.gradeConclusion(claim);
    box.hidden = false;
    box.className = 'feedback ' + (graded.correct ? 'ok' : 'bad');
    box.innerHTML = '<p>' + escapeHtml(graded.feedback) + '</p>';
    state.corr.checked = graded.correct;
    if (graded.correct) {
      addNote('Correlation: third-variable explanation justified after stratifying.');
      maybeUnlockCorrComplete();
    } else {
      $('corrComplete').disabled = true;
      $('corrNext').disabled = true;
    }
  }

  function buildHeadline() {
    const parts = qsa('.headlineTag:checked').map(c => c.value);
    const result = D.buildHeadline(parts);
    const out = $('headlineOut');
    const fb = $('headlineFeedback');
    fb.hidden = false;
    if (!result.ok) {
      out.hidden = true;
      fb.className = 'feedback warn';
      fb.textContent = result.tip;
      state.corr.headlineOk = false;
      maybeUnlockCorrComplete();
      return;
    }
    out.hidden = false;
    out.textContent = result.headline;
    fb.className = 'feedback ok';
    fb.innerHTML = '<p>' + escapeHtml(result.critique) + '</p>';
    state.corr.headlineOk = true;
    addNote('Headline forged stacking: ' + result.issues.join(', '));
    maybeUnlockCorrComplete();
  }

  function maybeUnlockCorrComplete() {
    const ready = state.corr.checked && state.corr.headlineOk;
    $('corrComplete').disabled = !ready;
    $('corrNext').disabled = !ready;
  }

  function markComplete(key) {
    state.completed[key] = true;
    updateProgress();
    addNote('Marked ' + key + ' complete.');
  }

  /* ---------- Wire events ---------- */
  function wire() {
    qsa('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => showPanel(btn.getAttribute('data-panel')));
    });
    $('btnResetAll').addEventListener('click', resetAll);
    const r2 = $('btnResetAll2');
    if (r2) r2.addEventListener('click', resetAll);
    $('btnStartGraph').addEventListener('click', () => showPanel('graph'));
    $('btnHowKeys').addEventListener('click', () => {
      const el = $('welcomeKeys');
      el.hidden = !el.hidden;
    });
    $('btnDataDict').addEventListener('click', () => {
      const el = $('welcomeDict');
      el.hidden = !el.hidden;
    });
    $('btnReplay').addEventListener('click', () => showPanel('welcome'));

    ['yMin', 'yMax'].forEach(id => $(id).addEventListener('input', () => {
      $('axisPreset').value = 'custom';
      syncCharts();
    }));
    $('axisPreset').addEventListener('change', e => applyPreset(e.target.value));
    $('graphHint').addEventListener('click', () => {
      const el = $('graphHintBox');
      el.hidden = false;
      el.className = 'feedback';
      el.textContent = 'Toggle Zoomed vs Full presets. Watch the bars change height while the table stays fixed — that is framing, not new data.';
    });
    $('graphReset').addEventListener('click', resetAxis);
    $('graphCheck').addEventListener('click', checkGraph);
    $('graphRetry').addEventListener('click', () => {
      state.graph.checked = false;
      $('graphFeedback').hidden = true;
      $('graphComplete').disabled = true;
      $('graphNext').disabled = true;
      qsa('input[name="graphClaim"]').forEach(r => { r.checked = false; });
    });
    $('graphComplete').addEventListener('click', () => {
      if (!state.graph.checked) return;
      markComplete('graph');
    });
    $('graphNext').addEventListener('click', () => {
      if (!state.graph.checked) return;
      if (!state.completed.graph) markComplete('graph');
      showPanel('sample');
    });

    $('sampleRun').addEventListener('click', runSampling);
    $('sampleHint').addEventListener('click', () => {
      const el = $('sampleHintBox');
      el.hidden = false;
      el.className = 'feedback';
      el.textContent = 'Try biased n=200 and roster n=80. Compare |Error| vs pop — size alone may not win.';
    });
    $('sampleReset').addEventListener('click', () => {
      state.sample = { ran: false, checked: false, last: null };
      $('samplePills').innerHTML = '';
      qs('#sampleTable tbody').innerHTML = '<tr><td colspan="5">Run a comparison to fill this table.</td></tr>';
      $('sampleFeedback').hidden = true;
      $('sampleComplete').disabled = true;
      $('sampleNext').disabled = true;
      $('sampleExplain').value = '';
      qsa('input[name="sampleClaim"]').forEach(r => { r.checked = false; });
    });
    $('sampleCheck').addEventListener('click', checkSample);
    $('sampleRetry').addEventListener('click', () => {
      state.sample.checked = false;
      $('sampleFeedback').hidden = true;
      $('sampleComplete').disabled = true;
      $('sampleNext').disabled = true;
      qsa('input[name="sampleClaim"]').forEach(r => { r.checked = false; });
    });
    $('sampleComplete').addEventListener('click', () => {
      if (!state.sample.checked) return;
      markComplete('sample');
    });
    $('sampleNext').addEventListener('click', () => {
      if (!state.sample.checked) return;
      if (!state.completed.sample) markComplete('sample');
      showPanel('corr');
    });

    $('corrCompute').addEventListener('click', computeCorr);
    $('corrHint').addEventListener('click', () => {
      const el = $('corrHintBox');
      el.hidden = false;
      el.className = 'feedback';
      el.textContent = 'Hot days cluster toward high scoops and higher incidents. Within one colour band the link often looks weaker than the pooled cloud suggests.';
    });
    $('corrCheck').addEventListener('click', checkCorr);
    $('corrRetry').addEventListener('click', () => {
      state.corr.checked = false;
      $('corrFeedback').hidden = true;
      maybeUnlockCorrComplete();
      qsa('input[name="corrClaim"]').forEach(r => { r.checked = false; });
    });
    $('headlineBuild').addEventListener('click', buildHeadline);
    $('corrComplete').addEventListener('click', () => {
      if (!(state.corr.checked && state.corr.headlineOk)) return;
      markComplete('corr');
    });
    $('corrNext').addEventListener('click', () => {
      if (!(state.corr.checked && state.corr.headlineOk)) return;
      if (!state.completed.corr) markComplete('corr');
      showPanel('summary');
    });
  }

  async function init() {
    load();
    wire();
    try {
      const [series, population, correlation] = await Promise.all([
        loadJSON('data/graph-series.json'),
        loadJSON('data/population.json'),
        loadJSON('data/correlation.json')
      ]);
      state.data.series = series;
      state.data.population = population;
      state.data.correlation = correlation;
      renderGraphTable();
      syncCharts();
      renderPopulation();
      renderScatter();
      renderNotebook();
      updateProgress();
      $('st-welcome').textContent = 'Briefing';
      $('st-welcome').className = 'status';
    } catch (err) {
      console.error(err);
      const main = $('main');
      if (main) {
        const note = document.createElement('div');
        note.className = 'feedback bad';
        note.textContent = 'Could not load synthetic datasets. Serve this folder over HTTP (not a broken path).';
        main.prepend(note);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
