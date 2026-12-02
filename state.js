(function (root) {
  const key = "n1-reading-scores";
  function load(storage) {
    try {
      const value = JSON.parse(storage.getItem(key));
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (_) {
      return {};
    }
  }
  function save(storage, values) {
    try { storage.setItem(key, JSON.stringify(values)); } catch (_) { /* 存储不可用时仍可计算 */ }
  }
  function forGroup(group, cached, defaults) {
    if (!cached || typeof cached !== "object" || Array.isArray(cached) ||
        !Number.isSafeInteger(cached.total) || !Number.isSafeInteger(cached.correct) ||
        cached.total < 0 || cached.total > group.maxQuestions ||
        cached.correct < 0 || cached.correct > cached.total) return defaults;
    return { total: cached.total, correct: cached.correct };
  }
  const api = { load, save, forGroup };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.scoreState = api;
})(globalThis);
