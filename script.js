document.addEventListener("DOMContentLoaded", () => {
  const { scoreGroup, scoreTotal, count } = scoring;
  const totalScoreElement = document.querySelector(".total-score");
  let storage;
  try { storage = window.localStorage; } catch (_) { storage = null; }
  const saved = scoreState.load(storage);
  const values = {};

  function setBar(bar, percentage) {
    bar.style.width = `${percentage}%`;
    bar.style.backgroundColor = percentage < 40 ? "var(--warning-color)" :
      percentage < 70 ? "#ffbf69" : "var(--success-color)";
  }
  function render() {
    questionGroups.forEach((group) => {
      const item = scoreGroup(group, values[group.id].total, values[group.id].correct);
      values[group.id] = { total: item.total, correct: item.correct };
      const total = document.getElementById(`total${group.id}`);
      const correct = document.getElementById(`correct${group.id}`);
      const slider = document.querySelector(`.correct-slider[data-group="${group.id}"]`);
      total.value = item.total;
      correct.value = item.correct;
      correct.max = item.total;
      slider.max = item.total;
      slider.value = item.correct;
      document.querySelector(`#group${group.id} .correct-display`).textContent = item.correct;
      document.querySelector(`#group${group.id} .group-score`).textContent = `${item.score}/${item.maxScore}`;
      setBar(document.querySelector(`#group${group.id} .score-bar`), item.percentage);
    });
    const result = scoreTotal(questionGroups, values);
    document.getElementById("score").textContent = result.score;
    document.getElementById("totalPossibleScore").textContent = result.maxScore;
    document.getElementById("percentage").textContent = `${Math.round(result.percentage)}%`;
    setBar(document.getElementById("total-progress-bar"), result.percentage);
  }
  function update() { render(); scoreState.save(storage, values); }
  questionGroups.forEach((group) => {
    const total = document.getElementById(`total${group.id}`);
    const correct = document.getElementById(`correct${group.id}`);
    const slider = document.querySelector(`.correct-slider[data-group="${group.id}"]`);
    values[group.id] = scoreState.forGroup(group, saved[group.id],
      { total: total.value, correct: correct.value });
    total.addEventListener("change", () => {
      const value = count(total.value, group.maxQuestions);
      values[group.id] = { total: value, correct: value };
      update();
    });
    correct.addEventListener("change", () => { values[group.id].correct = correct.value; update(); });
    slider.addEventListener("input", () => { values[group.id].correct = slider.value; update(); });
  });
  document.querySelectorAll(".decrement-btn, .increment-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.getElementById(button.dataset.for);
      const max = Number(input.max);
      input.value = count(input.value, max) + (button.classList.contains("increment-btn") ? 1 : -1);
      input.dispatchEvent(new Event("change"));
    });
  });
  document.getElementById("calculateBtn").addEventListener("click", () => {
    update();
    totalScoreElement.classList.add("pulse-animation");
    setTimeout(() => totalScoreElement.classList.remove("pulse-animation"), 1000);
  });
  totalScoreElement.style.cursor = "pointer";
  totalScoreElement.title = "点击复制分数到剪贴板";
  totalScoreElement.addEventListener("click", () => {
    const text = `${document.getElementById("score").textContent}/${document.getElementById("totalPossibleScore").textContent}`;
    Promise.resolve().then(() => navigator.clipboard.writeText(text))
      .then(() => showFeedback(totalScoreElement, "已复制到剪贴板!"))
      .catch(() => showFeedback(totalScoreElement, "复制失败"));
  });
  render();
  initializeTimers(questionGroups);
});
