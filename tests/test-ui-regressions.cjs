const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture(saved = null) {
  const elements = new Map();
  const get = key => {
    if (!elements.has(key)) elements.set(key, { value: '', innerHTML: '', textContent: '',
      disabled: false, style: {}, dataset: {}, events: {}, classList: { toggle() {} },
      focus() {}, setAttribute() {}, addEventListener(name, fn) { this.events[name] = fn; } });
    return elements.get(key);
  };
  const c = vm.createContext({ console, localStorage: { getItem: () => JSON.stringify(saved), setItem() {} },
    document: { readyState: 'loading', addEventListener() {}, getElementById: get,
      querySelector: get, querySelectorAll: () => [] } });
  c.window = c;
  c.scrollTo = () => {};
  for (const file of ['domain.js', 'app.js']) {
    let source = fs.readFileSync(path.join(__dirname, '../js', file), 'utf8');
    if (file === 'app.js') source = source.replace(/\}\)\(\);\s*$/, 'globalThis.api={state,load,renderNotebook,wire,checkGraph,checkSample,checkCorr};})();');
    vm.runInContext(source, c);
  }
  c.api.wire();
  c.api.state.data.series = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/graph-series.json'), 'utf8'));
  return { ...c.api, get };
}

const checks = [
  ['invalid notebook entries do not break rendering', () => {
    const f = fixture({ notebook: [null, 3, {stamp:'12:00',text:'valid'}] });
    f.load(); f.renderNotebook();
    assert.equal(f.state.notebook.length, 1);
  }],
  ['stored completion requires actual boolean true', () => {
    const f = fixture({ completed: { graph: 'false', sample: true } });
    f.load(); assert.equal(f.state.completed.graph, false); assert.equal(f.state.completed.sample, true);
  }],
  ...['graph', 'sample', 'corr'].map(key => [key + ' Next requires a valid checked activity', () => {
    const f = fixture(); f.get(key+'Next').events.click(); assert.equal(f.state.completed[key], false);
  }]),
  ...['graph', 'sample', 'corr'].map(key => [key + ' valid activity can still advance', () => {
    const f = fixture(); f.state[key].checked = true; f.state.corr.headlineOk = true;
    f.get(key+'Next').events.click(); assert.equal(f.state.completed[key], true);
  }]),
  ['graph validation clears a previous successful answer on missing context', () => {
    const f = fixture(); f.state.graph.checked = true;
    f.get('input[name="graphClaim"]:checked').value = 'axis_changes_appearance';
    f.checkGraph();
    assert.equal(f.state.graph.checked, false);
    assert.equal(f.get('graphNext').disabled, true);
  }],
  ['correct then wrong graph answer cannot complete via Next', () => {
    const f = fixture();
    f.get('yMin').value = '0'; f.get('yMax').value = '200';
    f.get('graphContext').value = 'The vertical axis changes the appearance of identical data.';
    const choice = f.get('input[name="graphClaim"]:checked');
    choice.value = 'identical_numbers'; f.checkGraph();
    assert.equal(f.get('graphNext').disabled, false);
    choice.value = 'different_data'; f.checkGraph();
    assert.equal(f.get('graphNext').disabled, true);
    f.get('graphNext').events.click(); assert.equal(f.state.completed.graph, false);
  }],
  ['wrong sampling answer disables Next after a previous success', () => {
    const f = fixture(); f.state.sample.ran = true; f.state.sample.checked = true;
    f.state.sample.last = { persist: {} };
    f.get('input[name="sampleClaim"]:checked').value = 'size_fixes';
    f.get('sampleExplain').value = 'A sufficiently long explanation for this answer.';
    f.checkSample(); assert.equal(f.get('sampleNext').disabled, true);
  }],
  ['missing correlation choice invalidates an earlier checked answer', () => {
    const f = fixture(); f.state.corr.computed = true; f.state.corr.checked = true;
    f.checkCorr(); assert.equal(f.state.corr.checked, false); assert.equal(f.get('corrNext').disabled, true);
  }]
];
let failures = 0;
for (const [name, check] of checks) {
  try { check(); console.log('PASS ' + name); }
  catch (error) { failures++; console.error('FAIL ' + name + ': ' + error.message); }
}
process.exitCode = failures ? 1 : 0;
