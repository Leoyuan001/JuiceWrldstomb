import { createSoundscape } from "./audio.js";
import { renderVigilPass } from "./pass.js";
import { LANGS, STRINGS, detectLang, saveLang, t, relicText } from "./i18n.js";

const BASE = import.meta.env.BASE_URL;
const STORE = {
  lit: "juicewrldstomb-v3-lit",
  // fresh keys for the production counter namespace, so earlier test visits don't block a real count
  counted: "juicewrldstomb-v3p-counted",
  number: "juicewrldstomb-v3p-number",
  global: "juicewrldstomb-v3p-global",
  localSeq: "juicewrldstomb-v3p-local-seq",
  track: "juicewrldstomb-v3-track",
  muted: "juicewrldstomb-v3-muted",
  volume: "juicewrldstomb-v3-volume",
};
// Free, CORS-enabled counter (counterapi.dev v1 was retired with HTTP 410 and v2 needs an API key).
const COUNTER = {
  get: "https://abacus.jasoncameron.dev/get/juicewrldstomb-999-v3/vigil-lights",
  hit: "https://abacus.jasoncameron.dev/hit/juicewrldstomb-999-v3/vigil-lights",
};

const RELICS = [
  {
    id: "tape",
    name: "蓝车磁带",
    album: "Goodbye & Good Riddance · 2018",
    short: "蓝车磁带",
    color: "#7d7bff",
    glow: "rgba(112, 104, 255, 0.62)",
    hold: true,
    ritual: "按住，把磁带推进去",
    quoteZh: "蓝色的磁带，装着他最早被全世界听见的声音。",
    quoteEn: "Goodbye & Good Riddance — the blue tape that started it all.",
    pos: { land: [0.14, 0.8], port: [0.15, 0.73] },
    glowAt: { land: [0.2, 0.74], port: [0.22, 0.78] },
  },
  {
    id: "disc",
    name: "PS1 光盘",
    album: "Death Race for Love · 2019",
    short: "PS1 光盘",
    color: "#f0a24e",
    glow: "rgba(240, 146, 58, 0.62)",
    hold: true,
    ritual: "按住，让光盘转起来",
    quoteZh: "光盘缓缓转起来，像一场关于爱的比赛。",
    quoteEn: "Death Race for Love — keep racing, keep loving.",
    pos: { land: [0.85, 0.77], port: [0.85, 0.71] },
    glowAt: { land: [0.8, 0.72], port: [0.78, 0.72] },
  },
  {
    id: "mic",
    name: "录音棚复古麦",
    album: "1-Hour Freestyle",
    short: "复古麦",
    color: "#d9453f",
    glow: "rgba(196, 40, 52, 0.6)",
    hold: true,
    ritual: "按住，打开麦克风",
    quoteZh: "录音棚的灯亮了，一个小时的即兴，从不间断。",
    quoteEn: "1-Hour Freestyle — one hour, no stopping.",
    pos: { land: [0.69, 0.7], port: [0.72, 0.64] },
    glowAt: { land: [0.66, 0.66], port: [0.7, 0.82] },
  },
  {
    id: "pendant",
    name: "999 银吊坠",
    album: "666 → 999",
    short: "999 吊坠",
    color: "#c79bea",
    glow: "rgba(176, 120, 230, 0.62)",
    hold: false,
    ritual: "点一下，把 666 翻成 999",
    quoteZh: "把不好的事，翻过来，变成积极的事。",
    quoteEn: "Turning whatever bad into something positive.",
    pos: { land: [0.31, 0.71], port: [0.28, 0.64] },
    glowAt: { land: [0.34, 0.68], port: [0.3, 0.82] },
  },
  {
    id: "candle",
    name: "守夜白蜡烛",
    album: "Legends Never Die · 2020",
    short: "白蜡烛",
    color: "#f3c56b",
    glow: "rgba(243, 190, 96, 0.72)",
    hold: true,
    ritual: "按住，点燃蜡烛",
    quoteZh: "传奇永不逝去。",
    quoteEn: "Legends Never Die.",
    pos: { land: [0.585, 0.85], port: [0.5, 0.755] },
    glowAt: { land: [0.55, 0.76], port: [0.6, 0.78] },
  },
];

const $ = (s) => document.querySelector(s);
const tomb = $("#tomb");
const tombArt = $("#tomb-art");
const glows = $("#glows");
const flash = $("#flash");
const fx = $("#fx");
const relicsEl = $("#relics");
const gate = $("#gate");
const hint = $("#hint");
const whisper = $("#whisper");
const progressText = $("#progress-text");
const orbRow = $("#orb-row");
const passBtn = $("#pass-btn");
const globalCount = $("#global-count");
const periodSwitch = $("#period-switch");
const periodSwitchLabel = $("#period-switch-label");
const audioToggle = $("#audio-toggle");
const volumeEl = $("#volume");
const radioPop = $("#radio-pop");
const radioBtn = $("#radio-btn");
const filmModal = $("#film-modal");
const filmVideo = $("#film-video");
const passModal = $("#pass-modal");
const passImg = $("#pass-img");
const passDownload = $("#pass-download");
const mp3Input = $("#mp3-input");
const mp3Play = $("#mp3-play");
const mp3Name = $("#mp3-name");
const mp3Seek = $("#mp3-seek");

let lang = detectLang();
let globalLoaded = false;

const sound = createSoundscape();
const localAudio = new Audio();
localAudio.preload = "auto";

function lsGet(k, fallback = null) {
  try {
    const v = localStorage.getItem(k);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch {}
}

const state = {
  entered: false,
  lit: new Set(JSON.parse(lsGet(STORE.lit, "[]")) || []),
  period: "night",
  override: null,
  pointer: { x: window.innerWidth / 2, y: window.innerHeight * 0.55 },
  pointerSmooth: { x: window.innerWidth / 2, y: window.innerHeight * 0.55 },
  hasPointer: false,
  finale: false,
  finaleStart: 0,
  muted: lsGet(STORE.muted, "0") === "1",
  volume: Number(lsGet(STORE.volume, "70")) / 100,
  number: Number(lsGet(STORE.number, "0")) || 0,
  global: Number(lsGet(STORE.global, "0")) || 0,
  globalOnline: false,
  holdTarget: null,
  holdStart: 0,
};

const isPortrait = () => window.innerHeight > window.innerWidth;
const darkPeriod = () => state.period === "night" || state.period === "dusk";

function currentHour() {
  const forced = new URLSearchParams(window.location.search).get("hour");
  if (forced !== null && forced !== "" && !Number.isNaN(Number(forced))) return Number(forced);
  return new Date().getHours();
}
function periodFromHour(hour) {
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

function artForPeriod() {
  const p = isPortrait() ? "-portrait" : "";
  if (state.period === "night") return BASE + "assets/tomb-night" + p + ".jpg";
  if (state.period === "dusk") return BASE + "assets/tomb-dusk" + (isPortrait() ? "" : "-wide") + ".jpg";
  return BASE + "assets/tomb-day" + p + ".jpg";
}

function relicPos(r) {
  const [x, y] = isPortrait() ? r.pos.port : r.pos.land;
  return { x: x * window.innerWidth, y: y * window.innerHeight };
}
function glowPos(r) {
  const [x, y] = isPortrait() ? r.glowAt.port : r.glowAt.land;
  return { x: x * 100, y: y * 100 };
}

/* ---------------- relic artwork ---------------- */
function relicSVG(r) {
  switch (r.id) {
    case "tape":
      return '<svg viewBox="0 0 64 44" aria-hidden="true">' +
        '<defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c55c9"/><stop offset="1" stop-color="#1d2a78"/></linearGradient></defs>' +
        '<rect x="2" y="2" width="60" height="40" rx="4" fill="url(#tg)" stroke="#9fb0ff" stroke-width="1.4"/>' +
        '<rect x="8" y="7" width="48" height="17" rx="2" fill="#e8ecff" opacity="0.92"/>' +
        '<text x="32" y="19.5" font-size="8.5" text-anchor="middle" fill="#26327f" font-family="serif" font-style="italic">Juice WRLD</text>' +
        '<circle cx="22" cy="32" r="5" fill="#0f153d" stroke="#8d9bf0" stroke-width="1"/>' +
        '<circle cx="42" cy="32" r="5" fill="#0f153d" stroke="#8d9bf0" stroke-width="1"/>' +
        '<path d="M27 32h10" stroke="#8d9bf0" stroke-width="1.2"/>' +
        '<path d="M16 40l3-5h26l3 5" fill="none" stroke="#8d9bf0" stroke-width="1"/>' +
        '</svg>';
    case "disc":
      return '<svg viewBox="0 0 52 52" aria-hidden="true">' +
        '<defs><radialGradient id="dg" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#f4f1ff"/><stop offset="0.35" stop-color="#b9c6e8"/><stop offset="0.6" stop-color="#e9d7f2"/><stop offset="0.8" stop-color="#a7d8d0"/><stop offset="1" stop-color="#8f9cc4"/></radialGradient></defs>' +
        '<g class="disc-rotor">' +
        '<circle cx="26" cy="26" r="24" fill="url(#dg)" stroke="#dfe4f5" stroke-width="1"/>' +
        '<circle cx="26" cy="26" r="15" fill="none" stroke="#2b2f3a" stroke-width="0.6" opacity="0.35"/>' +
        '<circle cx="26" cy="26" r="8" fill="#c9ccd6" stroke="#7d8294" stroke-width="0.8"/>' +
        '<circle cx="26" cy="26" r="4.2" fill="#15161c"/>' +
        '<path d="M26 4a22 22 0 0 1 19 11" fill="none" stroke="#fff" stroke-width="1.6" opacity="0.55" stroke-linecap="round"/>' +
        '</g></svg>';
    case "mic":
      return '<svg viewBox="0 0 40 64" aria-hidden="true">' +
        '<defs><linearGradient id="mg" x1="0" x2="1"><stop offset="0" stop-color="#6d6a66"/><stop offset="0.5" stop-color="#d8d2c6"/><stop offset="1" stop-color="#5e5a55"/></linearGradient></defs>' +
        '<rect x="9" y="2" width="22" height="30" rx="11" fill="url(#mg)" stroke="#3a3530" stroke-width="1"/>' +
        '<path d="M12 10h16M12 15h16M12 20h16M12 25h16M20 4v26" stroke="#3b3631" stroke-width="0.8" opacity="0.7"/>' +
        '<path d="M5 24a15 15 0 0 0 30 0" fill="none" stroke="#b9b1a4" stroke-width="2.2"/>' +
        '<rect x="18" y="39" width="4" height="20" fill="url(#mg)"/>' +
        '<rect x="10" y="58" width="20" height="4" rx="1.5" fill="#8b847a"/>' +
        '<circle class="mic-led" cx="20" cy="36" r="2" fill="#5a1a1a"/>' +
        '</svg>';
    case "pendant":
      return '<svg viewBox="0 0 44 64" aria-hidden="true">' +
        '<defs><linearGradient id="pg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f2f2f4"/><stop offset="0.5" stop-color="#b9bcc4"/><stop offset="1" stop-color="#e6e7ea"/></linearGradient></defs>' +
        '<path d="M8 0c4 8 8 10 14 12 6-2 10-4 14-12" fill="none" stroke="#c8cad1" stroke-width="1.6" stroke-dasharray="2 1.6"/>' +
        '<circle cx="22" cy="15" r="3" fill="none" stroke="#c8cad1" stroke-width="1.6"/>' +
        '<g class="pendant-flip">' +
        '<rect x="7" y="19" width="30" height="42" rx="6" fill="url(#pg)" stroke="#8b8e97" stroke-width="1.2"/>' +
        '<text class="pendant-num" x="22" y="47" font-size="17" text-anchor="middle" fill="#3a3c44" font-family="Georgia, serif" font-weight="700">666</text>' +
        '</g></svg>';
    case "candle":
      return '<svg viewBox="0 0 36 70" aria-hidden="true">' +
        '<defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0" stop-color="#cfc6b6"/><stop offset="0.45" stop-color="#fbf6ea"/><stop offset="1" stop-color="#bdb3a2"/></linearGradient>' +
        '<radialGradient id="fg" cx="50%" cy="70%" r="60%"><stop offset="0" stop-color="#fffbe6"/><stop offset="0.45" stop-color="#ffd27a"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0.2"/></radialGradient></defs>' +
        '<path class="candle-flame" d="M18 4c6 8 8 12 5 18-1.5 3-8.5 3-10 0-3-6-1-10 5-18z" fill="url(#fg)"/>' +
        '<path d="M18 22v6" stroke="#2a2420" stroke-width="1.4"/>' +
        '<rect x="7" y="28" width="22" height="40" rx="3" fill="url(#cg)" stroke="#9d9384" stroke-width="0.8"/>' +
        '<ellipse cx="18" cy="28" rx="11" ry="2.6" fill="#f4ecdd"/>' +
        '</svg>';
  }
  return "";
}

function buildRelics() {
  relicsEl.innerHTML = "";
  RELICS.forEach((r) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "relic relic-" + r.id;
    b.dataset.id = r.id;
    b.style.setProperty("--c", r.color);
    const tx = relicText(lang, r.id);
    b.setAttribute("aria-label", t(lang, "relicAria", { name: tx.name, album: r.album, ritual: tx.ritual }));
    b.innerHTML =
      '<span class="relic-halo" aria-hidden="true"></span>' +
      '<span class="relic-obj">' + relicSVG(r) + '</span>' +
      '<span class="relic-glint" aria-hidden="true"></span>' +
      '<span class="relic-lamp" aria-hidden="true"></span>' +
      '<span class="relic-tag"><b>' + tx.name + '</b><i>' + tx.ritual + '</i></span>';
    relicsEl.appendChild(b);

    const g = document.createElement("span");
    g.className = "glow glow-" + r.id;
    g.dataset.id = r.id;
    g.style.setProperty("--g", r.glow);
    glows.appendChild(g);
  });
  orbRow.innerHTML = RELICS.map((r) => '<span class="orb" data-id="' + r.id + '" style="--c:' + r.color + '"></span>').join("");
  placeRelics();
  syncLitUI();
}

function placeRelics() {
  RELICS.forEach((r) => {
    const el = relicsEl.querySelector('.relic[data-id="' + r.id + '"]');
    const p = relicPos(r);
    el.style.left = p.x + "px";
    el.style.top = p.y + "px";
    const g = glows.querySelector('.glow[data-id="' + r.id + '"]');
    const gp = glowPos(r);
    g.style.left = gp.x + "%";
    g.style.top = gp.y + "%";
  });
}

function syncLitUI() {
  RELICS.forEach((r) => {
    const on = state.lit.has(r.id);
    const el = relicsEl.querySelector('.relic[data-id="' + r.id + '"]');
    el.classList.toggle("lit", on);
    glows.querySelector('.glow[data-id="' + r.id + '"]').classList.toggle("on", on);
    orbRow.querySelector('.orb[data-id="' + r.id + '"]').classList.toggle("on", on);
    if (r.id === "pendant") {
      const num = el.querySelector(".pendant-num");
      if (num) num.textContent = on ? "999" : "666";
    }
  });
  const n = state.lit.size;
  progressText.textContent = t(lang, "progress", { n });
  tomb.classList.toggle("finale", n >= 5);
  passBtn.disabled = n < 1;
  passBtn.classList.toggle("ready", n >= 5);
  if (n >= 5 && !state.finale) {
    state.finale = true;
    state.finaleStart = performance.now();
  }
  updateHint();
}

function updateHint() {
  if (!state.entered) return;
  const n = state.lit.size;
  if (n >= 5) {
    hint.textContent = t(lang, "hintDone");
  } else if (darkPeriod()) {
    hint.textContent = t(lang, "hintNight");
  } else {
    hint.textContent = t(lang, "hintDay");
  }
}

/* ---------------- period ---------------- */
function applyPeriod() {
  const real = periodFromHour(currentHour());
  state.period = state.override || real;
  tomb.className =
    "tomb " + state.period + (isPortrait() ? " portrait" : "") + (state.lit.size >= 5 ? " finale" : "") + (state.entered ? " entered" : "");
  const src = artForPeriod();
  if (!tombArt.src.endsWith(src)) tombArt.src = src;
  const dark = darkPeriod();
  periodSwitch.setAttribute("aria-pressed", String(dark));
  periodSwitchLabel.textContent = dark ? t(lang, "toDay") : t(lang, "toNight");
  periodSwitch.classList.toggle("is-night", dark);
  sound.setMode(dark ? "night" : "day");
  placeRelics();
  updateHint();
}

periodSwitch.addEventListener("click", () => {
  state.override = darkPeriod() ? "day" : "night";
  if (relicsEl.children.length) applyPeriod();
});

/* ---------------- flashlight + particles ---------------- */
function resizeCanvas(canvas) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

function punch(ctx, x, y, radius, strength) {
  const g = ctx.createRadialGradient(x, y, 6, x, y, radius);
  g.addColorStop(0, "rgba(0,0,0," + strength + ")");
  g.addColorStop(0.5, "rgba(0,0,0," + strength * 0.62 + ")");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlash() {
  const ctx = resizeCanvas(flash);
  const W = window.innerWidth, H = window.innerHeight;
  ctx.clearRect(0, 0, W, H);
  if (!darkPeriod()) return;
  const n = state.lit.size;
  const base = state.period === "night" ? 0.66 : 0.34;
  const darkness = Math.max(state.period === "night" ? 0.36 : 0.16, base - n * 0.05 - (n >= 5 ? 0.08 : 0));
  const radius = Math.max(190, Math.min(W, H) * (state.period === "night" ? 0.36 : 0.34));
  ctx.fillStyle = "rgba(3, 3, 6, " + darkness + ")";
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "destination-out";
  punch(ctx, state.pointerSmooth.x, state.pointerSmooth.y, radius, 1);
  RELICS.forEach((r) => {
    if (!state.lit.has(r.id)) return;
    const [gx, gy] = isPortrait() ? r.glowAt.port : r.glowAt.land;
    punch(ctx, gx * W, gy * H, Math.min(W, H) * 0.26, 0.55 + (r.id === "candle" ? 0.2 : 0));
  });
  ctx.globalCompositeOperation = "source-over";
  const warm = ctx.createRadialGradient(state.pointerSmooth.x, state.pointerSmooth.y, 8, state.pointerSmooth.x, state.pointerSmooth.y, radius);
  warm.addColorStop(0, "rgba(255, 228, 184, 0.22)");
  warm.addColorStop(0.55, "rgba(214, 156, 92, 0.08)");
  warm.addColorStop(1, "rgba(181, 104, 61, 0)");
  ctx.fillStyle = warm;
  ctx.beginPath();
  ctx.arc(state.pointerSmooth.x, state.pointerSmooth.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

const particles = [];
const lanterns = [];
function spawnFirefly() {
  const litRelics = RELICS.filter((r) => state.lit.has(r.id));
  if (!litRelics.length) return;
  const r = litRelics[Math.floor(Math.random() * litRelics.length)];
  const [gx, gy] = isPortrait() ? r.glowAt.port : r.glowAt.land;
  particles.push({
    x: gx * window.innerWidth + (Math.random() - 0.5) * 220,
    y: gy * window.innerHeight + (Math.random() - 0.5) * 120,
    vx: (Math.random() - 0.5) * 0.25,
    vy: -0.12 - Math.random() * 0.25,
    life: 0,
    max: 260 + Math.random() * 220,
    size: 1.2 + Math.random() * 1.8,
    color: r.color,
    phase: Math.random() * Math.PI * 2,
  });
}
function spawnLantern() {
  const W = window.innerWidth, H = window.innerHeight;
  lanterns.push({
    x: W * (0.06 + Math.random() * 0.88),
    y: H * (0.62 + Math.random() * 0.3),
    vy: -(0.25 + Math.random() * 0.35),
    sway: Math.random() * Math.PI * 2,
    size: 16 + Math.random() * 18,
    life: 0,
    max: 900 + Math.random() * 500,
    hue: Math.random() < 0.5 ? "255, 206, 130" : "214, 176, 255",
  });
}

let lastSpawn = 0;
let lastLantern = 0;
function drawFx(now) {
  const ctx = resizeCanvas(fx);
  const W = window.innerWidth, H = window.innerHeight;
  ctx.clearRect(0, 0, W, H);
  if (now - lastSpawn > 180) {
    spawnFirefly();
    lastSpawn = now;
  }
  if (state.lit.size >= 5 && now - lastLantern > 650 && lanterns.length < 26) {
    spawnLantern();
    lastLantern = now;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life++;
    p.x += p.vx + Math.sin(p.life * 0.03 + p.phase) * 0.25;
    p.y += p.vy;
    if (p.life > p.max) {
      particles.splice(i, 1);
      continue;
    }
    const a = Math.sin((p.life / p.max) * Math.PI) * (0.45 + 0.35 * Math.sin(p.life * 0.12 + p.phase));
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 5);
    g.addColorStop(0, "rgba(255, 236, 180, " + Math.max(0, a) + ")");
    g.addColorStop(0.4, hexA(p.color, Math.max(0, a) * 0.5));
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.lit.size >= 5) {
    const stars = [[0.2, 0.2], [0.28, 0.14], [0.36, 0.21], [0.64, 0.15], [0.72, 0.22], [0.8, 0.13]];
    ctx.save();
    ctx.strokeStyle = "rgba(236, 214, 255, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    stars.forEach(([x, y], i) => (i === 0 || i === 3 ? ctx.moveTo(x * W, y * H) : ctx.lineTo(x * W, y * H)));
    ctx.stroke();
    stars.forEach(([x, y], i) => {
      const tw = 0.55 + 0.45 * Math.sin(now * 0.003 + i);
      ctx.fillStyle = "rgba(245, 232, 255, " + 0.8 * tw + ")";
      ctx.shadowColor = "rgba(214, 176, 255, 0.9)";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x * W, y * H, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
  for (let i = lanterns.length - 1; i >= 0; i--) {
    const l = lanterns[i];
    l.life++;
    l.y += l.vy;
    l.sway += 0.012;
    const x = l.x + Math.sin(l.sway) * 14;
    if (l.life > l.max || l.y < -80) {
      lanterns.splice(i, 1);
      continue;
    }
    const a = Math.min(1, l.life / 60) * Math.min(1, (l.max - l.life) / 120) * Math.min(1, (l.y + 60) / (H * 0.25));
    const s = l.size;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    const halo = ctx.createRadialGradient(x, l.y, 0, x, l.y, s * 3.2);
    halo.addColorStop(0, "rgba(" + l.hue + ", 0.42)");
    halo.addColorStop(1, "rgba(" + l.hue + ", 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, l.y, s * 3.2, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createLinearGradient(x, l.y - s, x, l.y + s);
    body.addColorStop(0, "rgba(" + l.hue + ", 0.55)");
    body.addColorStop(0.6, "rgba(255, 226, 170, 0.92)");
    body.addColorStop(1, "rgba(" + l.hue + ", 0.7)");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(x - s * 0.42, l.y - s * 0.62, s * 0.84, s * 1.24, s * 0.28);
    ctx.fill();
    ctx.fillStyle = "rgba(90, 50, 30, 0.7)";
    ctx.fillRect(x - s * 0.3, l.y - s * 0.7, s * 0.6, s * 0.1);
    ctx.fillRect(x - s * 0.3, l.y + s * 0.6, s * 0.6, s * 0.08);
    ctx.fillStyle = "rgba(120, 40, 30, 0.85)";
    ctx.font = "600 " + Math.round(s * 0.42) + "px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("999", x, l.y + s * 0.04);
    ctx.restore();
  }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return "rgba(" + ((n >> 16) & 255) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ", " + a + ")";
}

function updateRelicReveal() {
  const reveal = Math.max(170, Math.min(window.innerWidth, window.innerHeight) * 0.34);
  RELICS.forEach((r) => {
    const el = relicsEl.querySelector('.relic[data-id="' + r.id + '"]');
    const p = relicPos(r);
    const d = Math.hypot(p.x - state.pointerSmooth.x, p.y - state.pointerSmooth.y);
    let vis = 1;
    if (darkPeriod() && !state.lit.has(r.id)) {
      vis = Math.max(0.1, Math.min(1, 1 - (d - reveal * 0.25) / (reveal * 0.95)));
      if (state.period === "dusk") vis = Math.max(0.55, vis);
    }
    el.style.setProperty("--vis", vis.toFixed(3));
    el.classList.toggle("near", d < reveal * 0.55);
  });
}

/* ---------------- lighting relics ---------------- */
let whisperTimer = 0;
function showWhisper(r) {
  const tx = relicText(lang, r.id);
  whisper.innerHTML =
    '<span class="w-zh"></span><span class="w-en"></span><span class="w-src"></span>';
  whisper.querySelector(".w-zh").textContent = tx.q1;
  whisper.querySelector(".w-en").textContent = tx.q2;
  whisper.querySelector(".w-src").textContent = "— " + tx.name + " · " + r.album;
  whisper.style.setProperty("--c", r.color);
  whisper.classList.add("show");
  window.clearTimeout(whisperTimer);
  whisperTimer = window.setTimeout(() => whisper.classList.remove("show"), 5200);
}

function lightRelic(id) {
  if (state.lit.has(id)) return;
  const r = RELICS.find((x) => x.id === id);
  const first = state.lit.size === 0;
  state.lit.add(id);
  lsSet(STORE.lit, JSON.stringify([...state.lit]));
  const el = relicsEl.querySelector('.relic[data-id="' + id + '"]');
  el.classList.add("igniting");
  window.setTimeout(() => el.classList.remove("igniting"), 1600);
  if (id === "pendant") el.classList.add("flipped");
  syncLitUI();
  showWhisper(r);
  sound.chime(RELICS.indexOf(r));
  if (first) registerKeeper();
  if (state.lit.size >= 5) {
    sound.finale();
    window.setTimeout(() => {
      whisper.innerHTML = '<span class="w-zh"></span><span class="w-en"></span>';
      whisper.querySelector(".w-zh").textContent = t(lang, "finaleZh");
      whisper.querySelector(".w-en").textContent = t(lang, "finaleEn");
      whisper.classList.add("show");
      window.clearTimeout(whisperTimer);
      whisperTimer = window.setTimeout(() => whisper.classList.remove("show"), 6000);
    }, 5400);
  }
}

const HOLD_MS = 850;
function beginHold(el) {
  const id = el.dataset.id;
  if (state.lit.has(id) || !state.entered) return;
  if (id === "pendant") {
    el.classList.add("flipping");
    window.setTimeout(() => lightRelic(id), 650);
    return;
  }
  state.holdTarget = el;
  state.holdStart = performance.now();
  el.classList.add("holding");
}
function endHold(el, cancelled = false) {
  if (!state.holdTarget || state.holdTarget !== el) return;
  state.holdTarget = null;
  el.classList.remove("holding");
  el.style.setProperty("--hold", 0);
  if (cancelled) return;
  // a tap counts as a click; holding completes the same ritual
  completeRitual(el);
}
function completeRitual(el) {
  const id = el.dataset.id;
  if (state.lit.has(id) || el.classList.contains("ritual")) return;
  el.classList.add("ritual");
  window.setTimeout(() => {
    el.classList.remove("ritual");
    lightRelic(id);
  }, 700);
}

relicsEl.addEventListener("pointerdown", (e) => {
  const el = e.target.closest(".relic");
  if (!el) return;
  beginHold(el);
});
window.addEventListener("pointerup", () => {
  if (state.holdTarget) endHold(state.holdTarget);
});
window.addEventListener("pointercancel", () => {
  if (state.holdTarget) endHold(state.holdTarget, true);
});
relicsEl.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const el = e.target.closest(".relic");
  if (!el) return;
  e.preventDefault();
  if (el.dataset.id === "pendant") {
    if (!state.lit.has("pendant")) {
      el.classList.add("flipping");
      window.setTimeout(() => lightRelic("pendant"), 650);
    }
  } else completeRitual(el);
});

function drawHolds(now) {
  if (!state.holdTarget) return;
  const p = Math.min(1, (now - state.holdStart) / HOLD_MS);
  state.holdTarget.style.setProperty("--hold", p.toFixed(3));
  if (p >= 1) {
    const el = state.holdTarget;
    state.holdTarget = null;
    el.classList.remove("holding");
    el.style.setProperty("--hold", 0);
    completeRitual(el);
  }
}

/* ---------------- global counter ---------------- */
async function counterFetch(url) {
  const ctl = new AbortController();
  const t = window.setTimeout(() => ctl.abort(), 6000);
  try {
    const res = await fetch(url, { signal: ctl.signal, cache: "no-store" });
    if (res.status === 404) return { missing: true };
    if (!res.ok) throw new Error("bad status");
    const data = await res.json();
    const v = Number(data.value);
    if (!Number.isFinite(v)) throw new Error("bad value");
    return { value: v };
  } finally {
    window.clearTimeout(t);
  }
}

function renderGlobal() {
  const v = state.global;
  if (Number.isFinite(v) && v > 0) {
    globalCount.textContent = v === 1 && STRINGS[lang] && STRINGS[lang].globalOne ? t(lang, "globalOne") : t(lang, "globalN", { n: v.toLocaleString("en-US") });
  } else {
    globalCount.textContent = t(lang, "globalZero");
  }
}

async function loadGlobal() {
  try {
    const r = await counterFetch(COUNTER.get);
    state.global = r.missing ? 0 : r.value;
    state.globalOnline = true;
    lsSet(STORE.global, String(state.global));
  } catch {
    state.globalOnline = false;
  }
  globalLoaded = true;
  renderGlobal();
}

async function registerKeeper() {
  if (lsGet(STORE.counted) === "1" && state.number) return;
  let number = 0;
  try {
    const r = await counterFetch(COUNTER.hit);
    if (r.value) {
      number = r.value;
      state.global = r.value;
      state.globalOnline = true;
      lsSet(STORE.global, String(r.value));
    }
  } catch {
    state.globalOnline = false;
  }
  if (!number) {
    // offline fallback: continue from the last known global count, locally
    const seq = Number(lsGet(STORE.localSeq, "0")) || 0;
    number = Math.max(state.global, 0) + seq + 1;
    lsSet(STORE.localSeq, String(seq + 1));
    state.global = number;
    lsSet(STORE.global, String(number));
  }
  state.number = number;
  lsSet(STORE.number, String(number));
  lsSet(STORE.counted, "1");
  renderGlobal();
}

/* ---------------- audio controls ---------------- */
const beatToggle = $("#beat-toggle");
const trackButtons = [...document.querySelectorAll(".track")];
let trackChoice = lsGet(STORE.track, "beat");
if (!["beat", "rain", "local"].includes(trackChoice)) trackChoice = "beat";
let beatPlaying = true;

function localHasFile() {
  return !!localAudio.src;
}
function localIsPlaying() {
  return localHasFile() && !localAudio.paused && !localAudio.ended;
}

function applyAudioUI() {
  audioToggle.setAttribute("aria-pressed", String(!state.muted));
  audioToggle.classList.toggle("muted", state.muted);
  audioToggle.setAttribute("aria-label", state.muted ? t(lang, "unmute") : t(lang, "mute"));
  volumeEl.value = String(Math.round(state.volume * 100));
  volumeEl.style.setProperty("--p", Math.round(state.volume * 100) + "%");

  const labelKey = trackChoice === "rain" ? "trackRain" : trackChoice === "local" ? "trackLocal" : "beatLabel";
  const label = t(lang, labelKey);
  document.querySelector(".beat-label").textContent = label;
  const active = trackChoice === "local" ? localIsPlaying() : beatPlaying;
  beatToggle.classList.toggle("paused", !active);
  beatToggle.setAttribute("aria-pressed", String(active));
  const verb = active ? (trackChoice === "local" ? "mp3Pause" : "beatPause") : trackChoice === "local" ? "mp3Play" : "beatPlay";
  const aria = trackChoice === "beat" ? t(lang, verb) : t(lang, verb) + " · " + label;
  beatToggle.setAttribute("aria-label", aria);
  beatToggle.title = aria;

  trackButtons.forEach((b) => {
    const on = b.dataset.track === trackChoice;
    b.setAttribute("aria-checked", String(on));
    b.classList.toggle("active", on);
    const sounding = on && (b.dataset.track === "local" ? localIsPlaying() : beatPlaying);
    b.classList.toggle("sounding", sounding);
  });
  mp3Play.textContent = localIsPlaying() ? "❚❚" : "▶";
  mp3Play.setAttribute("aria-label", localIsPlaying() ? t(lang, "mp3Pause") : t(lang, "mp3Play"));
}

function setTrackChoice(next, { startLocal = false } = {}) {
  trackChoice = next;
  lsSet(STORE.track, next);
  if (next === "local") {
    sound.setPlaying(false);
    beatPlaying = false;
    if (startLocal && localHasFile() && localAudio.paused) localAudio.play().catch(() => {});
  } else {
    if (!localAudio.paused) localAudio.pause();
    sound.setTrack(next);
    beatPlaying = true;
    sound.setPlaying(true);
    if (state.entered) sound.start();
  }
  applyAudioUI();
}

beatToggle.addEventListener("click", () => {
  if (trackChoice === "local") {
    if (!localHasFile()) {
      mp3Input.click();
      return;
    }
    if (localAudio.paused) localAudio.play().catch(() => {});
    else localAudio.pause();
    return;
  }
  beatPlaying = !beatPlaying;
  sound.setPlaying(beatPlaying);
  if (beatPlaying && state.entered) sound.start();
  applyAudioUI();
});

trackButtons.forEach((b) => {
  b.addEventListener("click", () => {
    const next = b.dataset.track;
    if (next === "local" && !localHasFile()) {
      mp3Input.click();
      return;
    }
    if (next === trackChoice && next !== "local") {
      // tapping the active built-in track toggles play/pause
      beatPlaying = !beatPlaying;
      sound.setPlaying(beatPlaying);
      applyAudioUI();
      return;
    }
    setTrackChoice(next, { startLocal: true });
  });
});

audioToggle.addEventListener("click", () => {
  state.muted = !state.muted;
  lsSet(STORE.muted, state.muted ? "1" : "0");
  sound.setMuted(state.muted);
  localAudio.muted = state.muted;
  applyAudioUI();
});
volumeEl.addEventListener("input", () => {
  state.volume = Number(volumeEl.value) / 100;
  lsSet(STORE.volume, String(Math.round(state.volume * 100)));
  if (state.muted && state.volume > 0) {
    state.muted = false;
    lsSet(STORE.muted, "0");
    sound.setMuted(false);
    localAudio.muted = false;
  }
  sound.setVolume(state.volume);
  localAudio.volume = state.volume;
  applyAudioUI();
});

/* ---------------- film modal ---------------- */
function openFilm() {
  closeRadio();
  filmModal.classList.remove("hidden");
  filmVideo.muted = false;
  filmVideo.volume = 1;
  try {
    filmVideo.currentTime = 0;
  } catch {}
  const p = filmVideo.play();
  if (p && p.catch) {
    p.catch(() => {
      filmVideo.muted = true;
      filmVideo.play().catch(() => {});
    });
  }
  if (!localAudio.paused) localAudio.pause();
  applyAudioUI();
}
function closeFilm() {
  if (filmModal.classList.contains("hidden")) return;
  filmVideo.pause();
  filmModal.classList.add("hidden");
  applyAudioUI();
}
$("#film-pill").addEventListener("click", openFilm);
$("#projector").addEventListener("click", openFilm);
$("#film-close").addEventListener("click", closeFilm);

/* ---------------- radio ---------------- */
function openRadio() {
  radioPop.classList.remove("hidden");
  radioBtn.setAttribute("aria-expanded", "true");
}
function closeRadio() {
  radioPop.classList.add("hidden");
  radioBtn.setAttribute("aria-expanded", "false");
}
radioBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  radioPop.classList.contains("hidden") ? openRadio() : closeRadio();
});
$("#radio-prop").addEventListener("click", (e) => {
  e.stopPropagation();
  radioPop.classList.contains("hidden") ? openRadio() : closeRadio();
});
$("#radio-close").addEventListener("click", closeRadio);
document.addEventListener("pointerdown", (e) => {
  if (radioPop.classList.contains("hidden")) return;
  if (radioPop.contains(e.target) || radioBtn.contains(e.target) || e.target.closest("#radio-prop")) return;
  closeRadio();
});

let mp3Url = "";
let mp3FileName = "";
mp3Input.addEventListener("change", () => {
  const f = mp3Input.files && mp3Input.files[0];
  if (!f) return;
  if (mp3Url) URL.revokeObjectURL(mp3Url);
  mp3Url = URL.createObjectURL(f);
  localAudio.src = mp3Url;
  localAudio.volume = state.volume;
  localAudio.muted = state.muted;
  mp3FileName = f.name;
  mp3Name.textContent = f.name;
  mp3Play.disabled = false;
  mp3Seek.disabled = false;
  setTrackChoice("local", { startLocal: true });
});
mp3Play.addEventListener("click", () => {
  if (!localAudio.src) return;
  if (localAudio.paused) {
    if (trackChoice !== "local") setTrackChoice("local");
    localAudio.play().catch(() => {});
  } else localAudio.pause();
});
localAudio.addEventListener("play", () => {
  if (trackChoice !== "local") setTrackChoice("local");
  applyAudioUI();
});
localAudio.addEventListener("pause", () => {
  applyAudioUI();
});
localAudio.addEventListener("ended", () => applyAudioUI());
localAudio.addEventListener("timeupdate", () => {
  if (localAudio.duration) mp3Seek.value = String(Math.round((localAudio.currentTime / localAudio.duration) * 1000));
});
mp3Seek.addEventListener("input", () => {
  if (localAudio.duration) localAudio.currentTime = (Number(mp3Seek.value) / 1000) * localAudio.duration;
});

/* ---------------- vigil pass ---------------- */
function fmtDate(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "." + p(d.getMonth() + 1) + "." + p(d.getDate()) + " · " + p(d.getHours()) + ":" + p(d.getMinutes());
}
let passUrl = "";
async function openPass() {
  if (state.lit.size < 1) return;
  const number = state.number || Math.max(1, state.global || 1);
  const { blob } = await renderVigilPass({
    number,
    date: fmtDate(),
    period: state.period,
    lit: [...state.lit],
    relics: RELICS.map((r) => ({ ...r, short: relicText(lang, r.id).short })),
    text: t(lang, "pass"),
    lang,
  });
  if (passUrl) URL.revokeObjectURL(passUrl);
  passUrl = URL.createObjectURL(blob);
  passImg.src = passUrl;
  passDownload.href = passUrl;
  passDownload.download = "999-vigil-pass-" + String(number).padStart(6, "0") + ".png";
  passModal.classList.remove("hidden");
}
function closePass() {
  passModal.classList.add("hidden");
}
passBtn.addEventListener("click", openPass);
$("#pass-close").addEventListener("click", closePass);

document.querySelectorAll("[data-close]").forEach((el) => {
  el.addEventListener("click", () => {
    if (el.dataset.close === "film") closeFilm();
    if (el.dataset.close === "pass") closePass();
  });
});
window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  closeFilm();
  closePass();
  closeRadio();
  closeLangMenus();
});


/* ---------------- language ---------------- */
const langRoots = [...document.querySelectorAll("[data-lang-root]")];

function setText(sel, value) {
  const el = document.querySelector(sel);
  if (el) el.textContent = value;
}
function setAttr(sel, attr, value) {
  const el = document.querySelector(sel);
  if (el) el.setAttribute(attr, value);
}

function applyLanguage() {
  document.documentElement.lang = lang;
  document.title = t(lang, "docTitle");
  setAttr("#tomb-art", "alt", t(lang, "tombAlt"));
  setAttr("#projector", "aria-label", t(lang, "projector"));
  setAttr("#projector", "title", t(lang, "filmPill"));
  setAttr("#radio-prop", "aria-label", t(lang, "radioProp"));
  setAttr("#radio-prop", "title", t(lang, "radioProp"));
  setAttr(".topbar-actions", "aria-label", t(lang, "tools"));
  setText("#film-pill .pill-label", t(lang, "filmPill"));
  setAttr("#volume", "aria-label", t(lang, "volume"));
  setText("#radio-btn .pill-label", t(lang, "radio"));
  setAttr("#radio-pop", "aria-label", t(lang, "radioProp"));
  setText("#radio-pop .eyebrow", t(lang, "radioEyebrow"));
  setText("#radio-pop h2", t(lang, "radioTitle"));
  setAttr("#radio-close", "aria-label", t(lang, "radioClose"));
  setText(".radio-note", t(lang, "radioNote"));
  setAttr(".track-list", "aria-label", t(lang, "radioProp"));
  setText('.track[data-track="beat"] b', t(lang, "trackBeat"));
  setText('.track[data-track="beat"] i', t(lang, "trackBeatSub"));
  setText('.track[data-track="rain"] b', t(lang, "trackRain"));
  setText('.track[data-track="rain"] i', t(lang, "trackRainSub"));
  setText('.track[data-track="local"] b', t(lang, "trackLocal"));
  setText('.track[data-track="local"] i', t(lang, "trackLocalSub"));
  setText(".local-import", t(lang, "importMp3"));
  setAttr("#mp3-seek", "aria-label", t(lang, "mp3Seek"));
  if (!mp3FileName) setText("#mp3-name", t(lang, "mp3None"));
  setText(".radio-ext-label", t(lang, "listenOn"));
  setText(".ext-yt", t(lang, "youtubeMv"));
  setText("#pass-btn span", t(lang, "passBtn"));

  setText(".gate-kicker", t(lang, "gateKicker"));
  setText(".gate-sub", t(lang, "gateSub"));
  setText("#enter span", t(lang, "enterMain"));
  setText("#enter small", lang === "en" ? "999 · Midnight Vigil" : t(lang, "enterSub"));
  setText(".gate-note", t(lang, "gateNote"));

  setAttr("#film-modal", "aria-label", t(lang, "filmModal"));
  setText(".film-head .eyebrow", t(lang, "filmTitle"));
  setAttr("#film-close", "aria-label", t(lang, "filmClose"));
  setAttr("#film-video", "aria-label", t(lang, "filmVideo"));
  setAttr("#pass-modal", "aria-label", t(lang, "passModal"));
  setAttr("#pass-img", "alt", t(lang, "passAlt"));
  setAttr("#pass-close", "aria-label", t(lang, "passClose"));
  setText("#pass-download", t(lang, "passSave"));

  langRoots.forEach((root) => {
    const cur = LANGS.find((l) => l.code === lang) || LANGS[0];
    const label = root.querySelector(".lang-current");
    label.textContent = root.classList.contains("lang-gate") ? cur.label : cur.short;
    root.querySelector(".lang-btn").setAttribute("aria-label", t(lang, "langLabel") + ": " + cur.label);
    root.querySelectorAll("[role=option]").forEach((o) => {
      o.setAttribute("aria-selected", String(o.dataset.lang === lang));
    });
    root.querySelector(".lang-menu").setAttribute("aria-label", t(lang, "langLabel"));
  });

  // dynamic bits
  if (relicsEl.children.length) {
    RELICS.forEach((r) => {
      const b = relicsEl.querySelector('.relic[data-id="' + r.id + '"]');
      const tx = relicText(lang, r.id);
      b.setAttribute("aria-label", t(lang, "relicAria", { name: tx.name, album: r.album, ritual: tx.ritual }));
      b.querySelector(".relic-tag b").textContent = tx.name;
      b.querySelector(".relic-tag i").textContent = tx.ritual;
    });
    syncLitUI();
  }
  if (relicsEl.children.length) applyPeriod();
  applyAudioUI();
  if (globalLoaded) renderGlobal();
  else globalCount.textContent = t(lang, "globalWait");
  if (!passModal.classList.contains("hidden")) openPass();
}

function closeLangMenus(except) {
  langRoots.forEach((root) => {
    if (root === except) return;
    root.querySelector(".lang-menu").classList.add("hidden");
    root.querySelector(".lang-btn").setAttribute("aria-expanded", "false");
  });
}

function initLanguageUI() {
  langRoots.forEach((root) => {
    const menu = root.querySelector(".lang-menu");
    const btn = root.querySelector(".lang-btn");
    menu.innerHTML = "";
    LANGS.forEach((l) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.dataset.lang = l.code;
      li.tabIndex = -1;
      li.lang = l.code;
      li.innerHTML = '<span class="lang-name"></span><span class="lang-check" aria-hidden="true">✓</span>';
      li.querySelector(".lang-name").textContent = l.label;
      li.addEventListener("click", () => {
        if (l.code !== lang) {
          lang = l.code;
          saveLang(lang);
          applyLanguage();
        }
        closeLangMenus();
        btn.focus();
      });
      menu.appendChild(li);
    });
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = menu.classList.contains("hidden");
      closeLangMenus(root);
      menu.classList.toggle("hidden", !open);
      btn.setAttribute("aria-expanded", String(open));
      if (open) {
        const sel = menu.querySelector('[aria-selected="true"]') || menu.firstElementChild;
        if (sel) sel.focus();
      }
    });
    menu.addEventListener("keydown", (e) => {
      const items = [...menu.querySelectorAll("[role=option]")];
      const i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const n = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items[n].focus();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (i >= 0) items[i].click();
      } else if (e.key === "Escape") {
        closeLangMenus();
        btn.focus();
      }
    });
  });
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("[data-lang-root]")) closeLangMenus();
  });
}

/* ---------------- entry ---------------- */
$("#enter").addEventListener("click", () => {
  if (state.entered) return;
  state.entered = true;
  sound.setVolume(state.volume);
  sound.setMuted(state.muted);
  if (trackChoice === "local" && !localHasFile()) trackChoice = "beat";
  sound.setTrack(trackChoice === "rain" ? "rain" : "beat");
  if (trackChoice === "local") {
    beatPlaying = false;
    sound.setPlaying(false);
  }
  sound.start();
  applyAudioUI();
  gate.classList.add("leaving");
  tomb.classList.add("entered");
  window.setTimeout(() => gate.classList.add("hidden"), 1300);
  updateHint();
});

/* ---------------- pointer / loop ---------------- */
function setPointer(x, y) {
  state.pointer.x = x;
  state.pointer.y = y;
  if (!state.hasPointer) {
    state.pointerSmooth.x = x;
    state.pointerSmooth.y = y;
    state.hasPointer = true;
  }
}
window.addEventListener("pointermove", (e) => setPointer(e.clientX, e.clientY));
window.addEventListener("pointerdown", (e) => setPointer(e.clientX, e.clientY));
window.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches[0]) setPointer(e.touches[0].clientX, e.touches[0].clientY);
  },
  { passive: true },
);

window.addEventListener("resize", applyPeriod);

function loop(now) {
  state.pointerSmooth.x += (state.pointer.x - state.pointerSmooth.x) * 0.18;
  state.pointerSmooth.y += (state.pointer.y - state.pointerSmooth.y) * 0.18;
  drawFlash();
  drawFx(now);
  updateRelicReveal();
  drawHolds(now);
  requestAnimationFrame(loop);
}

// gentle idle sweep when nobody has moved the pointer yet (nice on touch devices)
let idleT = 0;
window.setInterval(() => {
  if (state.hasPointer || !state.entered) return;
  idleT += 0.02;
  state.pointer.x = window.innerWidth * (0.5 + Math.sin(idleT) * 0.18);
  state.pointer.y = window.innerHeight * (0.62 + Math.cos(idleT * 0.7) * 0.08);
}, 50);

initLanguageUI();
applyLanguage();
buildRelics();
applyPeriod();
if (trackChoice === "local") trackChoice = "beat";
sound.setTrack(trackChoice);
applyAudioUI();
sound.setVolume(state.volume);
sound.setMuted(state.muted);
loadGlobal();
requestAnimationFrame(loop);

if (state.lit.has("pendant")) relicsEl.querySelector(".relic-pendant").classList.add("flipped");

window.__vigil = { state, lightRelic, RELICS };
