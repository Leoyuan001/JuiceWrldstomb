import { ALBUMS } from "./audio.js";

const artCache = {};

function loadArt(src) {
  if (artCache[src]) return artCache[src];
  artCache[src] = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
  return artCache[src];
}

export function puzzleGrid() {
  const mobileLand = document.documentElement.classList.contains("mobile-land");
  const mobile = mobileLand || window.innerWidth < 760 || window.innerHeight > window.innerWidth;
  return mobile ? { cols: 4, rows: 3 } : { cols: 5, rows: 4 };
}

function shuffled(n, seed0) {
  const arr = Array.from({ length: n }, (_, i) => i);
  let seed = seed0;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function edgeMaps(cols, rows, seed0) {
  let seed = seed0;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const horiz = Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, () => (rnd() > 0.5 ? 1 : -1)));
  const vert = Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, () => (rnd() > 0.5 ? 1 : -1)));
  return { horiz, vert };
}

function pieceEdges(col, row, cols, rows, maps) {
  return {
    top: row === 0 ? 0 : -maps.horiz[row - 1][col],
    right: col === cols - 1 ? 0 : maps.vert[row][col],
    bottom: row === rows - 1 ? 0 : maps.horiz[row][col],
    left: col === 0 ? 0 : -maps.vert[row][col - 1],
  };
}

function addEdge(ctx, x0, y0, x1, y1, tab) {
  if (!tab) {
    ctx.lineTo(x1, y1);
    return;
  }
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = uy;
  const ny = -ux;
  const knob = len * 0.30;
  const pt = (t, o) => [x0 + ux * len * t + nx * o * knob * tab, y0 + uy * len * t + ny * o * knob * tab];
  const line = (t, o) => ctx.lineTo(...pt(t, o));
  const curve = (t1, o1, t2, o2, t3, o3) => ctx.bezierCurveTo(...pt(t1, o1), ...pt(t2, o2), ...pt(t3, o3));
  line(0.34, 0);
  curve(0.36, 0.02, 0.38, 0.18, 0.40, 0.42);
  curve(0.36, 0.78, 0.42, 1.02, 0.50, 1.02);
  curve(0.58, 1.02, 0.64, 0.78, 0.60, 0.42);
  curve(0.62, 0.18, 0.64, 0.02, 0.66, 0);
  ctx.lineTo(x1, y1);
}

function tracePiece(ctx, x, y, w, h, edges) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  addEdge(ctx, x, y, x + w, y, edges.top);
  addEdge(ctx, x + w, y, x + w, y + h, edges.right);
  addEdge(ctx, x + w, y + h, x, y + h, edges.bottom);
  addEdge(ctx, x, y + h, x, y, edges.left);
  ctx.closePath();
}

function pieceCanvas(img, cols, rows, idx, maps, cell = 180) {
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  const pad = Math.round(cell * 0.28);
  const c = document.createElement("canvas");
  c.width = cell + pad * 2;
  c.height = cell + pad * 2;
  const ctx = c.getContext("2d");
  const edges = pieceEdges(col, row, cols, rows, maps);
  const sw = img.width / cols;
  const sh = img.height / rows;
  ctx.save();
  tracePiece(ctx, pad, pad, cell, cell, edges);
  ctx.clip();
  ctx.drawImage(
    img,
    col * sw - sw * 0.28,
    row * sh - sh * 0.28,
    sw * 1.56,
    sh * 1.56,
    0,
    0,
    c.width,
    c.height,
  );
  ctx.restore();
  ctx.save();
  tracePiece(ctx, pad, pad, cell, cell, edges);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(20,12,8,0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
  c.dataset.pad = String(pad);
  c.dataset.cell = String(cell);
  return c;
}

function slotCanvas(cols, rows, idx, maps, cell = 180) {
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  const pad = Math.round(cell * 0.28);
  const c = document.createElement("canvas");
  c.width = cell + pad * 2;
  c.height = cell + pad * 2;
  const ctx = c.getContext("2d");
  tracePiece(ctx, pad, pad, cell, cell, pieceEdges(col, row, cols, rows, maps));
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.48)";
  ctx.lineWidth = 2;
  ctx.stroke();
  return c;
}

export function createPuzzle({ root, state, save, t, lang, onAlbumComplete, onAllComplete, base }) {
  const board = root.querySelector("#board");
  const tray = root.querySelector("#tray");
  const tabs = root.querySelector("#album-tabs");
  const title = root.querySelector("#puzzle-title");
  const kicker = root.querySelector("#puzzle-kicker");
  const lead = root.querySelector("#puzzle-hint");
  const trayLabel = root.querySelector("#tray-label");
  const countEl = root.querySelector("#piece-count");
  const hintBtn = root.querySelector("#hint-btn");
  const doneBox = root.querySelector("#album-done");
  const doneLabel = root.querySelector("#album-done-label");
  const doneSong = root.querySelector("#album-done-song");
  const nextBtn = root.querySelector("#album-next");
  let selected = null;
  let drag = null;
  let ghost = null;

  function albumIndex() {
    return Math.max(0, Math.min(3, state.album));
  }

  function ensurePlaced(cols, rows) {
    const n = cols * rows;
    if (!Array.isArray(state.placed) || state.placed.length !== 4) {
      state.placed = ALBUMS.map(() => Array(n).fill(false));
      state.done = [false, false, false, false];
      return;
    }
    state.placed = state.placed.map((row, i) => {
      if (Array.isArray(row) && row.length === n) return row;
      if (state.done[i]) return Array(n).fill(true);
      return Array(n).fill(false);
    });
  }

  async function render() {
    const i = albumIndex();
    const album = ALBUMS[i];
    const { cols, rows } = puzzleGrid();
    ensurePlaced(cols, rows);
    const img = await loadArt(base + album.cover);
    const total = cols * rows;
    const placed = state.placed[i];
    const maps = edgeMaps(cols, rows, 90 + i * 31);
    kicker.textContent = t(lang(), "puzzleKicker", { n: i + 1, year: album.year });
    title.textContent = album.album;
    lead.textContent = t(lang(), "puzzleLead");
    trayLabel.textContent = t(lang(), "tray", { album: album.album });
    hintBtn.textContent = t(lang(), "hintBtn");
    countEl.textContent = t(lang(), "pieces", { a: placed.filter(Boolean).length, b: total });

    tabs.innerHTML = "";
    ALBUMS.forEach((a, k) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "album-tab" + (k === i ? " current" : "");
      btn.textContent = document.documentElement.classList.contains("mobile-land")
        ? String(a.year)
        : a.year + " · " + a.album;
      btn.setAttribute("aria-label", a.year + " · " + a.album);
      btn.disabled = k > 0 && !state.done[k - 1];
      btn.addEventListener("click", () => { state.album = k; save(); render(); });
      tabs.appendChild(btn);
    });

    board.style.setProperty("--cols", String(cols));
    board.style.setProperty("--rows", String(rows));
    board.style.aspectRatio = `${cols} / ${rows}`;
    board.innerHTML = "";
    for (let s = 0; s < total; s++) {
      const slot = document.createElement("div");
      slot.className = "slot" + (placed[s] ? " filled" : "");
      slot.dataset.slot = String(s);
      const col = s % cols;
      const row = Math.floor(s / cols);
      slot.style.left = (col / cols) * 100 + "%";
      slot.style.top = (row / rows) * 100 + "%";
      slot.style.width = (100 / cols) + "%";
      slot.style.height = (100 / rows) + "%";
      if (placed[s]) slot.appendChild(pieceCanvas(img, cols, rows, s, maps));
      else slot.appendChild(slotCanvas(cols, rows, s, maps));
      slot.addEventListener("click", () => {
        if (selected == null) return;
        tryPlace(i, selected, s);
      });
      board.appendChild(slot);
    }

    tray.innerHTML = "";
    shuffled(total, 40 + i * 17).filter((idx) => !placed[idx]).forEach((idx) => {
      const piece = document.createElement("div");
      piece.className = "piece";
      piece.dataset.piece = String(idx);
      piece.appendChild(pieceCanvas(img, cols, rows, idx, maps, 140));
      piece.addEventListener("pointerdown", (e) => startDrag(e, i, idx, piece));
      tray.appendChild(piece);
    });

    if (state.done[i]) showDone(i);
    else doneBox.classList.add("hidden");
  }

  function showDone(i) {
    const album = ALBUMS[i];
    doneBox.classList.remove("hidden");
    doneLabel.textContent = t(lang(), "signature", { album: album.album });
    doneSong.textContent = album.song + " · " + album.album;
    const all = state.done.every(Boolean);
    nextBtn.textContent = all ? t(lang(), "backTomb") : t(lang(), "nextAlbum");
  }

  function tryPlace(i, pieceIdx, slotIdx) {
    if (slotIdx !== pieceIdx) return false;
    if (state.placed[i][pieceIdx]) return false;
    state.placed[i][pieceIdx] = true;
    selected = null;
    if (state.placed[i].every(Boolean)) {
      state.done[i] = true;
      save();
      onAlbumComplete(i);
      if (state.done.every(Boolean)) onAllComplete();
    } else save();
    render();
    return true;
  }

  function nearestSlot(clientX, clientY) {
    const slots = [...board.querySelectorAll(".slot")];
    let best = null;
    let bestD = 64;
    slots.forEach((slot) => {
      const r = slot.getBoundingClientRect();
      const d = Math.hypot(clientX - (r.left + r.width / 2), clientY - (r.top + r.height / 2));
      if (d < bestD) { bestD = d; best = slot; }
    });
    return best;
  }

  function startDrag(e, i, idx, piece) {
    selected = idx;
    [...tray.querySelectorAll(".piece")].forEach((p) => p.classList.toggle("selected", p === piece));
    drag = { i, idx, piece, id: e.pointerId };
    piece.classList.add("dragging");
    piece.setPointerCapture(e.pointerId);
    const src = piece.querySelector("canvas");
    ghost = document.createElement("canvas");
    ghost.width = src.width;
    ghost.height = src.height;
    ghost.getContext("2d").drawImage(src, 0, 0);
    ghost.className = "piece-ghost";
    document.body.appendChild(ghost);
    moveGhost(e.clientX, e.clientY);
  }

  function moveGhost(x, y) {
    if (!ghost) return;
    ghost.style.left = x + "px";
    ghost.style.top = y + "px";
  }

  tray.addEventListener("pointermove", (e) => {
    if (!drag) return;
    moveGhost(e.clientX, e.clientY);
    const slot = nearestSlot(e.clientX, e.clientY);
    board.querySelectorAll(".slot").forEach((s) => s.classList.toggle("hint", s === slot && Number(s.dataset.slot) === drag.idx));
  });
  function endDrag(e) {
    if (!drag) return;
    const slot = nearestSlot(e.clientX, e.clientY);
    drag.piece.classList.remove("dragging");
    board.querySelectorAll(".slot").forEach((s) => s.classList.remove("hint"));
    if (ghost) { ghost.remove(); ghost = null; }
    if (slot) tryPlace(drag.i, drag.idx, Number(slot.dataset.slot));
    drag = null;
  }
  tray.addEventListener("pointerup", endDrag);
  tray.addEventListener("pointercancel", endDrag);

  hintBtn.addEventListener("click", () => {
    const i = albumIndex();
    const idx = state.placed[i].findIndex((x) => !x);
    if (idx < 0) return;
    root.querySelectorAll(".hint").forEach((el) => el.classList.remove("hint"));
    const piece = tray.querySelector(`[data-piece="${idx}"]`);
    const slot = board.querySelector(`[data-slot="${idx}"]`);
    if (piece) piece.classList.add("hint");
    if (slot) slot.classList.add("hint");
    setTimeout(() => root.querySelectorAll(".hint").forEach((el) => el.classList.remove("hint")), 3200);
  });

  nextBtn.addEventListener("click", () => {
    if (state.done.every(Boolean)) {
      root.dispatchEvent(new CustomEvent("puzzle-exit"));
      return;
    }
    const next = state.done.findIndex((d) => !d);
    state.album = next < 0 ? 3 : next;
    save();
    render();
  });

  return { render, showDone };
}
