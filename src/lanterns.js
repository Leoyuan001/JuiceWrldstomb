const FRAME_MS = 33;

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function lanternPath(ctx, w, h) {
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, -h * 0.47);
  ctx.bezierCurveTo(-w * 0.5, -h * 0.44, -w * 0.56, -h * 0.08, -w * 0.5, h * 0.12);
  ctx.bezierCurveTo(-w * 0.46, h * 0.34, -w * 0.4, h * 0.46, -w * 0.28, h * 0.5);
  ctx.quadraticCurveTo(0, h * 0.56, w * 0.28, h * 0.5);
  ctx.bezierCurveTo(w * 0.4, h * 0.46, w * 0.46, h * 0.34, w * 0.5, h * 0.12);
  ctx.bezierCurveTo(w * 0.56, -h * 0.08, w * 0.5, -h * 0.44, w * 0.2, -h * 0.47);
  ctx.quadraticCurveTo(0, -h * 0.58, -w * 0.2, -h * 0.47);
  ctx.closePath();
}

function drawPaperLantern(ctx, item, now) {
  const sway = Math.sin(now / 1400 + item.phase) * item.sway;
  const bob = Math.sin(now / 1700 + item.phase * 1.3) * item.bob;
  const rise = item.rise || 0;
  const x = item.x + sway * 10;
  const y = item.y + bob - rise;
  const w = item.w;
  const h = item.h;
  const lit = item.lit;
  const depth = item.depth;
  const fade = item.alpha;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway * 0.08);
  ctx.globalAlpha = fade;

  const glowR = w * (1.55 + depth * 0.7);
  const glow = ctx.createRadialGradient(0, h * 0.08, w * 0.08, 0, h * 0.12, glowR);
  glow.addColorStop(0, `rgba(255, 206, 122, ${0.34 * lit})`);
  glow.addColorStop(0.38, `rgba(255, 148, 58, ${0.16 * lit})`);
  glow.addColorStop(1, "rgba(255, 120, 40, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, h * 0.08, glowR, 0, Math.PI * 2);
  ctx.fill();

  if (depth < 0.45) ctx.filter = `blur(${(0.45 - depth) * 2.4}px)`;

  lanternPath(ctx, w, h);
  const paper = ctx.createRadialGradient(-w * 0.16, -h * 0.08, w * 0.04, w * 0.04, h * 0.12, w * 0.72);
  if (lit) {
    paper.addColorStop(0, "#ffe9b8");
    paper.addColorStop(0.28, "#f3bc68");
    paper.addColorStop(0.62, "#d07a32");
    paper.addColorStop(1, "#7a3c16");
  } else {
    paper.addColorStop(0, "#d7b07a");
    paper.addColorStop(0.55, "#9a6840");
    paper.addColorStop(1, "#4a2c16");
  }
  ctx.fillStyle = paper;
  ctx.fill();

  ctx.save();
  lanternPath(ctx, w, h);
  ctx.clip();

  if (lit) {
    const inner = ctx.createRadialGradient(0, h * 0.18, 0, 0, h * 0.1, w * 0.42);
    inner.addColorStop(0, "rgba(255, 248, 220, 0.95)");
    inner.addColorStop(0.28, "rgba(255, 196, 92, 0.72)");
    inner.addColorStop(0.7, "rgba(255, 132, 42, 0.18)");
    inner.addColorStop(1, "rgba(255, 110, 30, 0)");
    ctx.fillStyle = inner;
    ctx.fillRect(-w, -h, w * 2, h * 2);

    const flameH = h * (0.16 + Math.sin(now / 90 + item.phase) * 0.015);
    const flame = ctx.createRadialGradient(0, h * 0.28, 0, 0, h * 0.24, w * 0.16);
    flame.addColorStop(0, "rgba(255, 255, 240, 0.98)");
    flame.addColorStop(0.35, "rgba(255, 214, 110, 0.9)");
    flame.addColorStop(1, "rgba(255, 120, 30, 0)");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.ellipse(0, h * 0.3, w * 0.09, flameH, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = lit ? "rgba(96, 48, 18, 0.42)" : "rgba(70, 38, 16, 0.4)";
  ctx.lineWidth = Math.max(0.7, w * 0.028);
  for (let i = -2; i <= 2; i++) {
    const rx = i * w * 0.155;
    ctx.beginPath();
    ctx.moveTo(rx * 0.62, -h * 0.46);
    ctx.quadraticCurveTo(rx * 1.18, -h * 0.02, rx * 0.92, h * 0.48);
    ctx.stroke();
  }
  ctx.lineWidth = Math.max(0.6, w * 0.02);
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.16, w * 0.47, h * 0.055, 0, 0.08, Math.PI - 0.08);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, h * 0.14, w * 0.45, h * 0.05, 0, 0.1, Math.PI - 0.1);
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 244, 214, 0.16)";
  ctx.beginPath();
  ctx.ellipse(-w * 0.18, -h * 0.06, w * 0.11, h * 0.24, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(70, 32, 12, 0.12)";
  for (let i = 0; i < 7; i++) {
    const px = (hash(item.seed + i) - 0.5) * w * 0.7;
    const py = (hash(item.seed + i * 3.1) - 0.5) * h * 0.7;
    ctx.beginPath();
    ctx.ellipse(px, py, w * 0.08, h * 0.03, hash(item.seed + i) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.filter = "none";
  ctx.fillStyle = lit ? "rgba(86, 42, 16, 0.55)" : "rgba(58, 30, 14, 0.6)";
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.48, w * 0.22, h * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = lit ? "rgba(255, 214, 130, 0.88)" : "rgba(42, 22, 10, 0.75)";
  ctx.beginPath();
  ctx.ellipse(0, h * 0.49, w * 0.26, h * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    ctx.fillStyle = "rgba(255, 246, 210, 0.7)";
    ctx.beginPath();
    ctx.ellipse(0, h * 0.49, w * 0.12, h * 0.024, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSpill(ctx, items, width, height) {
  items.forEach((item) => {
    if (!item.lit || item.alpha <= 0) return;
    const x = item.x;
    const y = item.y + item.h * 0.2 - (item.rise || 0);
    const r = item.w * (2.4 + item.depth);
    const g = ctx.createRadialGradient(x, y, item.w * 0.2, x, y, r);
    g.addColorStop(0, `rgba(255, 176, 78, ${0.16 * item.alpha * item.depth})`);
    g.addColorStop(0.45, `rgba(255, 132, 46, ${0.07 * item.alpha})`);
    g.addColorStop(1, "rgba(255, 120, 40, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const lit = items.filter((item) => item.lit && item.alpha > 0.2);
  if (!lit.length) return;
  const cx = lit.reduce((s, item) => s + item.x, 0) / lit.length;
  const cy = lit.reduce((s, item) => s + item.y, 0) / lit.length;
  const wash = ctx.createRadialGradient(cx - width * 0.08, cy + height * 0.04, 10, cx, cy, Math.max(width, height) * 0.42);
  wash.addColorStop(0, "rgba(255, 168, 72, 0.16)");
  wash.addColorStop(0.4, "rgba(255, 132, 48, 0.07)");
  wash.addColorStop(1, "rgba(255, 120, 40, 0)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
}

export function createLanternField(root) {
  const canvas = document.createElement("canvas");
  canvas.className = "lantern-canvas";
  canvas.setAttribute("aria-hidden", "true");
  root.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  let items = [];
  let running = false;
  let raf = 0;
  let last = 0;
  let rising = false;
  let riseStart = 0;
  let width = 1;
  let height = 1;

  function resize() {
    const box = root.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const artWidth = Number(root.dataset.artWidth) || width;
    items.forEach((item) => {
      item.x = item.nx * width;
      item.y = item.ny * height;
      item.w = item.scale * Math.max(26, artWidth * 0.034);
      item.h = item.w * 1.48;
    });
  }

  function draw(now) {
    ctx.clearRect(0, 0, width, height);
    if (rising) {
      const p = Math.min(1, (now - riseStart) / 1600);
      items.forEach((item, i) => {
        item.rise = p * (height * 0.62 + i * 8);
        item.alpha = 1;
      });
    }
    const ordered = items.slice().sort((a, b) => a.depth - b.depth);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    drawSpill(ctx, ordered, width, height);
    ctx.restore();
    ordered.forEach((item) => drawPaperLantern(ctx, item, now));
  }

  function tick(now) {
    if (!running) return;
    if (now - last < FRAME_MS - 1) {
      raf = requestAnimationFrame(tick);
      return;
    }
    last = now;
    draw(now);
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  return {
    canvas,
    resize,
    start,
    stop,
    clear() {
      items = [];
      rising = false;
      ctx.clearRect(0, 0, width, height);
    },
    add(nx, ny, opts = {}) {
      const seed = opts.seed ?? items.length + nx * 10 + ny * 7;
      const depth = opts.depth ?? (0.35 + hash(seed) * 0.65);
      const scale = opts.scale ?? (0.62 + depth * 0.7 + hash(seed + 2) * 0.18);
      const item = {
        nx,
        ny,
        seed,
        depth,
        scale,
        phase: hash(seed + 4) * Math.PI * 2,
        sway: 0.35 + hash(seed + 5) * 0.55,
        bob: 1.6 + hash(seed + 6) * 2.4,
        lit: opts.lit ? 1 : 0,
        alpha: opts.lit ? 1 : 0,
        rise: 0,
        x: nx * width,
        y: ny * height,
        w: scale * Math.max(26, (Number(root.dataset.artWidth) || width) * 0.034),
        h: 0,
      };
      item.h = item.w * 1.48;
      items.push(item);
      start();
      if (!opts.lit) {
        const born = performance.now();
        const light = () => {
          const p = Math.min(1, (performance.now() - born) / 420);
          item.alpha = p;
          item.lit = p;
          if (p < 1) window.setTimeout(light, FRAME_MS);
        };
        light();
      }
      return item;
    },
    lightAll() {
      items.forEach((item) => {
        item.lit = 1;
        item.alpha = 1;
      });
    },
    rise() {
      rising = true;
      riseStart = performance.now();
      start();
    },
    snapshot() {
      const box = canvas.getBoundingClientRect();
      return items.map((item) => ({
        x: box.left + item.x,
        y: box.top + item.y - (item.rise || 0),
        w: item.w,
        h: item.h,
        depth: item.depth,
        scale: item.scale,
        phase: item.phase,
        seed: item.seed,
        sway: item.sway,
        bob: item.bob,
      }));
    },
    get count() {
      return items.length;
    },
  };
}

export function createLanternCarry() {
  const canvas = document.createElement("canvas");
  canvas.className = "lantern-carry";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  let items = [];
  let running = false;
  let raf = 0;
  let last = 0;
  let t0 = 0;
  let width = 1;
  let height = 1;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(now) {
    ctx.clearRect(0, 0, width, height);
    const p = Math.min(1, (now - t0) / 1800);
    const fade = p < 0.55 ? 1 : Math.max(0, 1 - (p - 0.55) / 0.45);
    items.forEach((item, i) => {
      const drawn = {
        ...item,
        x: item.x + Math.sin(now / 1400 + item.phase) * 8,
        y: item.y - p * (height * 0.38 + i * 6),
        lit: 1,
        alpha: fade,
        rise: 0,
      };
      drawPaperLantern(ctx, drawn, now);
    });
    canvas.style.opacity = String(fade);
  }

  function tick(now) {
    if (!running) return;
    if (now - last < FRAME_MS - 1) {
      raf = requestAnimationFrame(tick);
      return;
    }
    last = now;
    draw(now);
    if ((now - t0) / 1800 < 1) raf = requestAnimationFrame(tick);
    else stop();
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    canvas.remove();
  }

  return {
    play(snapshot) {
      items = snapshot.map((item) => ({ ...item }));
      resize();
      canvas.style.opacity = "1";
      document.body.appendChild(canvas);
      t0 = performance.now();
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    },
    stop,
  };
}
