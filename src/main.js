import { LANGS, detectLang, saveLang, t } from "./i18n.js";
import { ALBUMS, createAudioEngine } from "./audio.js";
import { createPuzzle, puzzleGrid } from "./puzzle.js";
import { createEarth } from "./earth.js";
import { claimVigil, getStats, lightCountry, setApiBase } from "./api.js";
import { countryName, guessCountryFromTimezone } from "./countries.js";
import { renderVigilPass, renderVigilPassLandscape } from "./pass.js";
import { createLanternCarry, createLanternField } from "./lanterns.js";
import { layoutCoverScene, layoutMobileLandscapeScene, layoutPortraitScene, paintExtendedScene, paintSeamlessScene } from "./scene.js";
import { armInlineVideo, isMobileDevice, isMobileLandscape, isMobilePortrait, syncMobileClasses, tryLockLandscape, visibleViewport } from "./mobile.js";

const BASE = import.meta.env.BASE_URL || "/";
const SAVE_KEY = "juicewrldstomb-v4";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function bleedViewport() {
  const view = visibleViewport();
  const width = Math.max(view.width, window.innerWidth || 0, document.documentElement.clientWidth || 0);
  const height = Math.max(view.height, window.innerHeight || 0, document.documentElement.clientHeight || 0);
  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(1, Math.round(height)),
    left: 0,
    top: 0,
    view,
  };
}

function clearShellBox(el) {
  if (!el) return;
  el.style.left = "";
  el.style.top = "";
  el.style.right = "";
  el.style.bottom = "";
  el.style.width = "";
  el.style.height = "";
}

function coverShell(el) {
  if (!el) return;
  if (!isMobileDevice()) {
    clearShellBox(el);
    return;
  }
  const box = bleedViewport();
  el.style.position = el === tomb ? "relative" : "fixed";
  el.style.left = "0px";
  el.style.top = "0px";
  el.style.right = "auto";
  el.style.bottom = "auto";
  el.style.width = box.width + "px";
  el.style.height = box.height + "px";
}

function layoutBox(el) {
  const rect = el.getBoundingClientRect();
  const bleed = bleedViewport();
  const view = bleed.view;
  const shellW = Math.max(1, Math.round(rect.width || el.clientWidth || bleed.width));
  const shellH = Math.max(1, Math.round(rect.height || el.clientHeight || bleed.height));
  const width = Math.max(1, Math.round(Math.min(shellW, view.width || shellW)));
  const height = Math.max(1, Math.round(Math.min(shellH, view.height || shellH)));
  const left = Math.max(0, view.left || 0);
  const top = Math.max(0, view.top || 0);
  return { width, height, left, top, shellW, shellH };
}

function captionReserve() {
  const ui = document.querySelector(".bottom-ui");
  const measured = ui ? Math.ceil(ui.getBoundingClientRect().height) : 0;
  return Math.max(54, measured + 8);
}

const params = new URLSearchParams(location.search);
const localPreview = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const skipLight = params.get("nolight") === "1";
if (localPreview && params.get("api")) setApiBase(params.get("api"));

const TOMB_SCENE = {
  src: BASE + "assets/tomb-dusk-wide.jpg",
  w: 1280,
  h: 720,
  tomb: { x: 0.468, y: 0.128, w: 0.305, h: 0.455 },
  mic: { x: 0.392, y: 0.455, w: 0.052, h: 0.355 },
  mail: { x: 0.784, y: 0.498, w: 0.176, h: 0.338 },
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
    playingSong: null,
    songOn: false,
    muted: false,
    volume: 0.7,
    pieceCount: n,
    sealFlipped: false,
    lanternsGathered: false,
    passIssued: false,
    passNumber: null,
  };
}
function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (raw && Array.isArray(raw.done)) {
      const next = { ...freshState(), ...raw };
      if (raw.songOn === undefined) {
        next.songOn = !!next.unlocked;
        next.playingSong = next.unlocked;
      }
      return next;
    }
  } catch {}
  return freshState();
}

let lang = detectLang();
let state = loadState();
if (localPreview && params.get("unlockAll") === "1") {
  const alreadyUnlocked = state.done.every(Boolean);
  state.done = [true, true, true, true];
  state.placed = ALBUMS.map(() => Array(state.placed[0].length).fill(true));
  state.unlocked = "fd";
  if (!alreadyUnlocked) {
    state.playingSong = "fd";
    state.songOn = true;
  }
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
let lastPlaced = null;
let introFillTimer = 0;
let tributeClosing = false;
let introLeaving = false;
let leaveTimer = 0;
let finaleStarted = false;
let gathering = false;
let puzzleBusy = false;
let sealBound = false;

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
  $("#rotate-title").textContent = T("rotateTitle");
  $("#rotate-body").textContent = T("rotateBody");
  $("#rotate-enter").textContent = T("rotateEnter");
  $("#rotate-prompt").setAttribute("aria-label", T("rotateTitle"));
  $(".gate-kicker").textContent = T("gateKicker");
  $(".gate-sub").textContent = T("gateSub");
  $(".gate-note").textContent = T("gateNote");
  $("#skip").textContent = T("skip");
  $("#audio-toggle").setAttribute("aria-label", state.muted ? T("unmute") : T("mute"));
  $("#audio-toggle").textContent = state.muted ? "🔇" : "🔊";
  $("#volume").setAttribute("aria-label", T("volume"));
  $("#puzzle-back").textContent = T("puzzleBack");
  $("#hint-btn").textContent = T("hintBtn");
  $("#pass-close").setAttribute("aria-label", T("passClose"));
  $("#pass-download").textContent = T("passSave");
  $("#pass-img").alt = T("passAlt");
  $("#finale-back").textContent = T("finaleBack");
  $$(".songs-toggle").forEach((btn) => {
    btn.textContent = T("songs");
    btn.setAttribute("aria-label", T("songsTitle"));
  });
  $("#song-panel-title").textContent = T("songsTitle");
  $("#song-panel-close").textContent = T("songClose");
  renderSongControls();
  $("#rank-title").textContent = T("ranking");
  tombArt.alt = T("tombAlt");
  $("#mic-hit").setAttribute("aria-label", T("micAria"));
  $("#mail-hit").setAttribute("aria-label", T("mailboxAria"));
  $("#letter-kicker").textContent = T("letterKicker");
  $("#letter-body").textContent = T("letterBody");
  $("#seal-hint").textContent = state.sealFlipped ? T("sealFlipped") : T("sealHint");
  $("#seal-btn").textContent = T("sealBtn");
  $("#tomb-hit").setAttribute("aria-label", allDone() ? T("hintTombGo") : T("tombAria"));
  tributeVideo.setAttribute("aria-label", T("tributeAria"));
  updateHint();
  updateNowPlaying();
  if (!puzzleEl.classList.contains("hidden")) puzzle.render();
}

function updateHint() {
  if (state.passIssued) hint.textContent = T("passFromMail");
  else if (state.lanternsGathered) hint.textContent = T("hintLanterns");
  else if (allDone()) hint.textContent = T("hintComplete");
  else hint.textContent = T("hintShard");
}

function albumUnlocked(id) {
  const index = ALBUMS.findIndex((album) => album.id === id);
  return index >= 0 && !!state.done[index];
}

function updateNowPlaying() {
  const album = state.songOn ? ALBUMS.find((a) => a.id === state.playingSong) : null;
  if (!album || !albumUnlocked(album.id)) {
    if (state.done.some(Boolean)) {
      nowPlaying.classList.remove("hidden");
      nowPlaying.textContent = T("songsIdle");
      return;
    }
    nowPlaying.classList.add("hidden");
    return;
  }
  nowPlaying.classList.remove("hidden");
  nowPlaying.textContent = T("nowPlaying", { song: album.song, album: album.album }) + " — " + T("signature", { album: album.album });
}

function syncSongPlayback() {
  if (state.songOn && state.playingSong && albumUnlocked(state.playingSong)) audio.playAlbum(state.playingSong);
  else audio.stop();
  updateNowPlaying();
  renderSongControls();
}

function setSong(id, on) {
  if (!albumUnlocked(id)) return;
  if (on) {
    state.playingSong = id;
    state.songOn = true;
  } else if (state.playingSong === id || !state.playingSong) {
    state.songOn = false;
  }
  save();
  syncSongPlayback();
}

function renderSongControls() {
  const list = $("#song-list");
  if (!list) return;
  list.innerHTML = "";
  ALBUMS.forEach((album, index) => {
    const unlocked = !!state.done[index];
    const playing = unlocked && state.songOn && state.playingSong === album.id;
    const row = document.createElement("div");
    row.className = "song-row" + (unlocked ? "" : " locked") + (playing ? " playing" : "");
    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "song-pick";
    pick.disabled = !unlocked;
    pick.innerHTML = `<span class="song-name"></span><span class="song-album"></span>`;
    pick.querySelector(".song-name").textContent = album.song;
    pick.querySelector(".song-album").textContent = unlocked ? T("songSignature", { album: album.album }) : T("songLocked") + " · " + T("songSignature", { album: album.album });
    pick.addEventListener("click", () => setSong(album.id, true));
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "song-switch";
    toggle.disabled = !unlocked;
    toggle.textContent = !unlocked ? T("songLocked") : playing ? T("songOff") : T("songPlay");
    toggle.setAttribute("aria-label", (playing ? T("songOff") : T("songPlay")) + " · " + album.song);
    toggle.addEventListener("click", () => setSong(album.id, !playing));
    row.appendChild(pick);
    row.appendChild(toggle);
    list.appendChild(row);
  });
}

function openSongPanel() {
  renderSongControls();
  const panel = $("#song-panel");
  panel.classList.remove("hidden");
  panel.setAttribute("aria-hidden", "false");
  $$(".songs-toggle").forEach((btn) => btn.setAttribute("aria-expanded", "true"));
}

function closeSongPanel() {
  const panel = $("#song-panel");
  panel.classList.add("hidden");
  panel.setAttribute("aria-hidden", "true");
  $$(".songs-toggle").forEach((btn) => btn.setAttribute("aria-expanded", "false"));
}

function paintSceneFill() {
  const canvas = $("#scene-fill");
  const sc = SCENES[sceneKey] || TOMB_SCENE;
  const mobileLand = tomb.classList.contains("mobile-land");
  const box = mobileLand ? layoutBox(tomb) : { width: window.innerWidth, height: window.innerHeight, shellW: window.innerWidth, shellH: window.innerHeight };
  const viewW = mobileLand ? box.shellW : box.width;
  const viewH = mobileLand ? box.shellH : box.height;
  const layout = lastPlaced || (sceneKey === "port" ? layoutPortraitScene(sc, viewW, viewH) : layoutCoverScene(sc, viewW, viewH));
  if (mobileLand) paintSeamlessScene(canvas, tombArt, layout, viewW, viewH);
  else paintExtendedScene(canvas, tombArt, layout, viewW, viewH);
}

function screenBoxToStage(box, placed) {
  return {
    x: (box.left - placed.ox) / placed.dw,
    y: (box.top - placed.oy) / placed.dh,
    w: box.width / placed.dw,
    h: box.height / placed.dh,
  };
}

function portraitPropLayout(sc, placed, viewW, viewH) {
  const tombBox = {
    left: placed.ox + sc.tomb.x * placed.dw,
    top: placed.oy + sc.tomb.y * placed.dh,
    width: sc.tomb.w * placed.dw,
    height: sc.tomb.h * placed.dh,
  };
  const micW = Math.max(46, Math.min(62, viewW * 0.15));
  const micH = Math.max(78, micW * 2.4);
  const mailW = Math.max(68, Math.min(96, viewW * 0.24));
  const mailH = Math.max(72, mailW * 0.92);
  const mic = {
    left: Math.max(8, tombBox.left - micW - 4),
    top: tombBox.top + tombBox.height - micH + 8,
    width: micW,
    height: micH,
  };
  const mail = {
    left: Math.min(viewW - mailW - 8, tombBox.left + tombBox.width + 2),
    top: tombBox.top + tombBox.height - mailH + 10,
    width: mailW,
    height: mailH,
  };
  if (mail.left < tombBox.left + tombBox.width * 0.72) {
    mail.left = Math.min(viewW - mailW - 8, tombBox.left + tombBox.width * 0.72);
  }
  const shardW = Math.max(52, Math.min(78, viewW * 0.18));
  const shardTop = Math.min(viewH - 168, Math.max(tombBox.top + tombBox.height + 10, viewH * 0.62));
  const shard = {
    left: viewW * 0.5 - shardW / 2,
    top: shardTop,
    width: shardW,
    height: shardW * 0.82,
  };
  return {
    tomb: screenBoxToStage(tombBox, placed),
    mic: screenBoxToStage(mic, placed),
    mail: screenBoxToStage(mail, placed),
    shard: screenBoxToStage(shard, placed),
    shardScreen: shard,
  };
}

function layoutScene() {
  const portrait = visibleViewport().height > visibleViewport().width;
  const mobileLand = isMobileLandscape();
  sceneKey = portrait ? "port" : "land";
  const sc = SCENES[sceneKey];
  if (tombArt.getAttribute("src") !== sc.src) tombArt.src = sc.src;
  coverShell(tomb);
  const box = mobileLand ? layoutBox(tomb) : { width: window.innerWidth, height: window.innerHeight, left: 0, top: 0, shellW: window.innerWidth, shellH: window.innerHeight };
  const viewW = mobileLand ? box.shellW : box.width;
  const viewH = mobileLand ? box.shellH : box.height;
  const placed = portrait
    ? layoutPortraitScene(sc, viewW, viewH)
    : mobileLand
      ? layoutMobileLandscapeScene(sc, box.width, box.height, captionReserve())
      : layoutCoverScene(sc, viewW, viewH);
  if (mobileLand) {
    placed.ox += box.left;
    placed.oy += box.top;
  }
  lastPlaced = placed;
  tomb.classList.toggle("portrait", portrait);
  tomb.classList.toggle("mobile-land", mobileLand);
  const props = portrait ? portraitPropLayout(sc, placed, viewW, viewH) : null;
  const dw = placed.dw;
  const dh = placed.dh;
  const ox = placed.ox;
  const oy = placed.oy;
  stage.style.left = ox + "px";
  stage.style.top = oy + "px";
  stage.style.width = dw + "px";
  stage.style.height = dh + "px";
  tomb.classList.toggle("extend-y", oy > 1 || oy + dh < viewH - 1);
  tomb.classList.toggle("extend-x", ox > 1 || ox + dw < viewW - 1);
  const lanternRoot = $("#lanterns");
  if (mobileLand) {
    lanternRoot.style.inset = "auto";
    lanternRoot.style.left = -ox + "px";
    lanternRoot.style.top = -oy + "px";
    lanternRoot.style.right = "auto";
    lanternRoot.style.bottom = "auto";
    lanternRoot.style.width = viewW + "px";
    lanternRoot.style.height = viewH + "px";
    lanternRoot.dataset.artWidth = String(dw);
  } else {
    lanternRoot.style.inset = "";
    lanternRoot.style.left = "";
    lanternRoot.style.top = "";
    lanternRoot.style.right = "";
    lanternRoot.style.bottom = "";
    lanternRoot.style.width = "";
    lanternRoot.style.height = "";
    delete lanternRoot.dataset.artWidth;
  }
  const back = $("#scene-back");
  if (back) {
    back.src = sc.src;
    back.classList.remove("show");
  }
  if (tombArt.complete && tombArt.naturalWidth) paintSceneFill();
  lanternField.resize();

  const place = (el, box) => {
    el.style.left = box.x * 100 + "%";
    el.style.top = box.y * 100 + "%";
    el.style.width = box.w * 100 + "%";
    el.style.height = box.h * 100 + "%";
  };
  place($("#tomb-hit"), props ? props.tomb : sc.tomb);
  place($("#mic-hit"), props ? props.mic : sc.mic);
  place($("#mail-hit"), props ? props.mail : sc.mail);
  $("#mic-img").src = BASE + "assets/mic-stand.webp";
  $("#mail-img").src = BASE + "assets/mailbox.webp";
  const tombBox = props ? props.tomb : sc.tomb;
  stage.style.setProperty("--tomb-x", (tombBox.x + tombBox.w / 2) * 100 + "%");
  stage.style.setProperty("--tomb-y", (tombBox.y + tombBox.h / 2) * 100 + "%");

  const shards = $("#shards");
  shards.innerHTML = "";
  sc.shards.forEach((sh, index) => {
    const el = document.createElement(sh.interactive ? "button" : "div");
    el.className = "shard" + (sh.interactive ? " interactive" : "");
    if (sh.interactive) {
      el.type = "button";
      el.setAttribute("aria-label", T("shardAria"));
      el.addEventListener("click", openPuzzle);
    }
    let box = sh;
    if (props) {
      const spread = (index - 2) * props.shard.w * 0.42;
      box = {
        x: props.shard.x + spread / placed.dw,
        y: props.shard.y + (index % 2) * 0.012,
        w: sh.interactive ? props.shard.w : props.shard.w * 0.62,
      };
    }
    el.style.left = box.x * 100 + "%";
    el.style.top = box.y * 100 + "%";
    el.style.width = box.w * 100 + "%";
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

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function stopIntroFill() {
  window.clearTimeout(introFillTimer);
  introFillTimer = 0;
}

function paintEdgeFill(canvas, source, viewW, viewH, fill, frame) {
  if (!canvas || !source) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(viewW * dpr));
  canvas.height = Math.max(1, Math.round(viewH * dpr));
  canvas.style.width = viewW + "px";
  canvas.style.height = viewH + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, viewW, viewH);
  const sw = source.videoWidth || source.naturalWidth || 0;
  const sh = source.videoHeight || source.naturalHeight || 0;
  if (!sw || !sh || !frame) return;
  const { ox, oy, dw, dh } = frame;
  ctx.drawImage(source, ox, oy, dw, dh);
  const feather = 42;
  if (ox > 0.5) {
    ctx.save();
    ctx.filter = "blur(18px)";
    ctx.drawImage(source, 0, 0, Math.max(2, sw * 0.04), sh, -24, oy - 10, ox + feather + 36, dh + 20);
    ctx.restore();
  }
  if (ox + dw < viewW - 0.5) {
    ctx.save();
    ctx.filter = "blur(18px)";
    const edge = Math.max(2, sw * 0.04);
    ctx.drawImage(source, sw - edge, 0, edge, sh, ox + dw - feather - 10, oy - 10, viewW - (ox + dw) + feather + 36, dh + 20);
    ctx.restore();
  }
  if (oy > 0.5) {
    ctx.save();
    ctx.filter = "blur(16px)";
    ctx.drawImage(source, 0, 0, sw, 1, ox - 8, -20, dw + 16, oy + feather + 28);
    ctx.restore();
  }
  if (oy + dh < viewH - 0.5) {
    ctx.save();
    ctx.filter = "blur(16px)";
    ctx.drawImage(source, 0, sh - 1, sw, 1, ox - 8, oy + dh - feather - 8, dw + 16, viewH - (oy + dh) + feather + 28);
    ctx.restore();
  }
}

function paintIntroFill() {
  const canvas = $("#intro-fill");
  if (!canvas || intro.classList.contains("hidden") || !(intro.classList.contains("portrait") || intro.classList.contains("contain"))) return;
  const box = layoutBox(intro);
  const viewW = box.shellW;
  const viewH = box.shellH;
  if (introVideo.readyState < 2) {
    paintEdgeFill(canvas, null, viewW, viewH, "#1a100c", null);
    return;
  }
  const vw = introVideo.videoWidth || 1280;
  const vh = introVideo.videoHeight || 720;
  const scale = Math.min(box.width / vw, box.height / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  paintEdgeFill(canvas, introVideo, viewW, viewH, "#1a100c", {
    ox: box.left + (box.width - dw) / 2,
    oy: box.top + (box.height - dh) / 2,
    dw,
    dh,
  });
}

function introUsesContain() {
  const view = visibleViewport();
  return view.height > view.width || isMobileLandscape();
}

function layoutIntro() {
  const view = visibleViewport();
  const portrait = view.height > view.width;
  const contain = introUsesContain();
  intro.classList.toggle("portrait", portrait);
  intro.classList.toggle("contain", contain);
  coverShell(intro);
  if (!contain) {
    introVideo.style.width = "";
    introVideo.style.height = "";
    introVideo.style.left = "";
    introVideo.style.top = "";
    introVideo.style.position = "";
    introVideo.style.transform = "";
    return;
  }
  const box = layoutBox(intro);
  const vw = introVideo.videoWidth || 1280;
  const vh = introVideo.videoHeight || 720;
  const scale = Math.min(box.width / vw, box.height / vh);
  const w = vw * scale;
  const h = vh * scale;
  introVideo.style.position = "absolute";
  introVideo.style.width = w + "px";
  introVideo.style.height = h + "px";
  introVideo.style.left = box.left + (box.width - w) / 2 + "px";
  introVideo.style.top = box.top + (box.height - h) / 2 + "px";
  introVideo.style.transform = "none";
  paintIntroFill();
}

function startIntroFill() {
  stopIntroFill();
  const tick = () => {
    if (intro.classList.contains("hidden")) return;
    layoutIntro();
    introFillTimer = window.setTimeout(tick, 33);
  };
  tick();
}

function finishIntro() {
  window.clearTimeout(leaveTimer);
  stopIntroFill();
  introLeaving = false;
  $("#skip").classList.remove("hidden");
  introVideo.pause();
  intro.classList.add("hidden");
  intro.classList.remove("leaving", "bridging", "portrait", "contain");
  introVideo.style.opacity = "";
  intro.setAttribute("aria-hidden", "true");
  $("#bridge").classList.add("hidden");
  $$(".bridge-glyph").forEach((el) => el.remove());
  introVideo.style.transition = "";
}

function videoContentRect(video) {
  const r = video.getBoundingClientRect();
  const vw = video.videoWidth || 1280;
  const vh = video.videoHeight || 720;
  const contain = intro.classList.contains("portrait") || intro.classList.contains("contain") || getComputedStyle(video).objectFit === "contain";
  const scale = contain ? Math.min(r.width / vw, r.height / vh) : Math.max(r.width / vw, r.height / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  return { left: r.left + (r.width - dw) / 2, top: r.top + (r.height - dh) / 2, width: dw, height: dh, scale };
}

function extractCup999() {
  const w = introVideo.videoWidth || 1280;
  const h = introVideo.videoHeight || 720;
  const src = document.createElement("canvas");
  src.width = w;
  src.height = h;
  const sctx = src.getContext("2d");
  try { sctx.drawImage(introVideo, 0, 0, w, h); } catch { return null; }
  const img = sctx.getImageData(0, 0, w, h);
  const d = img.data;
  let minX = w, minY = h, maxX = 0, maxY = 0, found = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const whiteness = Math.min(d[i], d[i + 1], d[i + 2]);
      const alpha = whiteness >= 232 ? 1 : whiteness <= 206 ? 0 : (whiteness - 206) / 26;
      d[i] = 255;
      d[i + 1] = 255;
      d[i + 2] = 255;
      d[i + 3] = Math.round(alpha * 255);
      if (alpha > 0.2) {
        found = true;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!found) return null;
  sctx.putImageData(img, 0, 0);
  const pad = 4;
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  const bw = Math.min(w - x, maxX - minX + 1 + pad * 2);
  const bh = Math.min(h - y, maxY - minY + 1 + pad * 2);
  const crop = document.createElement("canvas");
  crop.width = bw;
  crop.height = bh;
  crop.getContext("2d").drawImage(src, x, y, bw, bh, 0, 0, bw, bh);
  return {
    canvas: crop,
    box: { x, y, w: bw, h: bh },
    frame: { w, h },
  };
}

function stoneCoverCanvas() {
  const art = tombArt;
  const nw = art.naturalWidth || 1280;
  const nh = art.naturalHeight || 720;
  const rx = 688;
  const ry = 244;
  const rw = 156;
  const rh = 64;
  const src = document.createElement("canvas");
  src.width = nw;
  src.height = nh;
  const sctx = src.getContext("2d");
  try { sctx.drawImage(art, 0, 0, nw, nh); } catch { return null; }
  const img = sctx.getImageData(rx, ry, rw, rh);
  const d = img.data;
  const original = new Uint8ClampedArray(d);
  const glyph = new Uint8Array(rw * rh);
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const i = (y * rw + x) * 4;
      const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      if (lum > 64) glyph[y * rw + x] = 1;
    }
  }
  const dilated = new Uint8Array(glyph);
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      if (!glyph[y * rw + x]) continue;
      for (let oy = -4; oy <= 4; oy++) {
        for (let ox = -4; ox <= 4; ox++) {
          const xx = x + ox;
          const yy = y + oy;
          if (xx < 0 || yy < 0 || xx >= rw || yy >= rh) continue;
          if (ox * ox + oy * oy <= 18) dilated[yy * rw + xx] = 1;
        }
      }
    }
  }
  const nearestStone = (x, y) => {
    for (let r = 1; r < 48; r++) {
      for (let oy = -r; oy <= r; oy++) {
        for (let ox = -r; ox <= r; ox++) {
          if (Math.abs(ox) !== r && Math.abs(oy) !== r) continue;
          const xx = x + ox;
          const yy = y + oy;
          if (xx < 0 || yy < 0 || xx >= rw || yy >= rh) continue;
          if (!dilated[yy * rw + xx]) return (yy * rw + xx) * 4;
        }
      }
    }
    return -1;
  };
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      if (!dilated[y * rw + x]) continue;
      const i = (y * rw + x) * 4;
      const j = nearestStone(x, y);
      if (j < 0) continue;
      d[i] = original[j];
      d[i + 1] = original[j + 1];
      d[i + 2] = original[j + 2];
    }
  }
  sctx.putImageData(img, rx, ry);
  const crop = document.createElement("canvas");
  crop.width = rw;
  crop.height = rh;
  crop.getContext("2d").drawImage(src, rx, ry, rw, rh, 0, 0, rw, rh);
  const fade = crop.getContext("2d");
  const mask = fade.getImageData(0, 0, rw, rh);
  const md = mask.data;
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const edge = Math.min(x, y, rw - 1 - x, rh - 1 - y);
      const a = edge >= 10 ? 255 : Math.round((edge / 10) * 255);
      md[(y * rw + x) * 4 + 3] = a;
    }
  }
  fade.putImageData(mask, 0, 0);
  return { canvas: crop, box: imageBoxToScreen(rx, ry, rw, rh) };
}

function extractTomb999() {
  const art = tombArt;
  const nw = art.naturalWidth || 1280;
  const nh = art.naturalHeight || 720;
  const src = document.createElement("canvas");
  src.width = nw;
  src.height = nh;
  const sctx = src.getContext("2d");
  try { sctx.drawImage(art, 0, 0, nw, nh); } catch { return null; }
  const rx = 692;
  const ry = 246;
  const rw = 150;
  const rh = 58;
  const img = sctx.getImageData(rx, ry, rw, rh);
  const d = img.data;
  let minX = rw, minY = rh, maxX = 0, maxY = 0, found = false;
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const i = (y * rw + x) * 4;
      const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      const alpha = lum >= 176 ? 1 : lum <= 148 ? 0 : (lum - 148) / 28;
      d[i] = 246;
      d[i + 1] = 240;
      d[i + 2] = 230;
      d[i + 3] = Math.round(alpha * 255);
      if (alpha > 0.18) {
        found = true;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!found) return null;
  sctx.putImageData(img, rx, ry);
  const pad = 3;
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  const bw = Math.min(rw - x, maxX - minX + 1 + pad * 2);
  const bh = Math.min(rh - y, maxY - minY + 1 + pad * 2);
  const crop = document.createElement("canvas");
  crop.width = bw;
  crop.height = bh;
  const cctx = crop.getContext("2d");
  cctx.drawImage(src, rx + x, ry + y, bw, bh, 0, 0, bw, bh);
  const cleaned = cctx.getImageData(0, 0, bw, bh);
  const px = cleaned.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 18) {
      px[i] = 0;
      px[i + 1] = 0;
      px[i + 2] = 0;
      px[i + 3] = 0;
    }
  }
  cctx.putImageData(cleaned, 0, 0);
  return { canvas: crop, box: { x: rx + x, y: ry + y, w: bw, h: bh } };
}

function placeGlyph(el, box) {
  el.style.left = box.left + "px";
  el.style.top = box.top + "px";
  el.style.width = box.width + "px";
  el.style.height = box.height + "px";
}

function fitGlyph(el, box, natW, natH) {
  const scale = Math.min(box.width / Math.max(1, natW), box.height / Math.max(1, natH));
  const width = natW * scale;
  const height = natH * scale;
  placeGlyph(el, {
    left: box.left + (box.width - width) / 2,
    top: box.top + (box.height - height) / 2,
    width,
    height,
  });
}

function imageBoxToScreen(x, y, w, h) {
  const stageBox = stage.getBoundingClientRect();
  const nw = tombArt.naturalWidth || 1280;
  const nh = tombArt.naturalHeight || 720;
  return {
    left: stageBox.left + (x / nw) * stageBox.width,
    top: stageBox.top + (y / nh) * stageBox.height,
    width: (w / nw) * stageBox.width,
    height: (h / nh) * stageBox.height,
  };
}

function tomb999ScreenBox() {
  return imageBoxToScreen(696, 246, 112, 52);
}

function waitIntroReady() {
  if (introVideo.readyState >= 2 && Number.isFinite(introVideo.duration) && introVideo.duration > 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      introVideo.removeEventListener("loadedmetadata", finish);
      introVideo.removeEventListener("loadeddata", finish);
      introVideo.removeEventListener("canplay", finish);
      resolve();
    };
    introVideo.addEventListener("loadedmetadata", finish);
    introVideo.addEventListener("loadeddata", finish);
    introVideo.addEventListener("canplay", finish);
    window.setTimeout(finish, 2200);
  });
}

function cupFrameWithout999(video) {
  const w = video.videoWidth || 1280;
  const h = video.videoHeight || 720;
  const hold = document.createElement("canvas");
  hold.width = w;
  hold.height = h;
  const ctx = hold.getContext("2d");
  ctx.drawImage(video, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  let r = 0, g = 0, b = 0, n = 0;
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const whiteness = Math.min(d[i], d[i + 1], d[i + 2]);
      if (whiteness > 118) mask[y * w + x] = 1;
      else if (d[i] > 110 && d[i + 1] < 90 && d[i + 2] < 90 && d[i] > d[i + 1] + 40) {
        r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      }
    }
  }
  const rr = n ? r / n : 176;
  const rg = n ? g / n : 42;
  const rb = n ? b / n : 38;
  const dilated = new Uint8Array(mask);
  const radius = 7;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let oy = -radius; oy <= radius; oy++) {
        const yy = y + oy;
        if (yy < 0 || yy >= h) continue;
        for (let ox = -radius; ox <= radius; ox++) {
          const xx = x + ox;
          if (xx < 0 || xx >= w) continue;
          if (ox * ox + oy * oy <= radius * radius) dilated[yy * w + xx] = 1;
        }
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!dilated[y * w + x]) continue;
      const i = (y * w + x) * 4;
      d[i] = rr;
      d[i + 1] = rg;
      d[i + 2] = rb;
    }
  }
  ctx.putImageData(img, 0, 0);
  return hold;
}

function seekIntroEnd() {
  return new Promise((resolve) => {
    const d = introVideo.duration;
    if (!Number.isFinite(d) || d <= 0) { resolve(); return; }
    const target = Math.max(0, d - 0.04);
    if (introVideo.readyState >= 2 && Math.abs(introVideo.currentTime - target) < 0.08) {
      resolve();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      introVideo.removeEventListener("seeked", finish);
      resolve();
    };
    introVideo.addEventListener("seeked", finish);
    try { introVideo.currentTime = target; } catch { finish(); }
    window.setTimeout(finish, 900);
  });
}

function waitForImage(img) {
  if (img.complete && img.naturalWidth) return Promise.resolve();
  return new Promise((resolve) => {
    img.onload = () => resolve();
    img.onerror = () => resolve();
  });
}

async function bridgeIntroToTomb() {
  introVideo.pause();
  showTomb();
  tomb.classList.add("arriving");
  intro.classList.add("bridging");
  await waitForImage(tombArt);
  const cup = extractCup999();
  const carved = extractTomb999();
  const videoBox = videoContentRect(introVideo);
  const frameEl = document.createElement("img");
  frameEl.className = "bridge-glyph bridge-frame";
  frameEl.alt = "";
  const cupEl = document.createElement("img");
  cupEl.className = "bridge-glyph bridge-letter";
  cupEl.alt = "";
  const carvedEl = document.createElement("img");
  carvedEl.className = "bridge-glyph bridge-letter";
  carvedEl.alt = "";
  carvedEl.style.opacity = "0";
  const coverEl = document.createElement("img");
  coverEl.className = "bridge-glyph bridge-cover";
  coverEl.alt = "";
  coverEl.style.opacity = "0";
  coverEl.style.background = "transparent";
  const startFrame = {
    left: videoBox.left,
    top: videoBox.top,
    width: videoBox.width,
    height: videoBox.height,
  };
  const glyphStart = cup ? {
    left: videoBox.left + cup.box.x * videoBox.scale,
    top: videoBox.top + cup.box.y * videoBox.scale,
    width: cup.box.w * videoBox.scale,
    height: cup.box.h * videoBox.scale,
  } : startFrame;
  const cover = stoneCoverCanvas();
  const end = carved ? imageBoxToScreen(carved.box.x, carved.box.y, carved.box.w, carved.box.h) : tomb999ScreenBox();
  if (cup && cover) {
    const hold = cupFrameWithout999(introVideo);
    frameEl.src = hold.toDataURL("image/jpeg", 0.94);
    cupEl.src = cup.canvas.toDataURL("image/png");
    carvedEl.src = (carved ? carved.canvas : cup.canvas).toDataURL("image/png");
    coverEl.src = cover.canvas.toDataURL("image/png");
    placeGlyph(frameEl, startFrame);
    fitGlyph(cupEl, glyphStart, cup.box.w, cup.box.h);
    fitGlyph(carvedEl, glyphStart, carved ? carved.box.w : cup.box.w, carved ? carved.box.h : cup.box.h);
    placeGlyph(coverEl, cover.box);
    cupEl.style.transformOrigin = "center center";
    carvedEl.style.transformOrigin = "center center";
    document.body.appendChild(frameEl);
    document.body.appendChild(coverEl);
    document.body.appendChild(cupEl);
    await Promise.all([waitForImage(frameEl), waitForImage(cupEl), waitForImage(carvedEl), waitForImage(coverEl)]);
    introVideo.style.transition = "none";
    introVideo.style.opacity = "0";
  }
  audio.startAmbience();
  audio.fadeAmbience(1, 2600);
  fadeMedia(introVideo, 0, 2200);
  await wait(180);
  frameEl.style.transition = "opacity 1500ms ease";
  frameEl.style.opacity = "0";
  const t0 = performance.now();
  const dur = 2100;
  await new Promise((resolve) => {
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = p * p * (3 - 2 * p);
      if (cup && cover) {
        fitGlyph(cupEl, glyphStart, cup.box.w, cup.box.h);
        const fade = Math.max(0, Math.min(1, (p - 0.42) / 0.5));
        cupEl.style.transform = "";
        cupEl.style.opacity = String(1 - fade);
        coverEl.style.opacity = "0";
      }
      if (p < 1) window.setTimeout(() => tick(performance.now()), 33);
      else resolve();
    };
    tick(performance.now());
  });
  frameEl.remove();
  if (cup && cover) {
    cupEl.style.opacity = "0";
    coverEl.remove();
    cupEl.remove();
    carvedEl.remove();
  }
  tomb.classList.remove("arriving");
  finishIntro();
  if (allDone()) maybeGatherLanterns();
}

async function leaveIntro() {
  if (introLeaving || intro.classList.contains("hidden")) return;
  introLeaving = true;
  $("#skip").classList.add("hidden");
  introVideo.pause();
  await waitIntroReady();
  await seekIntroEnd();
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await wait(1000);
  await bridgeIntroToTomb();
}

function playIntro() {
  gate.classList.add("hidden");
  tomb.classList.add("hidden");
  intro.classList.remove("hidden", "leaving", "bridging");
  intro.setAttribute("aria-hidden", "false");
  introVideo.style.opacity = "1";
  introVideo.src = BASE + "assets/intro-anime.mp4";
  armInlineVideo(introVideo);
  introVideo.currentTime = 0;
  introVideo.play().catch(() => {
    window.setTimeout(() => { if (introVideo.paused && !introLeaving) leaveIntro(); }, 1800);
  });
  startIntroFill();
}

function showTomb() {
  puzzleEl.classList.add("hidden");
  puzzleEl.classList.remove("open");
  tribute.classList.add("hidden");
  tribute.classList.remove("open");
  finale.classList.add("hidden");
  finale.classList.remove("open");
  tomb.classList.remove("hidden", "rising", "tribute-open");
  $("#scene-veil").classList.remove("show");
  stage.style.transform = "";
  stage.classList.remove("camera");
  layoutScene();
  restoreLanterns();
  lanternField.resize();
  prepareTributeClip();
  updateHint();
  updateNowPlaying();
  audio.startAmbience();
  audio.fadeAmbience(1, 800);
  syncSongPlayback();
  if (allDone() && intro.classList.contains("hidden")) maybeGatherLanterns();
}

function shardScreenOrigin() {
  const shard = $(".shard.interactive");
  const stageBox = stage.getBoundingClientRect();
  if (!shard) return { x: 50, y: 84 };
  const r = shard.getBoundingClientRect();
  return {
    x: ((r.left + r.width / 2 - stageBox.left) / stageBox.width) * 100,
    y: ((r.top + r.height / 2 - stageBox.top) / stageBox.height) * 100,
  };
}

function albumPlate() {
  let plate = $("#album-rise");
  if (!plate) {
    plate = document.createElement("img");
    plate.id = "album-rise";
    plate.className = "album-rise hidden";
    plate.alt = "";
    document.body.appendChild(plate);
  }
  return plate;
}

function placePlate(plate, box) {
  plate.style.left = box.left + "px";
  plate.style.top = box.top + "px";
  plate.style.width = box.width + "px";
  plate.style.height = box.height + "px";
}

function shardScreenBox() {
  const shard = $(".shard.interactive");
  if (!shard) return { left: window.innerWidth * 0.42, top: window.innerHeight * 0.72, width: 120, height: 80 };
  const r = shard.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

function albumOpenBox() {
  const w = Math.min(460, window.innerWidth * 0.46);
  const h = w * 0.8;
  return { left: (window.innerWidth - w) / 2, top: (window.innerHeight - h) / 2, width: w, height: h };
}

function cameraIntoShard() {
  const shard = $(".shard.interactive");
  const stageBox = stage.getBoundingClientRect();
  if (!shard) {
    stage.classList.add("camera");
    stage.style.transformOrigin = "50% 84%";
    stage.style.transform = "scale(3.2)";
    return;
  }
  const r = shard.getBoundingClientRect();
  const originX = ((r.left + r.width / 2 - stageBox.left) / stageBox.width) * 100;
  const originY = ((r.top + r.height / 2 - stageBox.top) / stageBox.height) * 100;
  const scale = window.innerWidth < 760 ? 2.7 : 3.5;
  const dx = window.innerWidth / 2 - (r.left + r.width / 2);
  const dy = window.innerHeight / 2 - (r.top + r.height / 2);
  stage.classList.add("camera");
  stage.style.transformOrigin = originX + "% " + originY + "%";
  stage.style.transform = "translate(" + dx + "px, " + dy + "px) scale(" + scale + ")";
}

async function openPuzzle() {
  if (puzzleBusy) return;
  puzzleBusy = true;
  cameraIntoShard();
  await wait(1100);
  const plate = albumPlate();
  const album = ALBUMS[state.album] || ALBUMS[0];
  plate.src = BASE + album.cover;
  plate.classList.remove("hidden");
  plate.style.transition = "none";
  plate.style.opacity = "1";
  placePlate(plate, shardScreenBox());
  await wait(33);
  plate.style.transition = "left 900ms ease, top 900ms ease, width 900ms ease, height 900ms ease";
  placePlate(plate, albumOpenBox());
  await wait(920);
  puzzleEl.classList.remove("hidden");
  puzzle.render();
  plate.style.transition = "opacity 520ms ease";
  plate.style.opacity = "0";
  requestAnimationFrame(() => puzzleEl.classList.add("open"));
  await wait(540);
  plate.classList.add("hidden");
  puzzleBusy = false;
}

async function closePuzzle() {
  if (puzzleBusy) return;
  puzzleBusy = true;
  const plate = albumPlate();
  const album = ALBUMS[state.album] || ALBUMS[0];
  plate.src = BASE + album.cover;
  plate.classList.remove("hidden");
  plate.style.transition = "none";
  plate.style.opacity = "1";
  placePlate(plate, albumOpenBox());
  puzzleEl.classList.remove("open");
  await wait(700);
  puzzleEl.classList.add("hidden");
  plate.style.transition = "left 700ms ease, top 700ms ease, width 700ms ease, height 700ms ease";
  placePlate(plate, shardScreenBox());
  await wait(720);
  plate.style.transition = "opacity 240ms ease";
  plate.style.opacity = "0";
  await wait(240);
  plate.classList.add("hidden");
  stage.style.transform = "";
  await wait(1100);
  stage.classList.remove("camera");
  puzzleBusy = false;
  updateHint();
  if (allDone()) maybeGatherLanterns();
}

function armTributeAudio() {
  tributeVideo.muted = !!state.muted;
  tributeVideo.defaultMuted = !!state.muted;
  tributeVideo.volume = state.muted ? 0 : 1;
  armInlineVideo(tributeVideo);
}

function prepareTributeClip() {
  const src = BASE + "assets/official-tribute.mp4";
  if (tributeVideo.getAttribute("src") !== src) tributeVideo.src = src;
  tributeVideo.preload = "auto";
  tributeVideo.controls = false;
  tributeVideo.removeAttribute("controls");
  armTributeAudio();
}

async function playTribute() {
  audio.duck();
  audio.fadeAmbience(0.15, 700);
  tomb.classList.add("tribute-open");
  $("#scene-veil").classList.add("show");
  tribute.classList.remove("hidden");
  tribute.setAttribute("aria-hidden", "false");
  prepareTributeClip();
  try { tributeVideo.currentTime = 0; } catch {}
  const playNow = tributeVideo.play();
  requestAnimationFrame(() => tribute.classList.add("open"));
  try {
    await playNow;
  } catch {
    try {
      await waitForImage(tombArt);
      armTributeAudio();
      await tributeVideo.play();
    } catch {
      endTribute();
    }
  }
}

async function endTribute() {
  if (tributeClosing || tribute.classList.contains("hidden")) return;
  tributeClosing = true;
  tributeVideo.pause();
  tribute.classList.remove("open");
  await wait(280);
  tribute.classList.add("hidden");
  tribute.setAttribute("aria-hidden", "true");
  tomb.classList.remove("tribute-open");
  $("#scene-veil").classList.remove("show");
  audio.unduck();
  audio.fadeAmbience(1, 800);
  tributeClosing = false;
}

function tributeContainsPoint(x, y) {
  const r = tributeVideo.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

const LANTERN_SPOTS = [
  { x: 0.80, y: 0.40, depth: 0.92, scale: 1.18 },
  { x: 0.86, y: 0.32, depth: 0.58, scale: 0.86 },
  { x: 0.74, y: 0.34, depth: 0.74, scale: 1.02 },
  { x: 0.91, y: 0.42, depth: 0.8, scale: 1.08 },
  { x: 0.77, y: 0.46, depth: 1.0, scale: 1.28 },
  { x: 0.84, y: 0.24, depth: 0.42, scale: 0.7 },
  { x: 0.93, y: 0.30, depth: 0.5, scale: 0.76 },
  { x: 0.70, y: 0.28, depth: 0.38, scale: 0.64 },
  { x: 0.88, y: 0.20, depth: 0.34, scale: 0.58 },
  { x: 0.72, y: 0.40, depth: 0.66, scale: 0.94 },
  { x: 0.95, y: 0.38, depth: 0.7, scale: 0.9 },
  { x: 0.82, y: 0.48, depth: 0.96, scale: 1.22 },
];

const lanternField = createLanternField($("#lanterns"));
const lanternCarry = createLanternCarry();

function lanternAnchor(x, y) {
  if (!lastPlaced) return { x, y };
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  if (sceneKey === "port") {
    const sx = viewW * (0.58 + (x - 0.7) * 0.7);
    const sy = viewH * (0.22 + (y - 0.2) * 0.55);
    return {
      x: (sx - lastPlaced.ox) / lastPlaced.dw,
      y: (sy - lastPlaced.oy) / lastPlaced.dh,
    };
  }
  if (tomb.classList.contains("mobile-land")) {
    return {
      x: (lastPlaced.ox + x * lastPlaced.dw) / viewW,
      y: (lastPlaced.oy + y * lastPlaced.dh) / viewH,
    };
  }
  return { x, y };
}

function spawnLantern(x, y, lit = true, extra = {}) {
  lanternField.resize();
  const spot = lanternAnchor(x, y);
  return lanternField.add(spot.x, spot.y, { lit, ...extra });
}

function restoreLanterns() {
  lanternField.clear();
  lanternField.resize();
  if (state.sealFlipped) spawnLantern(0.845, 0.36, true, { depth: 0.78, scale: 1.04, seed: 3 });
  if (state.lanternsGathered) {
    LANTERN_SPOTS.forEach((spot, i) => spawnLantern(spot.x, spot.y, true, { ...spot, seed: i + 11 }));
  }
  if (lanternField.count) lanternField.start();
}

async function maybeGatherLanterns() {
  if (!allDone() || state.lanternsGathered || gathering) return;
  if (tomb.classList.contains("hidden") || !puzzleEl.classList.contains("hidden")) return;
  gathering = true;
  tomb.classList.add("complete");
  updateHint();
  await wait(700);
  lanternField.clear();
  lanternField.resize();
  if (state.sealFlipped) spawnLantern(0.845, 0.36, true, { depth: 0.78, scale: 1.04, seed: 3 });
  for (const [i, spot] of LANTERN_SPOTS.entries()) {
    spawnLantern(spot.x, spot.y, false, { ...spot, seed: i + 11 });
    await wait(380);
  }
  state.lanternsGathered = true;
  save();
  gathering = false;
  updateHint();
  await wait(1600);
  if (!state.passIssued && !finaleStarted) {
    state.passIssued = true;
    save();
    await openPass();
    updateHint();
  }
}

function letterFromMailbox() {
  const card = $("#letter-card");
  const mail = $("#mail-hit").getBoundingClientRect();
  card.classList.remove("rising");
  card.style.transition = "none";
  card.style.opacity = "0.15";
  card.style.transform = "translate(" + ((mail.left + mail.width / 2) - window.innerWidth / 2) + "px, " + ((mail.top + mail.height / 2) - window.innerHeight / 2) + "px) scale(0.16)";
  requestAnimationFrame(() => {
    card.style.transition = "transform 720ms ease, opacity 720ms ease";
    card.style.opacity = "1";
    card.style.transform = "";
  });
}

function openLetter() {
  if (state.passIssued) {
    openPass();
    return;
  }
  const layer = $("#letter-layer");
  const card = $("#letter-card");
  card.classList.remove("rising");
  $("#letter-kicker").textContent = T("letterKicker");
  $("#letter-body").textContent = T("letterBody");
  $("#seal-hint").textContent = state.sealFlipped ? T("sealFlipped") : T("sealHint");
  $("#seal-btn").textContent = T("sealBtn");
  const seal = $("#seal");
  const num = $("#seal-num");
  if (state.sealFlipped) {
    seal.classList.add("done");
    seal.style.transform = "rotate(180deg)";
    num.style.transform = "rotate(-180deg)";
    num.textContent = "999";
    $("#seal-btn").classList.add("hidden");
  } else {
    seal.classList.remove("done");
    seal.style.transform = "";
    num.style.transform = "";
    num.textContent = "666";
    $("#seal-btn").classList.remove("hidden");
    bindSeal();
  }
  layer.classList.remove("hidden");
  layer.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => {
    layer.classList.add("open");
    letterFromMailbox();
  });
}

function closeLetter() {
  const layer = $("#letter-layer");
  const card = $("#letter-card");
  layer.classList.remove("open");
  window.setTimeout(() => {
    layer.classList.add("hidden");
    layer.setAttribute("aria-hidden", "true");
    card.classList.remove("rising");
    card.style.transform = "";
    card.style.opacity = "";
  }, 500);
}

async function flipSeal() {
  if (state.sealFlipped) return;
  state.sealFlipped = true;
  save();
  const seal = $("#seal");
  seal.classList.add("done");
  seal.style.transform = "rotate(180deg)";
  $("#seal-num").style.transform = "rotate(-180deg)";
  $("#seal-num").textContent = "999";
  $("#seal-btn").classList.add("hidden");
  $("#seal-hint").textContent = T("sealFlipped");
  await wait(700);
  const card = $("#letter-card");
  const stageBox = stage.getBoundingClientRect();
  const lanternSpot = lanternAnchor(0.845, 0.36);
  const targetX = stageBox.left + stageBox.width * lanternSpot.x;
  const targetY = stageBox.top + stageBox.height * lanternSpot.y;
  const cardBox = card.getBoundingClientRect();
  const dx = targetX - (cardBox.left + cardBox.width / 2);
  const dy = targetY - (cardBox.top + cardBox.height / 2);
  card.style.transition = "transform 900ms ease, opacity 900ms ease";
  card.style.transform = "translate(" + dx + "px, " + dy + "px) scale(0.12)";
  card.style.opacity = "0";
  await wait(920);
  closeLetter();
  spawnLantern(0.845, 0.36, true);
}

function bindSeal() {
  if (sealBound) return;
  sealBound = true;
  const seal = $("#seal");
  const num = $("#seal-num");
  let rot = 0;
  let drag = null;
  const apply = () => {
    const r = Math.max(0, Math.min(180, rot));
    seal.style.transform = "rotate(" + r + "deg)";
    num.style.transform = "rotate(" + -r + "deg)";
  };
  const finish = () => {
    if (rot >= 150) { rot = 180; apply(); flipSeal(); }
  };
  seal.addEventListener("pointerdown", (e) => {
    if (state.sealFlipped) return;
    const r = seal.getBoundingClientRect();
    drag = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, rot0: rot, x0: e.clientX, moved: false };
    drag.a0 = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx);
    try { seal.setPointerCapture(e.pointerId); } catch {}
  });
  seal.addEventListener("pointermove", (e) => {
    if (!drag || state.sealFlipped) return;
    if (Math.abs(e.clientX - drag.x0) > 4) drag.moved = true;
    const a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx);
    let d = (a - drag.a0) * 180 / Math.PI;
    if (d < -180) d += 360;
    rot = Math.max(0, Math.min(180, drag.rot0 + Math.abs(d)));
    apply();
  });
  const up = () => {
    if (!drag) return;
    const wasTap = !drag.moved;
    drag = null;
    if (wasTap && !state.sealFlipped) { rot = Math.min(180, rot + 60); apply(); }
    finish();
  };
  seal.addEventListener("pointerup", up);
  seal.addEventListener("pointercancel", () => { drag = null; });
  $("#seal-btn").addEventListener("click", () => {
    if (state.sealFlipped) return;
    rot = Math.min(180, rot + 60);
    apply();
    finish();
  });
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

function containMap(srcW, srcH, dstW, dstH) {
  const scale = Math.min(dstW / srcW, dstH / srcH);
  const dw = srcW * scale;
  const dh = srcH * scale;
  return { scale, dw, dh, ox: (dstW - dw) / 2, oy: (dstH - dh) / 2 };
}

const FINALE_CROP = 1.06;

function finaleFrame(video) {
  const parent = video && video.parentElement;
  return parent && parent.classList.contains("finale-frame") ? parent : video;
}

function placeFinaleVideo(video, box) {
  const frame = finaleFrame(video);
  if (!frame) return;
  if (!box) {
    frame.style.left = "";
    frame.style.top = "";
    frame.style.width = "";
    frame.style.height = "";
    if (video && video !== frame) {
      video.style.left = "";
      video.style.top = "";
      video.style.width = "";
      video.style.height = "";
    }
    return;
  }
  frame.style.left = box.ox + "px";
  frame.style.top = box.oy + "px";
  frame.style.width = box.dw + "px";
  frame.style.height = box.dh + "px";
  if (video && video !== frame) {
    video.style.left = "0px";
    video.style.top = "0px";
    video.style.width = "100%";
    video.style.height = "100%";
  }
}

function paintFinaleFill() {
  const canvas = $("#finale-fill");
  if (!canvas || !finale.classList.contains("contain")) {
    if (canvas) canvas.style.display = "none";
    return;
  }
  canvas.style.display = "block";
  const box = layoutBox(finale);
  const viewW = box.shellW;
  const viewH = box.shellH;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(viewW * dpr));
  canvas.height = Math.max(1, Math.round(viewH * dpr));
  canvas.style.width = viewW + "px";
  canvas.style.height = viewH + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#070b14";
  ctx.fillRect(0, 0, viewW, viewH);
}

function layoutFinale() {
  const mobileLand = isMobileLandscape();
  finale.classList.toggle("contain", mobileLand);
  coverShell(finale);
  let scale;
  let ox;
  let oy;
  if (mobileLand) {
    const box = layoutBox(finale);
    const map = containMap(LANTERN.w, LANTERN.h, box.width, box.height);
    map.ox += box.left;
    map.oy += box.top;
    scale = map.scale;
    ox = map.ox;
    oy = map.oy;
    placeFinaleVideo(lanternVideo, map);
    const legoW = legoVideo.videoWidth || 1280;
    const legoH = legoVideo.videoHeight || 720;
    const lego = containMap(legoW, legoH, map.dw, map.dh);
    placeFinaleVideo(legoVideo, { dw: lego.dw, dh: lego.dh, ox: map.ox + lego.ox, oy: map.oy + lego.oy });
    paintFinaleFill();
  } else {
    const map = coverMap(LANTERN.w, LANTERN.h, window.innerWidth, window.innerHeight);
    scale = map.scale * FINALE_CROP;
    const dw = LANTERN.w * scale;
    const dh = LANTERN.h * scale;
    ox = (window.innerWidth - dw) / 2;
    oy = (window.innerHeight - dh) / 2;
    placeFinaleVideo(lanternVideo, null);
    placeFinaleVideo(legoVideo, null);
    paintFinaleFill();
  }
  const cx = ox + LANTERN.cx * scale;
  const cy = oy + LANTERN.cy * scale;
  const r = LANTERN.r * scale;
  finaleHorizon = { cx, cy, r };
  const cover = $("#earth-limb-cover");
  cover.style.background = `radial-gradient(circle ${r + 28}px at ${cx}px ${cy}px, #070b14 0, #070b14 ${Math.max(0, r + 6)}px, transparent ${r + 42}px)`;
  earth.setHorizon({ cx, cy, r });
  earth.resize();
  syncEarthLimbCover();
}

let finaleHorizon = null;

function applyFinaleMask(zoom) {
  if (!finaleHorizon) return;
  const { cx, cy, r } = finaleHorizon;
  const hole = r * (1 - Math.min(1, Math.max(0, zoom) * 1.45));
  const mask = hole < 2
    ? "none"
    : `radial-gradient(circle ${hole}px at ${cx}px ${cy}px, transparent 0, transparent ${Math.max(0, hole - 2)}px, #000 ${hole + 16}px)`;
  legoVideo.style.webkitMaskImage = mask;
  legoVideo.style.maskImage = mask;
}

function syncEarthLimbCover() {
  const cover = $("#earth-limb-cover");
  if (!cover) return;
  const zoom = typeof earth.getZoom === "function" ? earth.getZoom() : 0;
  cover.style.opacity = String(Math.min(1, Math.max(0, zoom) * 1.55));
  applyFinaleMask(zoom);
}

let limbCoverRaf = 0;
function startLimbCoverLoop() {
  if (limbCoverRaf) return;
  const tick = () => {
    if (finale.classList.contains("hidden")) {
      limbCoverRaf = 0;
      syncEarthLimbCover();
      return;
    }
    syncEarthLimbCover();
    limbCoverRaf = requestAnimationFrame(tick);
  };
  limbCoverRaf = requestAnimationFrame(tick);
}

function stopLimbCoverLoop() {
  if (limbCoverRaf) cancelAnimationFrame(limbCoverRaf);
  limbCoverRaf = 0;
  const cover = $("#earth-limb-cover");
  if (cover) cover.style.opacity = "0";
  applyFinaleMask(0);
}

function fadeMedia(el, to, ms = 900) {
  const from = el.volume;
  const t0 = performance.now();
  const tick = () => {
    const p = Math.min(1, (performance.now() - t0) / ms);
    el.volume = from + (to - from) * p;
    if (p < 1) window.setTimeout(tick, 33);
  };
  tick();
}

function applyVideoMute() {
  lanternVideo.muted = state.muted;
  legoVideo.muted = state.muted;
  introVideo.muted = state.muted;
  armTributeAudio();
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
  if (!allDone() || !state.lanternsGathered || finaleStarted || gathering) return;
  if (!state.passIssued || !$("#pass-modal").classList.contains("hidden")) return;
  finaleStarted = true;
  audio.duck();
  audio.fadeAmbience(0, 1200);
  earth.load();
  const risingLanterns = lanternField.snapshot();
  lanternField.rise();
  tomb.classList.add("rising");
  await wait(700);
  finale.classList.remove("hidden");
  startLimbCoverLoop();
  $("#finale-ui").classList.add("hidden");
  legoVideo.classList.remove("show");
  $("#earth").classList.remove("show");
  lanternVideo.style.opacity = "0";
  lanternVideo.src = BASE + "assets/lanterns-finale-v2.mp4";
  legoVideo.src = BASE + "assets/lego-landscape.mp4";
  armInlineVideo(lanternVideo);
  armInlineVideo(legoVideo);
  legoVideo.muted = state.muted;
  legoVideo.volume = 0;
  lanternVideo.muted = state.muted;
  lanternVideo.volume = 0;
  legoVideo.loop = true;
  layoutFinale();
  requestAnimationFrame(() => layoutFinale());
  lanternVideo.currentTime = 0;
  requestAnimationFrame(() => finale.classList.add("open"));
  lanternCarry.play(risingLanterns);
  lanternVideo.style.transition = "opacity 1400ms ease";
  try { await lanternVideo.play(); } catch { revealEarth(); }
  lanternVideo.style.opacity = "1";
  fadeMedia(lanternVideo, state.muted ? 0 : state.volume, 1200);
  await wait(1400);
  tomb.classList.add("hidden");
  tomb.classList.remove("rising");
}

async function revealEarth() {
  lanternVideo.style.opacity = "1";
  legoVideo.classList.add("show");
  layoutFinale();
  fadeMedia(lanternVideo, 0, 1200);
  legoVideo.volume = 0;
  legoVideo.play().catch(() => {});
  fadeMedia(legoVideo, state.muted ? 0 : state.volume, 1400);
  await wait(700);
  $("#earth").classList.add("show");
  await earth.load();
  layoutFinale();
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

async function ensurePassNumber() {
  if (skipLight) return state.passNumber || null;
  const claimed = await claimVigil({ skip: false });
  if (claimed && claimed.ok && claimed.number) {
    state.passNumber = claimed.number;
    save();
    return claimed.number;
  }
  return state.passNumber || null;
}

async function openPass() {
  const now = new Date();
  const number = await ensurePassNumber();
  let country = (state.finale && state.finale.country) || countryName(guessCountryFromTimezone(), lang);
  let countryLights = state.finale && state.finale.countryLights != null ? state.finale.countryLights : null;
  if (countryLights == null) {
    const stats = await getStats();
    const code = stats.detectedCountry || guessCountryFromTimezone();
    country = countryName(code, lang);
    const row = (stats.countries || []).find((c) => c.code === code);
    countryLights = stats.offline ? null : (row ? row.count : 0);
  }
  const passOpts = {
    number,
    country,
    countryLights: countryLights == null ? "—" : countryLights,
    date: now.toLocaleDateString(lang),
    time: now.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }),
    stamps: state.done,
    text: T("pass"),
    tribute: (T("pass") && T("pass").quote) || "Long Live 999",
  };
  const landscapePass = isMobileLandscape();
  const blob = landscapePass ? await renderVigilPassLandscape(passOpts) : await renderVigilPass(passOpts);
  const url = URL.createObjectURL(blob);
  $("#pass-img").src = url;
  $("#pass-img").dataset.land = landscapePass ? "1" : "0";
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
    state.playingSong = ALBUMS[i].id;
    state.songOn = true;
    save();
    syncSongPlayback();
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

function syncRotatePrompt() {
  const prompt = $("#rotate-prompt");
  const show = isMobilePortrait();
  prompt.classList.toggle("hidden", !show);
  prompt.setAttribute("aria-hidden", show ? "false" : "true");
}

function refreshViewport() {
  syncMobileClasses();
  syncRotatePrompt();
  coverShell($("#gate"));
  coverShell($("#puzzle"));
  coverShell(tribute);
  if (!intro.classList.contains("hidden")) layoutIntro();
  if (!tomb.classList.contains("hidden")) {
    layoutScene();
    restoreLanterns();
    lanternField.resize();
  }
  if (!finale.classList.contains("hidden")) layoutFinale();
  if (!puzzleEl.classList.contains("hidden")) puzzle.render();
  const passImg = $("#pass-img");
  if (!$("#pass-modal").classList.contains("hidden") && passImg.dataset.land !== (isMobileLandscape() ? "1" : "0")) {
    openPass();
  }
}

function scheduleViewportRefresh() {
  refreshViewport();
  window.setTimeout(refreshViewport, 80);
  window.setTimeout(refreshViewport, 240);
  window.setTimeout(refreshViewport, 520);
}

$("#rotate-enter").addEventListener("click", async () => {
  await tryLockLandscape();
  syncRotatePrompt();
});
$("#enter").addEventListener("click", async () => {
  if (isMobilePortrait()) {
    await tryLockLandscape();
    syncRotatePrompt();
    return;
  }
  if (isMobileLandscape()) await tryLockLandscape();
  audio.setVolume(state.volume);
  audio.setMuted(state.muted);
  playIntro();
  if (localPreview && params.get("skipIntro") === "1") leaveIntro();
});
$("#skip").addEventListener("click", () => leaveIntro());
introVideo.addEventListener("ended", () => leaveIntro());
introVideo.addEventListener("error", () => leaveIntro());

$("#mic-hit").addEventListener("click", playTribute);
$("#mail-hit").addEventListener("click", openLetter);
tributeVideo.addEventListener("ended", endTribute);
tributeVideo.addEventListener("error", endTribute);
tributeVideo.addEventListener("click", (e) => e.stopPropagation());
tributeVideo.addEventListener("pointerdown", (e) => e.stopPropagation());
tribute.addEventListener("click", (e) => {
  if (!tribute.classList.contains("open")) return;
  if (tributeContainsPoint(e.clientX, e.clientY)) return;
  endTribute();
});
$$(".songs-toggle").forEach((btn) => btn.addEventListener("click", openSongPanel));
$("#song-panel-close").addEventListener("click", closeSongPanel);
$("#song-panel").addEventListener("click", (e) => {
  if (e.target === $("#song-panel")) closeSongPanel();
});
$("#letter-layer").addEventListener("click", (e) => {
  if (e.target === $("#letter-layer") && state.sealFlipped) closeLetter();
});

$("#tomb-hit").addEventListener("click", () => {
  if (!allDone()) {
    hint.textContent = T("hintTombWait");
    return;
  }
  if (!state.lanternsGathered || gathering || !state.passIssued) {
    hint.textContent = state.lanternsGathered ? T("hintLanterns") : T("hintComplete");
    return;
  }
  startFinale();
});

$("#puzzle-back").addEventListener("click", closePuzzle);
puzzleEl.addEventListener("puzzle-exit", closePuzzle);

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
  if (lanternVideo.currentTime >= 8.6 && legoVideo.classList.contains("show")) {
    lanternVideo.style.opacity = "1";
    $("#earth").classList.add("show");
    layoutFinale();
    earth.load().then(() => {
      layoutFinale();
      earth.start();
    });
  }
});
lanternVideo.addEventListener("ended", revealEarth);

$("#pass-close").addEventListener("click", () => $("#pass-modal").classList.add("hidden"));
$("[data-close=pass]").addEventListener("click", () => $("#pass-modal").classList.add("hidden"));
$("#finale-back").addEventListener("click", () => {
  finaleStarted = false;
  lanternVideo.pause();
  legoVideo.pause();
  legoVideo.classList.remove("show");
  earth.stop();
  stopLimbCoverLoop();
  finale.classList.remove("open");
  finale.classList.add("hidden");
  lanternVideo.style.opacity = "1";
  lanternCarry.stop();
  showTomb();
  audio.unduck();
});

$("#audio-toggle").addEventListener("click", () => {
  state.muted = !state.muted;
  audio.setMuted(state.muted);
  applyVideoMute();
  if (!tribute.classList.contains("hidden") && !state.muted) {
    tributeVideo.play().catch(() => {});
  }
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

tombArt.addEventListener("load", () => paintSceneFill());
bindHover($("#mic-hit"));
bindHover($("#mail-hit"));
bindHover($("#tomb-hit"));
$("#scene").addEventListener("pointermove", (e) => {
  const mail = $("#mail-hit");
  const r = mail.getBoundingClientRect();
  const dist = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
  mail.classList.toggle("near", dist < Math.max(r.width, r.height) * 1.35);
});
$("#shards").addEventListener("pointerover", (e) => {
  const shard = e.target.closest(".shard.interactive");
  if (shard) shard.classList.add("near");
});
$("#shards").addEventListener("pointerout", (e) => {
  const shard = e.target.closest(".shard.interactive");
  if (shard) shard.classList.remove("near");
});

window.addEventListener("resize", scheduleViewportRefresh);
window.addEventListener("orientationchange", scheduleViewportRefresh);
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", scheduleViewportRefresh);
  window.visualViewport.addEventListener("scroll", scheduleViewportRefresh);
}
["loadedmetadata", "loadeddata", "playing"].forEach((eventName) => {
  lanternVideo.addEventListener(eventName, () => {
    if (!finale.classList.contains("hidden")) layoutFinale();
  });
  legoVideo.addEventListener(eventName, () => {
    if (!finale.classList.contains("hidden")) layoutFinale();
  });
  introVideo.addEventListener(eventName, () => {
    if (!intro.classList.contains("hidden")) layoutIntro();
  });
});

$("#volume").value = String(Math.round(state.volume * 100));
audio.setVolume(state.volume);
audio.setMuted(state.muted);
applyVideoMute();
prepareTributeClip();
armInlineVideo(introVideo);
armInlineVideo(tributeVideo);
armInlineVideo(lanternVideo);
armInlineVideo(legoVideo);
syncMobileClasses();
syncRotatePrompt();
applyLang();

if (localPreview && params.get("skipIntro") === "1") {
  // still wait for enter so audio can start from a gesture if needed
}
