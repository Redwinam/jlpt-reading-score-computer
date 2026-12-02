const { test } = require('node:test');
const assert = require('node:assert/strict');
const groups = require('../config.js');
const { count, scoreGroup, scoreTotal } = require('../scoring.js');
const state = require('../state.js');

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
