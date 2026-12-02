(function (root) {
  // 非数字及小数题数无效；有效整数限制在允许范围内。
  function count(value, max) {
    if ((typeof value !== "string" && typeof value !== "number") ||
        (typeof value === "string" && value.trim() === "")) return 0;
    const number = Number(value);
    if (!Number.isSafeInteger(number)) return 0;
    return Math.min(max, Math.max(0, number));
  }

  function scoreGroup(group, total, correct) {
    const questions = count(total, group.maxQuestions);
    const answered = count(correct, questions);
    const score = answered * group.pointsPerQuestion;
    const maxScore = questions * group.pointsPerQuestion;
    return { total: questions, correct: answered, score, maxScore,
      percentage: questions ? answered / questions * 100 : 0 };
  }

  function scoreTotal(groups, values) {
    const totals = groups.reduce((result, group) => {
      const value = values[group.id] || {};
      const item = scoreGroup(group, value.total, value.correct);
      result.score += item.score;
      result.maxScore += item.maxScore;
      return result;
    }, { score: 0, maxScore: 0 });
    totals.percentage = totals.maxScore ? totals.score / totals.maxScore * 100 : 0;
    return totals;
  }

  const api = { count, scoreGroup, scoreTotal };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.scoring = api;
})(globalThis);
