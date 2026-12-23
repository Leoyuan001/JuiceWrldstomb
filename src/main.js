import { LANGS, detectLang, saveLang, t } from "./i18n.js";
import { ALBUMS, createAudioEngine } from "./audio.js";
import { createPuzzle, puzzleGrid } from "./puzzle.js";
import { createEarth } from "./earth.js";
import { lightCountry } from "./api.js";
import { countryName } from "./countries.js";
import { renderVigilPass } from "./pass.js";

const BASE = import.meta.env.BASE_URL || "/";
const SAVE_KEY = "juicewrldstomb-v4";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const params = new URLSearchParams(location.search);
const localPreview = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const skipLight = params.get("nolight") === "1";

const TOMB_SCENE = {
  src: BASE + "assets/tomb-dusk-wide.jpg",
  w: 1280,
  h: 720,
  tomb: { x: 0.468, y: 0.128, w: 0.305, h: 0.455 },
  mic: { x: 0.392, y: 0.455, w: 0.052, h: 0.355 },
  shards: [
    { src: "assets/shard-stone-a.webp", x: 0.292, y: 0.805, w: 0.078, r: -16 },
    { src: "assets/shard-stone-c.webp", x: 0.348, y: 0.868, w: 0.064, r: 18 },
    { src: "assets/shard-key.webp", x: 0.438, y: 0.812, w: 0.118, r: -7, interactive: true },
    { src: "assets/shard-stone-b.webp", x: 0.575, y: 0.872, w: 0.058, r: 28 },
    { src: "assets/shard-stone-d.webp", x: 0.642, y: 0.828, w: 0.054, r: -24 },
  ],
};

const SCENES = {
  land: TOMB_SCENE,
  port: TOMB_SCENE,
};

const LANTERN = { w: 1920, h: 1056, cx: 943.7, cy: 1983.5, r: 1366.5 };

function freshState() {
  const grid = puzzleGrid();
  const n = grid.cols * grid.rows;
  return {
    album: 0,
    placed: ALBUMS.map(() => Array(n).fill(false)),
    done: [false, false, false, false],
    unlocked: null,
    muted: false,
    volume: 0.7,
    pieceCount: n,
  };
}
function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (raw && Array.isArray(raw.done)) return { ...freshState(), ...raw };
  } catch {}
  return freshState();
}

let lang = detectLang();
let state = loadState();
if (localPreview && params.get("unlockAll") === "1") {
  state.done = [true, true, true, true];
  state.placed = ALBUMS.map(() => Array(state.placed[0].length).fill(true));
  state.unlocked = "fd";
}

const audio = createAudioEngine();
const earth = createEarth($("#earth"));
const gate = $("#gate");
const intro = $("#intro");
const introVideo = $("#intro-video");
const tomb = $("#tomb");
const puzzleEl = $("#puzzle");
const tribute = $("#tribute");
const tributeVideo = $("#tribute-video");
const finale = $("#finale");
const lanternVideo = $("#lantern-video");
const legoVideo = $("#lego-video");
const stage = $("#stage");
const tombArt = $("#tomb-art");
const hint = $("#hint");
const nowPlaying = $("#now-playing");

let sceneKey = "land";
let introLeaving = false;
let leaveTimer = 0;
let finaleStarted = false;
let covers = [];

function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
}
function T(key, vars) { return t(lang, key, vars); }
function allDone() { return state.done.every(Boolean); }

function applyLang() {
  document.documentElement.lang = lang;
  document.title = T("docTitle");
  $$("[data-lang-root]").forEach((root) => {
    const current = $(".lang-current", root);
    const menu = $(".lang-menu", root);
    const meta = LANGS.find((l) => l.code === lang);
    current.textContent = root.closest(".topbar, .puzzle-top, .finale-ui") ? meta.short : meta.label;
    menu.innerHTML = "";
    LANGS.forEach((l) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = l.label;
      btn.setAttribute("aria-selected", l.code === lang ? "true" : "false");
      btn.addEventListener("click", () => {
        lang = l.code;
        saveLang(lang);
        applyLang();
        refreshCopy();
        menu.classList.add("hidden");
      });
      li.appendChild(btn);
      menu.appendChild(li);
    });
  });
  refreshCopy();
}

function refreshCopy() {
  $("#enter").textContent = T("enter");
  $(".gate-kicker").textContent = T("gateKicker");
  $(".gate-sub").textContent = T("gateSub");
  $(".gate-note").textContent = T("gateNote");
  $("#skip").textContent = T("skip");
  $("#audio-toggle").setAttribute("aria-label", state.muted ? T("unmute") : T("mute"));
  $("#audio-toggle").textContent = state.muted ? "🔇" : "🔊";
  $("#volume").setAttribute("aria-label", T("volume"));
  $("#puzzle-back").textContent = T("puzzleBack");
  $("#hint-btn").textContent = T("hintBtn");
  $("#pass-btn").textContent = T("viewPass");
  $("#pass-close").setAttribute("aria-label", T("passClose"));
  $("#pass-download").textContent = T("passSave");
  $("#pass-img").alt = T("passAlt");
  $("#finale-back").textContent = T("finaleBack");
  $("#rank-title").textContent = T("ranking");
  tombArt.alt = T("tombAlt");
  $("#mic-hit").setAttribute("aria-label", T("micAria"));
  $("#tomb-hit").setAttribute("aria-label", allDone() ? T("hintTombGo") : T("tombAria"));
  tributeVideo.setAttribute("aria-label", T("tributeAria"));
  updateHint();
  updateNowPlaying();
  if (!puzzleEl.classList.contains("hidden")) puzzle.render();
}

function updateHint() {
  hint.textContent = allDone() ? T("hintComplete") : T("hintShard");
}

function updateNowPlaying() {
  const album = ALBUMS.find((a) => a.id === (audio.current || state.unlocked));
  if (!album) {
    nowPlaying.classList.add("hidden");
    return;
  }
  nowPlaying.classList.remove("hidden");
  nowPlaying.textContent = T("nowPlaying", { song: album.song, album: album.album }) + " — " + T("signature", { album: album.album });
}

function layoutScene() {
  const portrait = window.innerHeight > window.innerWidth;
  sceneKey = portrait ? "port" : "land";
  const sc = SCENES[sceneKey];
  tombArt.src = sc.src;
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  let scale = Math.max(viewW / sc.w, viewH / sc.h);
  if (portrait) {
    // Same wide tomb as desktop. Fit the inscription, mic, and ground shards in the tall screen.
    const left = Math.min(sc.mic.x, sc.tomb.x) - 0.03;
    const right = Math.max(sc.mic.x + sc.mic.w, sc.tomb.x + sc.tomb.w) + 0.03;
    const span = right - left;
    scale = (viewW * 0.94) / (sc.w * span);
  }
  const dw = sc.w * scale;
  const dh = sc.h * scale;
  let ox = (viewW - dw) / 2;
  let oy = (viewH - dh) / 2;
  if (portrait) {
    const left = Math.min(sc.mic.x, sc.tomb.x) - 0.03;
    const right = Math.max(sc.mic.x + sc.mic.w, sc.tomb.x + sc.tomb.w) + 0.03;
    ox = viewW * 0.5 - dw * ((left + right) / 2);
    if (dw > viewW) ox = Math.min(0, Math.max(viewW - dw, ox));
    else ox = (viewW - dw) / 2;
    oy = dh >= viewH ? (viewH - dh) * 0.28 : Math.max(viewH * 0.08, (viewH - dh) * 0.34);
  }
  stage.style.left = ox + "px";
  stage.style.top = oy + "px";
  stage.style.width = dw + "px";
  stage.style.height = dh + "px";
  const back = $("#scene-back");
  if (back) {
    back.src = sc.src;
    back.classList.toggle("show", portrait);
  }

  const place = (el, box) => {
    el.style.left = box.x * 100 + "%";
    el.style.top = box.y * 100 + "%";
    el.style.width = box.w * 100 + "%";
    el.style.height = box.h * 100 + "%";
  };
  place($("#tomb-hit"), sc.tomb);
  place($("#mic-hit"), sc.mic);
  $("#mic-img").src = BASE + "assets/mic-stand.webp";
  stage.style.setProperty("--tomb-x", (sc.tomb.x + sc.tomb.w / 2) * 100 + "%");
  stage.style.setProperty("--tomb-y", (sc.tomb.y + sc.tomb.h / 2) * 100 + "%");

  const shards = $("#shards");
  shards.innerHTML = "";
  sc.shards.forEach((sh) => {
    const el = document.createElement(sh.interactive ? "button" : "div");
    el.className = "shard" + (sh.interactive ? " interactive" : "");
    if (sh.interactive) {
      el.type = "button";
      el.setAttribute("aria-label", T("shardAria"));
      el.addEventListener("click", openPuzzle);
    }
    el.style.left = sh.x * 100 + "%";
    el.style.top = sh.y * 100 + "%";
    el.style.width = sh.w * 100 + "%";
    el.style.transform = `rotate(${sh.r}deg)`;
    const img = document.createElement("img");
    img.src = BASE + sh.src;
    img.alt = "";
    img.draggable = false;
    el.appendChild(img);
    shards.appendChild(el);
  });
  tomb.classList.toggle("complete", allDone());
}

function bindHover(el) {
  el.addEventListener("pointerenter", () => el.classList.add("near"));
  el.addEventListener("pointerleave", () => el.classList.remove("near"));
}

function finishIntro() {
  window.clearTimeout(leaveTimer);
  introLeaving = false;
  introVideo.pause();
  intro.classList.add("hidden");
  intro.classList.remove("leaving");
  intro.setAttribute("aria-hidden", "true");
}

function leaveIntro(duration = 1000) {
  if (introLeaving || intro.classList.contains("hidden")) return;
  introLeaving = true;
  showTomb();
  intro.style.transition = `opacity ${duration}ms ease`;
  requestAnimationFrame(() => intro.classList.add("leaving"));
  leaveTimer = window.setTimeout(finishIntro, duration + 40);
}

function playIntro() {
  gate.classList.add("hidden");
  tomb.classList.add("hidden");
  intro.classList.remove("hidden", "leaving");
  intro.setAttribute("aria-hidden", "false");
  introVideo.src = BASE + "assets/intro-anime.mp4";
  introVideo.currentTime = 0;
  introVideo.play().catch(() => {
    window.setTimeout(() => { if (introVideo.paused && !introLeaving) leaveIntro(400); }, 1800);
  });
}

function showTomb() {
  puzzleEl.classList.add("hidden");
  tribute.classList.add("hidden");
  finale.classList.add("hidden");
  tomb.classList.remove("hidden");
  layoutScene();
  updateHint();
  updateNowPlaying();
  if (state.unlocked) audio.playAlbum(state.unlocked);
}

function openPuzzle() {
  tomb.classList.add("hidden");
  puzzleEl.classList.remove("hidden");
  puzzle.render();
}

async function playTribute() {
  audio.duck();
  tomb.classList.add("hidden");
  tribute.classList.remove("hidden");
  tribute.setAttribute("aria-hidden", "false");
  if (!tributeVideo.src) tributeVideo.src = BASE + "assets/official-tribute.mp4";
  tributeVideo.currentTime = 0;
  try { await tributeVideo.play(); } catch { endTribute(); }
}

function endTribute() {
  tributeVideo.pause();
  tribute.classList.add("hidden");
  tribute.setAttribute("aria-hidden", "true");
  showTomb();
  audio.unduck();
}

function renderRank(stats) {
  const list = $("#rank-list");
  list.innerHTML = "";
  const rows = (stats.countries || []).slice(0, 20);
  if (!rows.length) {
    const li = document.createElement("li");
    li.textContent = T("rankEmpty");
    list.appendChild(li);
    return;
  }
  rows.forEach((c) => {
    const li = document.createElement("li");
    li.textContent = `${countryName(c.code, lang)} · ${c.count} ${T("lights")}`;
    list.appendChild(li);
  });
}

function coverMap(srcW, srcH, dstW, dstH) {
  const scale = Math.max(dstW / srcW, dstH / srcH);
  const dw = srcW * scale;
  const dh = srcH * scale;
  return { scale, ox: (dstW - dw) / 2, oy: (dstH - dh) / 2 };
}

function layoutFinale() {
  const map = coverMap(LANTERN.w, LANTERN.h, window.innerWidth, window.innerHeight);
  const cx = map.ox + LANTERN.cx * map.scale;
  const cy = map.oy + LANTERN.cy * map.scale;
  const r = LANTERN.r * map.scale;
  const mask = `radial-gradient(circle ${r}px at ${cx}px ${cy}px, transparent 0, transparent ${Math.max(0, r - 2)}px, #000 ${r + 16}px)`;
  legoVideo.style.webkitMaskImage = mask;
  legoVideo.style.maskImage = mask;
  earth.setHorizon({ cx, cy, r });
  earth.resize();
}

function fadeMedia(el, to, ms = 900) {
  const from = el.volume;
  const t0 = performance.now();
  const tick = () => {
    const p = Math.min(1, (performance.now() - t0) / ms);
    el.volume = from + (to - from) * p;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function applyVideoMute() {
  lanternVideo.muted = state.muted;
  legoVideo.muted = state.muted;
  tributeVideo.muted = state.muted;
  introVideo.muted = state.muted;
}

function finaleStatus(live) {
  const n = live.countryCount || 0;
  const country = countryName(live.country || live.detectedCountry, lang);
  if (live.offline) return T("finaleOffline");
  if (skipLight || live.skipped) {
    return n > 0 ? T("finalePreview", { n }) : T("finalePreviewEmpty");
  }
  if (n <= 0) return T("finaleEmpty");
  if (live.alreadyLit) return T("finaleAlready", { country, n });
  return T("finaleLight", { country, n });
}

async function startFinale() {
  if (!allDone() || finaleStarted) return;
  finaleStarted = true;
  audio.duck();
  tomb.classList.add("hidden");
  finale.classList.remove("hidden");
  $("#finale-ui").classList.add("hidden");
  legoVideo.classList.remove("show");
  $("#earth").classList.remove("show");
  lanternVideo.style.opacity = "1";
  lanternVideo.src = BASE + "assets/lanterns-finale-v2.mp4";
  legoVideo.src = BASE + "assets/lego-landscape.mp4";
  legoVideo.muted = state.muted;
  legoVideo.volume = 0;
  lanternVideo.muted = state.muted;
  lanternVideo.volume = state.muted ? 0 : state.volume;
  legoVideo.loop = true;
  layoutFinale();
  lanternVideo.currentTime = 0;
  try { await lanternVideo.play(); } catch { revealEarth(); }
}

async function revealEarth() {
  lanternVideo.style.opacity = "1";
  legoVideo.classList.add("show");
  layoutFinale();
  fadeMedia(lanternVideo, 0, 1200);
  legoVideo.volume = 0;
  legoVideo.play().catch(() => {});
  fadeMedia(legoVideo, state.muted ? 0 : state.volume, 1400);
  $("#earth").classList.add("show");
  earth.start();
  const live = await lightCountry({ skip: skipLight });
  earth.setBeacons((live.countries || []).map((c) => ({ code: c.code, count: c.count })));
  if (live.country) earth.focusCountry(live.country);
  const country = countryName(live.country || live.detectedCountry, lang);
  $("#finale-status").textContent = finaleStatus(live);
  renderRank(live);
  $("#finale-ui").classList.remove("hidden");
  state.finale = {
    number: live.total || 1,
    country,
    countryLights: live.countryLights || 0,
  };
  save();
}

async function openPass() {
  if (!covers.length) {
    covers = await Promise.all(ALBUMS.map((a) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.src = BASE + a.cover;
    })));
  }
  const now = new Date();
  const blob = await renderVigilPass({
    number: (state.finale && state.finale.number) || 1,
    country: (state.finale && state.finale.country) || "—",
    countryLights: (state.finale && state.finale.countryLights) || 0,
    date: now.toLocaleDateString(lang),
    time: now.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }),
    stamps: state.done,
    covers,
    text: T("pass"),
  });
  const url = URL.createObjectURL(blob);
  $("#pass-img").src = url;
  $("#pass-download").href = url;
  $("#pass-modal").classList.remove("hidden");
}

const puzzle = createPuzzle({
  root: puzzleEl,
  state,
  save,
  t,
  lang: () => lang,
  base: BASE,
  onAlbumComplete(i) {
    state.unlocked = ALBUMS[i].id;
    save();
    audio.playAlbum(ALBUMS[i].id);
  },
  onAllComplete() {
    state.unlocked = state.unlocked || "fd";
    save();
  },
});

$$("[data-lang-root] .lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const menu = btn.parentElement.querySelector(".lang-menu");
    const open = menu.classList.contains("hidden");
    $$(".lang-menu").forEach((m) => m.classList.add("hidden"));
    menu.classList.toggle("hidden", !open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
});

$("#enter").addEventListener("click", () => {
  audio.setVolume(state.volume);
  audio.setMuted(state.muted);
  if (localPreview && params.get("skipIntro") === "1") {
    gate.classList.add("hidden");
    showTomb();
    return;
  }
  playIntro();
});
$("#skip").addEventListener("click", () => leaveIntro(700));
introVideo.addEventListener("ended", () => leaveIntro(1000));
introVideo.addEventListener("timeupdate", () => {
  const d = introVideo.duration;
  if (!Number.isFinite(d) || introLeaving) return;
  if (d - introVideo.currentTime <= 1) leaveIntro(1000);
});
introVideo.addEventListener("error", () => leaveIntro(300));

$("#mic-hit").addEventListener("click", playTribute);
tributeVideo.addEventListener("ended", endTribute);
tributeVideo.addEventListener("error", endTribute);

$("#tomb-hit").addEventListener("click", () => {
  if (!allDone()) {
    hint.textContent = T("hintTombWait");
    return;
  }
  startFinale();
});

$("#puzzle-back").addEventListener("click", showTomb);
puzzleEl.addEventListener("puzzle-exit", showTomb);

lanternVideo.addEventListener("timeupdate", () => {
  if (lanternVideo.currentTime >= 7.6) {
    legoVideo.classList.add("show");
    layoutFinale();
    if (legoVideo.paused) {
      legoVideo.volume = 0;
      legoVideo.play().catch(() => {});
      fadeMedia(lanternVideo, 0, 1100);
      fadeMedia(legoVideo, state.muted ? 0 : state.volume, 1400);
    }
  }
  if (lanternVideo.currentTime >= 8.2) {
    lanternVideo.style.opacity = "1";
    $("#earth").classList.add("show");
    layoutFinale();
    earth.start();
  }
});
lanternVideo.addEventListener("ended", revealEarth);

$("#pass-btn").addEventListener("click", openPass);
$("#pass-close").addEventListener("click", () => $("#pass-modal").classList.add("hidden"));
$("[data-close=pass]").addEventListener("click", () => $("#pass-modal").classList.add("hidden"));
$("#finale-back").addEventListener("click", () => {
  finaleStarted = false;
  lanternVideo.pause();
  legoVideo.pause();
  legoVideo.classList.remove("show");
  earth.stop();
  finale.classList.add("hidden");
  lanternVideo.style.opacity = "1";
  showTomb();
  audio.unduck();
});

$("#audio-toggle").addEventListener("click", () => {
  state.muted = !state.muted;
  audio.setMuted(state.muted);
  applyVideoMute();
  if (!state.muted && !finale.classList.contains("hidden") && legoVideo.classList.contains("show")) {
    legoVideo.volume = state.volume;
  }
  save();
  refreshCopy();
});
$("#volume").addEventListener("input", () => {
  state.volume = Number($("#volume").value) / 100;
  audio.setVolume(state.volume);
  if (!finale.classList.contains("hidden") && legoVideo.classList.contains("show") && !state.muted) {
    legoVideo.volume = state.volume;
  }
  save();
});

bindHover($("#mic-hit"));
bindHover($("#tomb-hit"));
$("#shards").addEventListener("pointerover", (e) => {
  const shard = e.target.closest(".shard.interactive");
  if (shard) shard.classList.add("near");
});
$("#shards").addEventListener("pointerout", (e) => {
  const shard = e.target.closest(".shard.interactive");
  if (shard) shard.classList.remove("near");
});

window.addEventListener("resize", () => {
  if (!tomb.classList.contains("hidden")) layoutScene();
  if (!finale.classList.contains("hidden")) layoutFinale();
  if (!puzzleEl.classList.contains("hidden")) puzzle.render();
});

$("#volume").value = String(Math.round(state.volume * 100));
audio.setVolume(state.volume);
audio.setMuted(state.muted);
applyVideoMute();
applyLang();

if (localPreview && params.get("skipIntro") === "1") {
  // still wait for enter so audio can start from a gesture if needed
}
