function showFeedback(element, message) {
  const feedback = document.createElement("div");
  feedback.className = "copy-feedback";
  feedback.textContent = message;
  Object.assign(feedback.style, { position: "absolute", backgroundColor: "rgba(0, 0, 0, 0.7)",
    color: "#fff", width: "115px", textAlign: "center", padding: "6px 10px", borderRadius: "4px",
    fontSize: "12px", zIndex: "1000", opacity: "0", transition: "opacity 0.3s", top: "100%",
    left: "50%", transform: "translateX(-50%)", marginTop: "5px" });
  element.style.position = "relative";
  element.appendChild(feedback);
  setTimeout(() => { feedback.style.opacity = "1"; }, 10);
  setTimeout(() => { feedback.style.opacity = "0"; setTimeout(() => feedback.remove(), 300); }, 2000);
  const score = document.querySelector(".total-score");
  score.classList.add("pulse-animation");
  setTimeout(() => score.classList.remove("pulse-animation"), 1000);
}

function initializeTimers(groups) {
  const timers = {};
  const pad = (number) => String(number).padStart(2, "0");
  const elapsed = (timer) => timer.elapsed + (timer.running ? Date.now() - timer.start : 0);
  function renderTimer(id) {
    const seconds = Math.floor(elapsed(timers[id]) / 1000);
    document.querySelector(`.timer[data-group="${id}"]`).textContent = `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
  }
  function renderTotal() {
    const seconds = groups.reduce((sum, group) => sum + Math.floor(elapsed(timers[group.id]) / 1000), 0);
    const hours = Math.floor(seconds / 3600);
    document.getElementById("totalTime").textContent = `${hours ? `${pad(hours)}:` : ""}${pad(Math.floor(seconds % 3600 / 60))}:${pad(seconds % 60)}`;
  }
  function reset(id) {
    const timer = timers[id];
    clearInterval(timer.interval);
    timer.running = false;
    timer.elapsed = 0;
    timer.start = 0;
    const button = document.querySelector(`.timer-btn[data-group="${id}"]`);
    button.innerHTML = '<i class="fas fa-play"></i>';
    button.classList.remove("active");
    button.closest(".timer-container").querySelector(".timer-display").classList.remove("active");
    const display = document.querySelector(`.timer[data-group="${id}"]`);
    display.classList.add("reset-animation");
    setTimeout(() => display.classList.remove("reset-animation"), 500);
    renderTimer(id);
    renderTotal();
  }
  groups.forEach(({ id }) => {
    timers[id] = { running: false, start: 0, elapsed: 0, interval: null };
    const button = document.querySelector(`.timer-btn[data-group="${id}"]`);
    button.addEventListener("click", () => {
      const timer = timers[id];
      if (timer.running) {
        timer.elapsed = elapsed(timer);
        timer.running = false;
        clearInterval(timer.interval);
      } else {
        timer.start = Date.now();
        timer.running = true;
        timer.interval = setInterval(() => renderTimer(id), 1000);
      }
      button.innerHTML = timer.running ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
      button.classList.toggle("active", timer.running);
      button.closest(".timer-container").querySelector(".timer-display").classList.toggle("active", timer.running);
      renderTimer(id);
      renderTotal();
    });
    document.querySelector(`.timer-reset-btn[data-group="${id}"]`).addEventListener("click", () => reset(id));
  });
  document.getElementById("resetTotalTime").addEventListener("click", (event) => {
    groups.forEach(({ id }) => reset(id));
    const button = event.currentTarget;
    button.classList.add("reset-animation");
    setTimeout(() => button.classList.remove("reset-animation"), 500);
    showFeedback(document.querySelector(".total-time"), "已重置所有计时器");
  });
  setInterval(renderTotal, 1000);
  renderTotal();
}
