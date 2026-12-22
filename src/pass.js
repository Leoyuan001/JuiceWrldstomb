// Pure front-end "999 Vigil Pass" generator (900 x 1260 PNG).

const W = 900;
const H = 1260;
const SERIF = '"Cormorant Garamond", "Noto Serif", "Noto Serif Devanagari", "Noto Sans Devanagari", "Noto Serif CJK SC", "Noto Serif CJK TC", "Songti SC", Georgia, "Times New Roman", serif';
const SANS = '"Noto Sans", "Noto Sans Devanagari", "Noto Sans CJK SC", "Noto Sans CJK TC", "PingFang SC", "Kohinoor Devanagari", system-ui, sans-serif';

const DEFAULT_TEXT = {
  header: "999 CLUB  ·  MIDNIGHT VIGIL PASS",
  sub: "午夜守夜纪念票根",
  keeper: "VIGIL KEEPER  ·  守夜人编号",
  night: "夜 · NIGHT VIGIL",
  dawn: "清晨 · DAWN",
  day: "昼 · DAYLIGHT",
  turning: "Turning 666 into 999",
  quote: "把不好的事，翻过来，变成积极的事",
};

// shrink font until text fits maxWidth
function fitFont(ctx, text, weight, size, family, maxWidth, min = 12) {
  let s = size;
  ctx.font = weight + " " + s + "px " + family;
  while (s > min && ctx.measureText(text).width > maxWidth) {
    s -= 1;
    ctx.font = weight + " " + s + "px " + family;
  }
  return s;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ticketPath(ctx, x, y, w, h, r, notchY, notchR) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, notchY - notchR);
  ctx.arc(x + w, notchY, notchR, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, notchY + notchR);
  ctx.arc(x, notchY, notchR, Math.PI / 2, -Math.PI / 2, true);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function spaced(ctx, text, cx, y, spacing) {
  // Split into grapheme clusters so Devanagari/combining marks stay attached.
  let chars;
  try {
    chars = [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].map((s) => s.segment);
  } catch {
    chars = [...text];
  }
  if (/[\u0900-\u097F]/.test(text)) spacing = Math.min(spacing, 0.5);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  const prev = ctx.textAlign;
  ctx.textAlign = "left";
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y);
    x += widths[i] + spacing;
  });
  ctx.textAlign = prev;
}

function drawRelicGlyph(ctx, kind, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (kind === "tape") {
    ctx.strokeRect(-22, -14, 44, 28);
    ctx.beginPath();
    ctx.arc(-9, -2, 4.5, 0, Math.PI * 2);
    ctx.arc(9, -2, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, 14);
    ctx.lineTo(-9, 7);
    ctx.lineTo(9, 7);
    ctx.lineTo(12, 14);
    ctx.stroke();
  } else if (kind === "disc") {
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 12, -0.4, 1.1);
    ctx.stroke();
  } else if (kind === "mic") {
    ctx.beginPath();
    ctx.roundRect(-9, -22, 18, 26, 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -14);
    ctx.lineTo(6, -14);
    ctx.moveTo(-6, -8);
    ctx.lineTo(6, -8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -6, 14, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, 21);
    ctx.moveTo(-8, 21);
    ctx.lineTo(8, 21);
    ctx.stroke();
  } else if (kind === "pendant") {
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, -13);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-13, -13, 26, 34, 6);
    ctx.stroke();
    ctx.font = '600 15px ' + SERIF;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("999", 0, 5);
  } else if (kind === "candle") {
    ctx.strokeRect(-9, -6, 18, 28);
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(0, -13);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(8, -17, 0, -12);
    ctx.quadraticCurveTo(-8, -17, 0, -26);
    ctx.fill();
  }
  ctx.restore();
}

export async function renderVigilPass({ number, date, period, lit, relics, text, lang }) {
  const T = { ...DEFAULT_TEXT, ...(text || {}) };
  try {
    const sample = Object.values(T).join(" ") + relics.map((r) => r.short).join(" ");
    await Promise.all([
      document.fonts.load('600 120px "Cormorant Garamond"', sample),
      document.fonts.load('500 30px "Noto Serif CJK SC"', sample),
      document.fonts.load('500 30px "Noto Sans Devanagari"', sample),
      document.fonts.load('500 30px ' + SANS, sample),
    ]);
    await document.fonts.ready;
  } catch {}

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const rnd = mulberry32(999);

  // outer backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#120c12");
  bg.addColorStop(0.5, "#0b0908");
  bg.addColorStop(1, "#140d09");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const X = 48, Y = 44, TW = W - 96, TH = H - 88;
  const perfY = 905;
  const R = 26, NR = 30;

  // gradient rim glow
  ctx.save();
  ticketPath(ctx, X, Y, TW, TH, R, perfY, NR);
  ctx.shadowColor = "rgba(214, 150, 80, 0.35)";
  ctx.shadowBlur = 40;
  ctx.fillStyle = "#14100e";
  ctx.fill();
  ctx.restore();

  // ticket body
  ctx.save();
  ticketPath(ctx, X, Y, TW, TH, R, perfY, NR);
  ctx.clip();
  const body = ctx.createLinearGradient(X, Y, X + TW, Y + TH);
  body.addColorStop(0, "#1d1518");
  body.addColorStop(0.45, "#15100f");
  body.addColorStop(1, "#1b130d");
  ctx.fillStyle = body;
  ctx.fillRect(X, Y, TW, TH);

  // soft colored haze
  const haze1 = ctx.createRadialGradient(X + 120, Y + 140, 10, X + 120, Y + 140, 520);
  haze1.addColorStop(0, "rgba(140, 96, 190, 0.22)");
  haze1.addColorStop(1, "rgba(140, 96, 190, 0)");
  ctx.fillStyle = haze1;
  ctx.fillRect(X, Y, TW, TH);
  const haze2 = ctx.createRadialGradient(X + TW - 80, Y + TH - 260, 10, X + TW - 80, Y + TH - 260, 560);
  haze2.addColorStop(0, "rgba(214, 140, 70, 0.22)");
  haze2.addColorStop(1, "rgba(214, 140, 70, 0)");
  ctx.fillStyle = haze2;
  ctx.fillRect(X, Y, TW, TH);

  // giant watermark 999
  ctx.save();
  ctx.font = '600 520px ' + SERIF;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(236, 214, 180, 0.035)";
  ctx.fillText("999", W / 2, 520);
  ctx.restore();

  // stars
  for (let i = 0; i < 90; i++) {
    const sx = X + rnd() * TW;
    const sy = Y + rnd() * 330;
    const a = 0.08 + rnd() * 0.35;
    ctx.fillStyle = `rgba(245, 226, 196, ${a})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.6 + rnd() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // film grain
  const gcv = document.createElement("canvas");
  gcv.width = W;
  gcv.height = H;
  const gctx = gcv.getContext("2d");
  const grain = gctx.createImageData(W, H);
  const gd = grain.data;
  for (let i = 0; i < gd.length; i += 4) {
    const v = 110 + Math.floor(rnd() * 80);
    gd[i] = gd[i + 1] = gd[i + 2] = v;
    gd[i + 3] = 16;
  }
  gctx.putImageData(grain, 0, 0);
  ctx.drawImage(gcv, 0, 0);
  ctx.restore();

  // rim stroke with warm amber / purple-gold gradient
  const rim = ctx.createLinearGradient(X, Y, X + TW, Y + TH);
  rim.addColorStop(0, "rgba(176, 132, 226, 0.95)");
  rim.addColorStop(0.35, "rgba(226, 190, 130, 0.9)");
  rim.addColorStop(0.7, "rgba(226, 156, 84, 0.95)");
  rim.addColorStop(1, "rgba(190, 140, 220, 0.9)");
  ctx.save();
  ticketPath(ctx, X + 1, Y + 1, TW - 2, TH - 2, R, perfY, NR);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 3;
  ctx.stroke();
  ticketPath(ctx, X + 16, Y + 16, TW - 32, TH - 32, R - 8, perfY, NR + 8);
  ctx.strokeStyle = "rgba(226, 196, 150, 0.22)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // header
  ctx.fillStyle = "rgba(232, 206, 164, 0.85)";
  ctx.font = '500 24px ' + SERIF;
  spaced(ctx, T.header, W / 2, 132, 5);
  ctx.fillStyle = "rgba(200, 176, 150, 0.6)";
  fitFont(ctx, T.sub, "400", 20, SANS, 700);
  spaced(ctx, T.sub, W / 2, 166, lang === "hi" ? 1 : 4);

  // big 999 with glow
  ctx.save();
  ctx.font = '600 230px ' + SERIF;
  ctx.shadowColor = "rgba(236, 190, 120, 0.55)";
  ctx.shadowBlur = 46;
  const t999 = ctx.createLinearGradient(0, 200, 0, 450);
  t999.addColorStop(0, "#fbefd8");
  t999.addColorStop(1, "#d9a869");
  ctx.fillStyle = t999;
  ctx.fillText("999", W / 2, 400);
  ctx.restore();

  ctx.fillStyle = "rgba(226, 206, 180, 0.78)";
  ctx.font = 'italic 500 30px ' + SERIF;
  ctx.fillText("Legends Never Die", W / 2, 482);

  // divider
  ctx.strokeStyle = "rgba(226, 196, 150, 0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(150, 516);
  ctx.lineTo(750, 516);
  ctx.stroke();

  // keeper number
  ctx.fillStyle = "rgba(200, 176, 150, 0.7)";
  ctx.font = '500 20px ' + SERIF;
  fitFont(ctx, T.keeper, "500", 20, SERIF, 700);
  spaced(ctx, T.keeper, W / 2, 556, 3);
  const numStr = "NO. " + String(number).padStart(6, "0");
  ctx.save();
  ctx.font = '600 84px ' + SERIF;
  ctx.shadowColor = "rgba(200, 150, 230, 0.35)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#f3e6d2";
  spaced(ctx, numStr, W / 2, 636, 6);
  ctx.restore();

  // date + badge row
  const night = period === "night" || period === "dusk";
  const badgeText = night ? T.night : period === "dawn" ? T.dawn : T.day;
  ctx.font = '500 28px ' + SERIF;
  const dateW = ctx.measureText(date).width;
  ctx.font = '500 22px ' + SANS;
  const badgeTextW = ctx.measureText(badgeText).width + 56;
  const groupW = dateW + 24 + badgeTextW;
  const groupX = W / 2 - groupW / 2;
  ctx.font = '500 28px ' + SERIF;
  ctx.fillStyle = "rgba(232, 214, 190, 0.88)";
  ctx.textAlign = "left";
  ctx.fillText(date, groupX, 700);
  // badge
  const bx = groupX + dateW + 24, by = 690;
  ctx.font = '500 22px ' + SANS;
  const bw = ctx.measureText(badgeText).width + 56;
  ctx.beginPath();
  ctx.roundRect(bx, by - 24, bw, 36, 18);
  ctx.fillStyle = night ? "rgba(120, 86, 180, 0.28)" : "rgba(214, 150, 80, 0.25)";
  ctx.fill();
  ctx.strokeStyle = night ? "rgba(190, 160, 240, 0.55)" : "rgba(236, 190, 120, 0.6)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#f0e2cc";
  ctx.textAlign = "left";
  ctx.fillText(badgeText, bx + 40, by + 2);
  // tiny moon/sun
  ctx.beginPath();
  ctx.arc(bx + 22, by - 6, 7, 0, Math.PI * 2);
  ctx.fillStyle = night ? "#d9c8f2" : "#f2c98a";
  ctx.fill();
  if (night) {
    ctx.beginPath();
    ctx.arc(bx + 26, by - 9, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#2a1f33";
    ctx.fill();
  }
  ctx.textAlign = "center";

  // relic badges
  const colors = ["#8f8cff", "#f0a24e", "#d9453f", "#c79bea", "#f3c56b"];
  const startX = 170, gap = 140;
  relics.forEach((r, i) => {
    const cx = startX + i * gap;
    const cy = 790;
    const on = lit.includes(r.id);
    ctx.save();
    if (on) {
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 60);
      g.addColorStop(0, colors[i] + "aa");
      g.addColorStop(1, colors[i] + "00");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 60, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fillStyle = on ? "rgba(20, 14, 12, 0.85)" : "rgba(20, 14, 12, 0.5)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = on ? colors[i] : "rgba(200, 180, 160, 0.25)";
    ctx.stroke();
    drawRelicGlyph(ctx, r.id, cx, cy, 0.95, on ? "#f6ead6" : "rgba(200, 180, 160, 0.35)");
    ctx.restore();
    ctx.font = '500 17px ' + SANS;
    ctx.fillStyle = on ? "rgba(236, 218, 194, 0.85)" : "rgba(200, 180, 160, 0.4)";
    fitFont(ctx, r.short, "500", 17, SANS, 140, 11);
    ctx.fillText(r.short, cx, 856);
  });

  // perforation
  ctx.save();
  ctx.setLineDash([6, 10]);
  ctx.strokeStyle = "rgba(226, 196, 150, 0.45)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(X + NR + 14, perfY);
  ctx.lineTo(X + TW - NR - 14, perfY);
  ctx.stroke();
  ctx.restore();

  // stub
  ctx.fillStyle = "#f1dfc4";
  ctx.font = '600 40px ' + SERIF;
  spaced(ctx, "999 FOREVER", W / 2, 985, 6);
  ctx.fillStyle = "rgba(214, 180, 230, 0.9)";
  ctx.font = 'italic 500 30px ' + SERIF;
  ctx.fillText(T.turning, W / 2, 1028);
  ctx.fillStyle = "rgba(220, 200, 176, 0.7)";
  ctx.font = '400 20px ' + SANS;
  fitFont(ctx, T.quote, "400", 20, SANS, 700);
  ctx.fillText(T.quote, W / 2, 1064);

  // barcode-like lines derived from number
  const br = mulberry32(number * 7919 + 999);
  let bxp = 250;
  const byTop = 1096;
  while (bxp < 650) {
    const w = 1 + Math.floor(br() * 4);
    ctx.fillStyle = `rgba(236, 214, 180, ${0.35 + br() * 0.45})`;
    ctx.fillRect(bxp, byTop, w, 46);
    bxp += w + 2 + Math.floor(br() * 4);
  }
  ctx.fillStyle = "rgba(200, 180, 160, 0.6)";
  ctx.font = '500 18px ' + SERIF;
  spaced(ctx, `JUICEWRLDSTOMB  ·  ${String(number).padStart(6, "0")}  ·  12.08`, W / 2, 1172, 3);

  return new Promise((resolve) => canvas.toBlob((b) => resolve({ blob: b, canvas }), "image/png"));
}
