// Overhead dark-night Earth: orthographic globe with fine silver continent outlines,
// atmosphere rim glow, and pulsing golden country beacons at real lat/lon.
import { LANDS } from "./world.js";
import { countryLatLon } from "./countries.js";

const D2R = Math.PI / 180;

export function createEarth(canvas) {
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  let rot = 30; // center longitude
  let tilt = 18; // center latitude (slight overhead tilt)
  let targetRot = null;
  let running = false;
  let raf = 0;
  let beacons = []; // { code, count, t0 }
  let arcs = []; // { from:[lon,lat], to:[lon,lat], start }
  let highlight = null;
  let spin = true;
  let alpha = 1;
  let horizon = null; // { cx, cy, r } matching the lantern video Earth arc

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }

  function project(lon, lat, R, cx, cy) {
    const l = (lon - rot) * D2R, p = lat * D2R, p0 = tilt * D2R;
    const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
    const x = Math.cos(p) * Math.sin(l);
    const y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l);
    return { x: cx + R * x, y: cy - R * y, v: cosc > 0 };
  }

  function drawLand(R, cx, cy) {
    ctx.lineWidth = Math.max(0.7, R / 520);
    ctx.strokeStyle = "rgba(205,214,235,0.62)";
    ctx.fillStyle = "rgba(120,135,175,0.07)";
    LANDS.forEach((poly) => {
      ctx.beginPath();
      let pen = false;
      let anyVisible = false;
      for (let i = 0; i < poly.length; i++) {
        const [lon, lat] = poly[i];
        const prev = poly[Math.max(0, i - 1)];
        // subdivide long edges for smoother curvature
        const steps = i === 0 ? 1 : Math.max(1, Math.ceil(Math.hypot(lon - prev[0], lat - prev[1]) / 3));
        for (let s = 1; s <= steps; s++) {
          const ilon = i === 0 ? lon : prev[0] + ((lon - prev[0]) * s) / steps;
          const ilat = i === 0 ? lat : prev[1] + ((lat - prev[1]) * s) / steps;
          const q = project(ilon, ilat, R, cx, cy);
          if (q.v) {
            anyVisible = true;
            if (!pen) { ctx.moveTo(q.x, q.y); pen = true; } else ctx.lineTo(q.x, q.y);
          } else pen = false;
        }
      }
      if (anyVisible) { ctx.fill(); ctx.stroke(); }
    });
  }

  function drawGrid(R, cx, cy) {
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = "rgba(160,175,215,0.10)";
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath(); let pen = false;
      for (let lon = -180; lon <= 180; lon += 3) {
        const q = project(lon, lat, R, cx, cy);
        if (q.v) { if (!pen) { ctx.moveTo(q.x, q.y); pen = true; } else ctx.lineTo(q.x, q.y); } else pen = false;
      }
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath(); let pen = false;
      for (let lat = -90; lat <= 90; lat += 3) {
        const q = project(lon, lat, R, cx, cy);
        if (q.v) { if (!pen) { ctx.moveTo(q.x, q.y); pen = true; } else ctx.lineTo(q.x, q.y); } else pen = false;
      }
      ctx.stroke();
    }
  }

  function draw(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const R = horizon ? horizon.r : Math.min(W, H) * 0.4;
    const cx = horizon ? horizon.cx : W / 2;
    const cy = horizon ? horizon.cy : H / 2;
    ctx.save();
    ctx.globalAlpha = alpha;

    // atmosphere
    const atm = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.22);
    atm.addColorStop(0, "rgba(130,160,255,0.0)");
    atm.addColorStop(0.35, "rgba(140,170,255,0.22)");
    atm.addColorStop(0.6, "rgba(120,140,240,0.08)");
    atm.addColorStop(1, "rgba(100,120,220,0)");
    ctx.fillStyle = atm;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2); ctx.fill();

    // globe body
    const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    body.addColorStop(0, "#16203d");
    body.addColorStop(0.55, "#0a1024");
    body.addColorStop(1, "#04060e");
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    drawGrid(R, cx, cy);
    drawLand(R, cx, cy);
    // night-side shading toward lower right
    const shade = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.2, cx, cy, R * 1.05);
    shade.addColorStop(0, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = shade;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();

    // rim
    ctx.lineWidth = Math.max(1, R / 300);
    ctx.strokeStyle = "rgba(190,205,255,0.55)";
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    // arcs
    arcs = arcs.filter((a) => now - a.start < 2600);
    arcs.forEach((a) => {
      const p = Math.min(1, (now - a.start) / 1800);
      const q0 = project(a.from[0], a.from[1], R, cx, cy);
      const q1 = project(a.to[0], a.to[1], R, cx, cy);
      if (!q1.v) return;
      const start = q0.v ? q0 : { x: cx, y: cy - R * 1.15 };
      const mx = (start.x + q1.x) / 2, my = (start.y + q1.y) / 2 - R * 0.35;
      ctx.strokeStyle = "rgba(255,214,130," + (0.9 * (1 - Math.max(0, p - 0.8) / 0.2)).toFixed(3) + ")";
      ctx.lineWidth = 2;
      ctx.shadowColor = "rgba(255,200,110,0.9)"; ctx.shadowBlur = 12;
      ctx.beginPath();
      const N = 40, upto = Math.floor(N * p);
      for (let i = 0; i <= upto; i++) {
        const t = i / N;
        const x = (1 - t) * (1 - t) * start.x + 2 * (1 - t) * t * mx + t * t * q1.x;
        const y = (1 - t) * (1 - t) * start.y + 2 * (1 - t) * t * my + t * t * q1.y;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    });

    // beacons
    const maxCount = Math.max(1, ...beacons.map((b) => b.count));
    beacons.forEach((b, i) => {
      const ll = countryLatLon(b.code);
      if (!ll) return;
      const q = project(ll[1], ll[0], R, cx, cy);
      if (!q.v) return;
      const born = Math.max(0, Math.min(1, (now - b.t0) / 900));
      const size = (2.2 + 4.5 * Math.sqrt(b.count / maxCount)) * (R / 300) * born;
      const pulse = (now / 1000 + i * 0.37) % 2 / 2;
      const isHi = highlight && highlight === b.code;
      ctx.beginPath();
      ctx.arc(q.x, q.y, size + pulse * size * 3.2, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,205,120," + ((1 - pulse) * 0.55).toFixed(3) + ")";
      ctx.lineWidth = 1;
      ctx.stroke();
      const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, size * 3);
      g.addColorStop(0, "rgba(255,240,200,0.95)");
      g.addColorStop(0.3, "rgba(255,205,120,0.7)");
      g.addColorStop(1, "rgba(255,190,100,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(q.x, q.y, size * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff6df";
      ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.2, size * 0.55), 0, Math.PI * 2); ctx.fill();
      if (isHi) {
        ctx.strokeStyle = "rgba(255,240,210,0.9)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.5, size * 2.4 + Math.sin(now / 250) * 2), 0, Math.PI * 2); ctx.stroke();
      }
    });
    ctx.restore();
  }

  let last = 0;
  function loop(now) {
    if (!running) return;
    if (now - last < 32) {
      raf = requestAnimationFrame(loop);
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000 || 0.033);
    last = now;
    if (targetRot !== null) {
      let d = ((targetRot - rot + 540) % 360) - 180;
      if (Math.abs(d) < 0.3) { rot = targetRot; targetRot = null; }
      else rot += d * Math.min(1, dt * 1.6);
    } else if (spin) rot += dt * 3.2;
    draw(now);
    raf = requestAnimationFrame(loop);
  }

  // drag to rotate
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, rot }; spin = false; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (drag) { rot = drag.rot + (e.clientX - drag.x) * 0.4; targetRot = null; } });
  const end = () => { drag = null; };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);

  return {
    resize,
    start() { if (running) return; running = true; resize(); last = performance.now(); raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); },
    setBeacons(list) { const now = performance.now(); beacons = list.map((b) => ({ ...b, t0: now })); },
    focusCountry(code) {
      const ll = countryLatLon(code);
      if (!ll) return;
      targetRot = ll[1];
      highlight = code;
      spin = false;
      setTimeout(() => { spin = true; }, 9000);
    },
    fireArc(code) {
      const ll = countryLatLon(code);
      if (!ll) return;
      arcs.push({ from: [rot, 80], to: [ll[1], ll[0]], start: performance.now() });
    },
    setAlpha(a) { alpha = a; },
    setHorizon(next) { horizon = next; },
    get rotation() { return rot; },
  };
}
