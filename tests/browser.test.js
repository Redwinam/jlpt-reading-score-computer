const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

test('页面按脚本顺序加载，并同步输入、滑块、分数和缓存', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const elements = new Map();
  const element = (key) => {
    if (!elements.has(key)) elements.set(key, {
      value: '', max: '', textContent: '', style: {}, dataset: {},
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
      addEventListener(type, fn) { this[type] = fn; },
      dispatchEvent(event) { this[event.type]?.(event); },
      closest() { return { querySelector: () => element('timer-display') }; },
      appendChild() {},
    });
    return elements.get(key);
  };
  for (const id of [8, 9, 10, 11, 12, 13]) {
    for (const prefix of ['total', 'correct']) {
      const tag = html.match(new RegExp(`<input[^>]*id="${prefix}${id}"[^>]*>`))[0];
      const input = element(`${prefix}${id}`);
      input.value = tag.match(/value="([^"]+)"/)[1];
      input.max = tag.match(/max="([^"]+)"/)[1];
    }
  }
  let saved = JSON.stringify({ 8: { total: -1, correct: 0 }, 9: { total: 3, correct: 2 } });
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  const document = {
    addEventListener(type, fn) { if (type === 'DOMContentLoaded') this.ready = fn; },
    getElementById: element,
    querySelector: element,
    querySelectorAll: () => [],
    createElement: () => element('created'),
  };
  const context = vm.createContext({ document, window: { localStorage: storage },
    navigator: {}, Event: class { constructor(type) { this.type = type; } },
    setInterval() {}, clearInterval() {}, setTimeout() {}, Date, Promise });
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(match => match[1]);
  assert.deepEqual(scripts, ['config.js', 'scoring.js', 'state.js', 'timers.js', 'script.js']);
  for (const script of scripts) vm.runInContext(fs.readFileSync(path.join(root, script), 'utf8'), context);
  document.ready();
  assert.equal(element('total8').value, 4);
  assert.equal(element('correct8').value, 4);
  assert.equal(element('total9').value, 3);
  assert.equal(element('correct9').value, 2);
  element('total8').value = '99';
  element('total8').change();
  assert.equal(element('total8').value, 15);
  assert.equal(element('correct8').value, 15);
  element('correct8').value = '-2';
  element('correct8').change();
  assert.equal(element('correct8').value, 0);
  const slider = element('.correct-slider[data-group="8"]');
  slider.value = '5';
  slider.input();
  assert.equal(element('correct8').value, 5);
  assert.equal(element('#group8 .group-score').textContent, '10/30');
  assert.deepEqual(JSON.parse(saved)['8'], { total: 15, correct: 5 });
  document.ready();
  assert.equal(element('total8').value, 15);
  assert.equal(element('correct8').value, 5);
  assert.equal(element('correct9').value, 2);
  element('total8').value = '-5';
  element('total8').change();
  assert.equal(element('total8').value, 0);
  assert.equal(element('correct8').value, 0);
  element('total8').value = '2.5';
  element('total8').change();
  assert.equal(element('total8').value, 0);
  assert.deepEqual(JSON.parse(saved)['8'], { total: 0, correct: 0 });
});
