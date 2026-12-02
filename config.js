// 普通脚本可直接从 file:// 加载；Node 测试复用同一份配置。
(function (root) {
  const groups = [
    { id: 8, pointsPerQuestion: 2, maxQuestions: 15 },
    { id: 9, pointsPerQuestion: 2, maxQuestions: 15 },
    { id: 10, pointsPerQuestion: 3, maxQuestions: 10 },
    { id: 11, pointsPerQuestion: 3, maxQuestions: 10 },
    { id: 12, pointsPerQuestion: 3, maxQuestions: 10 },
    { id: 13, pointsPerQuestion: 2, maxQuestions: 10 },
  ];
  if (typeof module !== "undefined" && module.exports) module.exports = groups;
  else root.questionGroups = groups;
})(globalThis);
