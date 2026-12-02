const { test } = require('node:test');
const assert = require('node:assert/strict');
const groups = require('../config.js');
const { count, scoreGroup, scoreTotal } = require('../scoring.js');
const state = require('../state.js');
const fs = require('node:fs');
const path = require('node:path');

test('默认题量下所有答对组合及单题增量满足单调性', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const values = Object.fromEntries(groups.map(group => {
    const tag = html.match(new RegExp(`<input[^>]*id="total${group.id}"[^>]*>`))[0];
    return [group.id, { total: Number(tag.match(/value="([^"]+)"/)[1]), correct: 0 }];
  }));
  assert.deepEqual(scoreTotal(groups, values), { score: 0, maxScore: 60, percentage: 0 });
  function enumerate(index) {
    if (index < groups.length) {
      const value = values[groups[index].id];
      for (let correct = 0; correct <= value.total; correct++) {
        value.correct = correct;
        enumerate(index + 1);
      }
      return;
    }
    const before = scoreTotal(groups, values);
    assert.equal(before.maxScore, 60);
    for (const group of groups) {
      const value = values[group.id];
      if (value.correct === value.total) continue;
      value.correct++;
      const after = scoreTotal(groups, values);
      assert.ok(after.score >= before.score);
      assert.equal(after.score - before.score, group.pointsPerQuestion);
      assert.ok(after.percentage >= before.percentage);
      value.correct--;
    }
  }
  enumerate(0);
  for (const group of groups) values[group.id].correct = values[group.id].total;
  assert.deepEqual(scoreTotal(groups, values), { score: 60, maxScore: 60, percentage: 100 });
  for (const group of groups) {
    values[group.id].correct = 0;
    assert.equal(scoreTotal(groups, values).score, 60 - values[group.id].total * group.pointsPerQuestion);
    values[group.id].correct = values[group.id].total;
  }
});

test('所有允许的题量中，每题型从零分开始逐题递增', () => {
  for (const group of groups) {
    for (let total = 0; total <= group.maxQuestions; total++) {
      assert.equal(scoreGroup(group, total, 0).score, 0);
      for (let correct = 0; correct < total; correct++) {
        const before = scoreGroup(group, total, correct);
        const after = scoreGroup(group, total, correct + 1);
        assert.equal(after.score - before.score, group.pointsPerQuestion);
        assert.ok(after.percentage >= before.percentage);
      }
    }
  }
});

test('各题型的零分、满分和超限分数', () => {
  for (const group of groups) {
    assert.deepEqual(scoreGroup(group, 0, 0), { total: 0, correct: 0, score: 0, maxScore: 0, percentage: 0 });
    const full = scoreGroup(group, group.maxQuestions, group.maxQuestions);
    assert.equal(full.score, group.maxQuestions * group.pointsPerQuestion);
    assert.equal(full.score, full.maxScore);
    assert.equal(full.percentage, 100);
    assert.deepEqual(scoreGroup(group, 999, 999), full);
    assert.equal(scoreGroup(group, 3, -1).score, 0);
    assert.equal(scoreGroup(group, 3, 4).score, 3 * group.pointsPerQuestion);
    assert.equal(scoreGroup(group, -1, 3).score, 0);
  }
});

test('非法题数不产生分数', () => {
  for (const group of groups) {
    for (const value of ['', ' ', 'abc', '1x', '1.5', 1.5, Infinity, NaN, null, {}, true, Number.MAX_SAFE_INTEGER + 1]) {
      assert.equal(count(value, group.maxQuestions), 0, String(value));
      assert.equal(scoreGroup(group, value, 2).score, 0);
      assert.equal(scoreGroup(group, 2, value).score, 0);
    }
    for (let total = 0; total <= group.maxQuestions; total++) {
      for (let correct = 0; correct <= total; correct++) {
        const result = scoreGroup(group, total, correct);
        assert.equal(result.score, correct * group.pointsPerQuestion);
        assert.equal(result.maxScore, total * group.pointsPerQuestion);
        assert.equal(result.percentage, total ? correct / total * 100 : 0);
      }
    }
  }
  assert.equal(count('3', 15), 3);
  assert.equal(count(-3, 15), 0);
});

test('每个题型的损坏缓存回退到该题型默认值', () => {
  for (const group of groups) {
    const defaults = { total: '4', correct: '4' };
    for (const cached of [null, [], {}, { total: '2', correct: 1 },
      { total: -1, correct: 0 }, { total: group.maxQuestions + 1, correct: 0 },
      { total: 2, correct: -1 }, { total: 2, correct: 3 },
      { total: 2.5, correct: 1 }]) {
      assert.equal(state.forGroup(group, cached, defaults), defaults);
    }
    assert.deepEqual(state.forGroup(group, { total: 0, correct: 0 }, defaults), { total: 0, correct: 0 });
    assert.deepEqual(state.forGroup(group, { total: group.maxQuestions, correct: group.maxQuestions }, defaults),
      { total: group.maxQuestions, correct: group.maxQuestions });
  }
});

test('总分按实际满分计算，百分比在显示时统一四舍五入', () => {
  const values = Object.fromEntries(groups.map(group => [group.id, { total: 3, correct: 1 }]));
  const result = scoreTotal(groups, values);
  assert.equal(result.score, 15);
  assert.equal(result.maxScore, 45);
  assert.equal(Math.round(result.percentage), 33);
  const halfBoundary = scoreTotal([groups[0]], { 8: { total: 8, correct: 1 } });
  assert.equal(halfBoundary.percentage, 12.5);
  assert.equal(Math.round(halfBoundary.percentage), 13);
  assert.deepEqual(scoreTotal(groups, {}), { score: 0, maxScore: 0, percentage: 0 });
});

test('缓存损坏或存储不可用时回退，正常状态可保存', () => {
  for (const raw of ['{bad', 'null', '[]', '42']) {
    assert.deepEqual(state.load({ getItem: () => raw }), {});
  }
  assert.deepEqual(state.load(null), {});
  assert.doesNotThrow(() => state.save(null, {}));
  let stored;
  const storage = { setItem: (_, value) => { stored = value; }, getItem: () => stored };
  state.save(storage, { 8: { total: 4, correct: 3 } });
  assert.deepEqual(state.load(storage), { 8: { total: 4, correct: 3 } });
});
