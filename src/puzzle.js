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

function pieceCanvas(img, cols, rows, idx) {
  const pw = img.width / cols;
  const ph = img.height / rows;
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  const c = document.createElement("canvas");
  c.width = 240;
  c.height = 240;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, col * pw, row * ph, pw, ph, 0, 0, 240, 240);
  return c;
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

  function albumIndex() {
    return Math.max(0, Math.min(3, state.album));
  }

  async function render() {
    const i = albumIndex();
    const album = ALBUMS[i];
    const img = await loadArt(base + album.cover);
    const total = album.cols * album.rows;
    const placed = state.placed[i];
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
      btn.textContent = a.year + " · " + a.album;
      btn.disabled = k > 0 && !state.done[k - 1];
      btn.addEventListener("click", () => { state.album = k; save(); render(); });
      tabs.appendChild(btn);
    });

    board.style.gridTemplateColumns = `repeat(${album.cols}, 1fr)`;
    board.style.gridTemplateRows = `repeat(${album.rows}, 1fr)`;
    board.innerHTML = "";
    for (let s = 0; s < total; s++) {
      const slot = document.createElement("div");
      slot.className = "slot" + (placed[s] ? " filled" : "");
      slot.dataset.slot = String(s);
      if (placed[s]) slot.appendChild(pieceCanvas(img, album.cols, album.rows, s));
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
      piece.appendChild(pieceCanvas(img, album.cols, album.rows, idx));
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
    const album = ALBUMS[i];
    const total = album.cols * album.rows;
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
    let bestD = 56;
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
  }

  tray.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const slot = nearestSlot(e.clientX, e.clientY);
    board.querySelectorAll(".slot").forEach((s) => s.classList.toggle("hint", s === slot && Number(s.dataset.slot) === drag.idx));
  });
  function endDrag(e) {
    if (!drag) return;
    const slot = nearestSlot(e.clientX, e.clientY);
    drag.piece.classList.remove("dragging");
    board.querySelectorAll(".slot").forEach((s) => s.classList.remove("hint"));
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
