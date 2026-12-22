import { createOfficialPlayer } from "./youtube.js";

const STORAGE_KEY = "juicewrldstomb-progress";

const TASKS = [
  {
    id: "flowers",
    title: "放下一束花",
    detail: "把花放在墓前。这是来过的记号。",
    action: "放下花",
  },
  {
    id: "words",
    title: "留下一句话",
    detail: "写一句你想对他说的话。只存在你自己的设备里。",
    action: "留下",
  },
  {
    id: "meaning",
    title: "读懂 999",
    detail: "999 是他把不好的东西翻过来。看完这句话，就算你记得。",
    action: "我记得",
  },
  {
    id: "silence",
    title: "静默九秒",
    detail: "在墓前停九秒。不用做别的。",
    action: "开始静默",
  },
  {
    id: "lights",
    title: "用手电找到三处微光",
    detail: "夜里，墓园边上有三处很淡的光。把手电移过去。白天它们会自己显出来。",
    action: "开始寻找",
  },
];

const gate = document.querySelector("#gate");
const intro = document.querySelector("#intro");
const tomb = document.querySelector("#tomb");
const figure = document.querySelector("#figure");
const figureBg = document.querySelector("#figure-bg");
const cup = document.querySelector("#cup");
const cupBg = document.querySelector("#cup-bg");
const nine = document.querySelector("#nine");
const fade = document.querySelector("#fade");
const haze = document.querySelector("#haze");
const water = document.querySelector("#water");
const flash = document.querySelector("#flash");
const tombArt = document.querySelector("#tomb-art");
const lampsEl = document.querySelector("#lamps");
const flowersEl = document.querySelector("#flowers");
const hint = document.querySelector("#hint");
const periodLabel = document.querySelector("#period-label");
const tasksPanel = document.querySelector("#tasks");
const taskList = document.querySelector("#task-list");
const officialPlayer = createOfficialPlayer();
const mvDock = document.querySelector("#mv-dock");

const state = {
  progress: loadProgress(),
  period: "day",
  pointer: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
  hunting: false,
  found: new Set(),
  introTimers: [],
  silenceTimer: 0,
  introStartedAt: 0,
};

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { done: [], note: "" };
  } catch {
    return { done: [], note: "" };
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
}

function currentHour() {
  const forced = new URLSearchParams(window.location.search).get("hour");
  if (forced !== null && forced !== "" && !Number.isNaN(Number(forced))) {
    return Number(forced);
  }
  return new Date().getHours();
}

function periodFromHour(hour) {
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

function periodCopy(period) {
  return {
    dawn: "当地正是清晨。天刚亮，墓园还带着一点雾。",
    day: "当地正是白天。墓园被自然光照着。",
    dusk: "当地正是黄昏。暖色还在，灯也开始有用。",
    night: "当地正是夜里。先用你的手电照着墓。点墓碑，开始任务。",
  }[period];
}

function artForPeriod() {
  const portrait = window.innerHeight > window.innerWidth;
  const base = import.meta.env.BASE_URL;
  return portrait ? `${base}assets/tomb-day-portrait.jpg` : `${base}assets/tomb-day.jpg`;
}

function resizeCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

function drawHaze(time) {
  const ctx = resizeCanvas(haze);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (let i = 0; i < 28; i += 1) {
    const x = (Math.sin(time / 1800 + i) * 0.5 + 0.5) * window.innerWidth;
    const y = (Math.cos(time / 2200 + i * 0.7) * 0.5 + 0.5) * window.innerHeight;
    const r = 80 + (i % 5) * 28;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(181, 104, 61, 0.10)");
    g.addColorStop(1, "rgba(26, 16, 12, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

const drops = Array.from({ length: 16 }, (_, i) => ({
  x: 0.68 + (i % 4) * 0.018,
  y: 0.48 + i * 0.018,
  speed: 0.001 + (i % 4) * 0.00035,
  size: 2 + (i % 3),
}));

function drawWater() {
  const ctx = resizeCanvas(water);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (!cup.classList.contains("show")) return;
  drops.forEach((drop) => {
    drop.y += drop.speed;
    if (drop.y > 0.92) drop.y = 0.46;
    ctx.fillStyle = "rgba(230, 211, 192, 0.55)";
    ctx.beginPath();
    ctx.ellipse(
      drop.x * window.innerWidth,
      drop.y * window.innerHeight,
      drop.size,
      drop.size * 1.8,
      0.3,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  });
}

function lampPositions() {
  return [
    { x: 0.28, y: 0.62 },
    { x: 0.72, y: 0.62 },
    { x: 0.34, y: 0.78 },
    { x: 0.66, y: 0.78 },
    { x: 0.5, y: 0.7 },
  ];
}

function renderLamps() {
  lampsEl.innerHTML = "";
  lampPositions().forEach((pos, index) => {
    const lamp = document.createElement("span");
    lamp.className = "lamp" + (state.progress.done.length > index ? " on" : "");
    lamp.style.left = `${pos.x * 100}%`;
    lamp.style.top = `${pos.y * 100}%`;
    lampsEl.appendChild(lamp);
  });
  flowersEl.hidden = !state.progress.done.includes("flowers");
}

function punchLight(ctx, x, y, radius, strength) {
  const glow = ctx.createRadialGradient(x, y, 8, x, y, radius);
  glow.addColorStop(0, `rgba(0,0,0,${strength})`);
  glow.addColorStop(0.45, `rgba(0,0,0,${strength * 0.55})`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlash() {
  const ctx = resizeCanvas(flash);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (state.period !== "night" && state.period !== "dusk") return;

  const lit = state.progress.done.length;
  const darkness = state.period === "night" ? Math.max(0.34, 0.78 - lit * 0.08) : Math.max(0.16, 0.42 - lit * 0.05);
  const radius = state.period === "night" ? 280 : 260;
  ctx.fillStyle = `rgba(4, 3, 2, ${darkness})`;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

  ctx.globalCompositeOperation = "destination-out";
  punchLight(ctx, state.pointer.x, state.pointer.y, radius, 1);
  lampPositions().forEach((pos, index) => {
    if (state.progress.done.length <= index) return;
    punchLight(ctx, pos.x * window.innerWidth, pos.y * window.innerHeight, 150, 0.9);
  });
  ctx.globalCompositeOperation = "source-over";

  const warm = ctx.createRadialGradient(
    state.pointer.x,
    state.pointer.y,
    10,
    state.pointer.x,
    state.pointer.y,
    radius,
  );
  warm.addColorStop(0, "rgba(255, 226, 176, 0.34)");
  warm.addColorStop(0.5, "rgba(214, 146, 78, 0.12)");
  warm.addColorStop(1, "rgba(181, 104, 61, 0)");
  ctx.fillStyle = warm;
  ctx.beginPath();
  ctx.arc(state.pointer.x, state.pointer.y, radius, 0, Math.PI * 2);
  ctx.fill();

  if (state.hunting) {
    huntSpots().forEach((spot, index) => {
      if (state.found.has(index)) return;
      const dx = state.pointer.x - spot.x * window.innerWidth;
      const dy = state.pointer.y - spot.y * window.innerHeight;
      if (Math.hypot(dx, dy) < 80) state.found.add(index);
      ctx.fillStyle = "rgba(232, 196, 140, 0.7)";
      ctx.beginPath();
      ctx.arc(spot.x * window.innerWidth, spot.y * window.innerHeight, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    if (state.found.size >= 3) completeTask("lights");
  }
}

function huntSpots() {
  return [
    { x: 0.18, y: 0.34 },
    { x: 0.82, y: 0.4 },
    { x: 0.22, y: 0.8 },
  ];
}

function renderTasks() {
  taskList.innerHTML = "";
  TASKS.forEach((task) => {
    const item = document.createElement("li");
    const done = state.progress.done.includes(task.id);
    item.className = "task" + (done ? " done" : "");
    item.innerHTML = `<h3>${task.title}${done ? " · 已完成" : ""}</h3><p>${task.detail}</p>`;
    if (task.id === "words" && !done) {
      const field = document.createElement("textarea");
      field.rows = 3;
      field.maxLength = 140;
      field.placeholder = "写下你想说的话";
      field.value = state.progress.note || "";
      item.appendChild(field);
    }
    if (!done) {
      const button = document.createElement("button");
      button.className = "task-action";
      button.type = "button";
      button.textContent = task.action;
      button.addEventListener("click", () => onTaskAction(task.id, item));
      item.appendChild(button);
    }
    taskList.appendChild(item);
  });
}

function completeTask(id) {
  if (state.progress.done.includes(id)) return;
  state.progress.done.push(id);
  saveProgress();
  renderLamps();
  renderTasks();
  hint.textContent =
    state.period === "night" || state.period === "dusk"
      ? "移动手电。点墓碑，开始任务。"
      : "点墓碑，开始任务。";
}

function onTaskAction(id, item) {
  if (id === "words") {
    const field = item.querySelector("textarea");
    const note = field.value.trim();
    if (!note) return;
    state.progress.note = note;
    completeTask(id);
    return;
  }
  if (id === "silence") {
    hint.textContent = "静默中…";
    window.clearTimeout(state.silenceTimer);
    state.silenceTimer = window.setTimeout(() => completeTask("silence"), 9000);
    return;
  }
  if (id === "lights") {
    state.hunting = true;
    tasksPanel.classList.add("hidden");
    hint.textContent = "移动手电，找到三处微光。";
    if (state.period === "day" || state.period === "dawn") {
      completeTask("lights");
    }
    return;
  }
  completeTask(id);
}

function showTomb() {
  intro.classList.add("hidden");
  fade.classList.remove("on");
  tomb.classList.remove("hidden");
  state.period = periodFromHour(currentHour());
  const portrait = window.innerHeight > window.innerWidth;
  tomb.className = `tomb ${state.period}${portrait ? " portrait" : ""}`;
  tombArt.src = artForPeriod();
  periodLabel.textContent = periodCopy(state.period);
  hint.textContent =
    state.period === "night" || state.period === "dusk"
      ? "移动手电。点墓碑，开始任务。"
      : "点墓碑，开始任务。";
  renderLamps();
  renderTasks();
}

function figureTransform(scale, sway) {
  const lift = window.innerWidth <= 720 ? -16 : 0;
  return `translateY(${lift}%) rotate(${sway}deg) scale(${scale})`;
}

function clearIntroTimers() {
  state.introTimers.forEach((id) => window.clearTimeout(id));
  state.introTimers = [];
}

function later(ms, fn) {
  state.introTimers.push(window.setTimeout(fn, ms));
}

function playIntro() {
  gate.classList.add("hidden");
  intro.classList.remove("hidden");
  intro.setAttribute("aria-hidden", "false");
  figure.classList.add("show");
  figureBg.classList.add("show");
  figure.style.transform = figureTransform(1, 0);
  state.introStartedAt = performance.now();

  later(3200, () => {
    cup.classList.add("show");
    cupBg.classList.add("show");
    figure.style.opacity = "0";
    figureBg.style.opacity = "0";
  });
  later(7600, () => {
    cup.style.transform = "scale(1.85)";
  });
  later(11800, () => {
    cup.classList.remove("show");
    cupBg.classList.remove("show");
    figure.classList.remove("show");
    figureBg.classList.remove("show");
    nine.style.transition = "opacity 1.2s ease, transform 2.6s ease";
    nine.style.opacity = "1";
    nine.style.transform = "scale(1)";
  });
  later(14200, () => {
    nine.style.fontSize = window.innerWidth <= 720 ? "92vh" : "118vh";
    nine.style.transform = "scale(1)";
  });
  later(16400, () => {
    fade.classList.add("on");
  });
  later(18000, showTomb);
}

function loop(time) {
  if (!intro.classList.contains("hidden")) {
    drawHaze(time);
    drawWater();
    if (figure.classList.contains("show")) {
      const elapsed = time - state.introStartedAt;
      const sway = Math.sin(elapsed / 1400) * 1.4;
      const zoom = 1.02 + Math.min(Math.max(elapsed, 0), 7000) / 7000 * 0.06;
      figure.style.transform = figureTransform(Math.min(zoom, 1.04), sway);
    }
  }
  if (!tomb.classList.contains("hidden")) drawFlash();
  requestAnimationFrame(loop);
}

document.querySelector("#enter").addEventListener("click", () => {
  mvDock.classList.remove("hidden");
  officialPlayer.play();
  playIntro();
});

document.querySelector("#skip").addEventListener("click", () => {
  clearIntroTimers();
  fade.classList.add("on");
  window.setTimeout(showTomb, 700);
});

document.querySelector("#tomb-hit").addEventListener("click", () => {
  tasksPanel.classList.remove("hidden");
  tomb.classList.add("tasks-open");
  renderTasks();
});

document.querySelector("#close-tasks").addEventListener("click", () => {
  tasksPanel.classList.add("hidden");
  tomb.classList.remove("tasks-open");
});

window.addEventListener("pointermove", (event) => {
  state.pointer.x = event.clientX;
  state.pointer.y = event.clientY;
});

window.addEventListener("resize", () => {
  if (!tomb.classList.contains("hidden")) {
    const portrait = window.innerHeight > window.innerWidth;
    tomb.classList.toggle("portrait", portrait);
    tombArt.src = artForPeriod();
  }
});

requestAnimationFrame(loop);
