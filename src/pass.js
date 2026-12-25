// v4 "999 Vigil Pass" generator (900 x 1260 PNG) — midnight ticket, white 999.
const W = 900;
const H = 1260;
const SERIF = '"Cormorant Garamond", "Noto Serif", "Noto Serif Devanagari", "Noto Serif CJK SC", "Noto Serif CJK TC", "Songti SC", Georgia, serif';
const SANS = '"Noto Sans", "Noto Sans Devanagari", "Noto Sans CJK SC", "Noto Sans CJK TC", "PingFang SC", system-ui, sans-serif';

function fitFont(ctx, text, weight, size, family, maxWidth, min = 12) {
  let s = size;
  ctx.font = weight + " " + s + "px " + family;
  while (s > min && ctx.measureText(text).width > maxWidth) {
    s -= 1;
    ctx.font = weight + " " + s + "px " + family;
  }
  return s;
}

function drawAlbumStamp(ctx, index, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  if (index === 0) {
    const sky = ctx.createLinearGradient(0, 0, 0, size);
    sky.addColorStop(0, "#24365c");
    sky.addColorStop(1, "#0c1428");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#f3efe4";
    ctx.beginPath();
    ctx.arc(size * 0.74, size * 0.26, size * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c9dbff";
    ctx.beginPath();
    ctx.moveTo(size * 0.4, size * 0.66);
    ctx.bezierCurveTo(size * 0.16, size * 0.44, size * 0.22, size * 0.26, size * 0.4, size * 0.38);
    ctx.bezierCurveTo(size * 0.58, size * 0.26, size * 0.64, size * 0.44, size * 0.4, size * 0.66);
    ctx.fill();
    ctx.strokeStyle = "rgba(18, 28, 52, 0.85)";
    ctx.lineWidth = Math.max(1.5, size * 0.018);
    ctx.beginPath();
    ctx.moveTo(size * 0.4, size * 0.36);
    ctx.lineTo(size * 0.36, size * 0.62);
    ctx.stroke();
    ctx.fillStyle = "#f0c36a";
    ctx.beginPath();
    ctx.ellipse(size * 0.22, size * 0.24, size * 0.055, size * 0.028, -0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(size * 0.28, size * 0.22, size * 0.04, size * 0.02, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (index === 1) {
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, "#4a1418");
    bg.addColorStop(1, "#16080a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    const sun = ctx.createRadialGradient(size * 0.5, size * 0.4, size * 0.04, size * 0.5, size * 0.4, size * 0.36);
    sun.addColorStop(0, "#ff7a70");
    sun.addColorStop(0.5, "#e1262e");
    sun.addColorStop(1, "rgba(120, 10, 16, 0)");
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.4, size * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#14080a";
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.56, size * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(size * 0.455, size * 0.63, size * 0.09, size * 0.22);
    ctx.strokeStyle = "#14080a";
    ctx.lineWidth = Math.max(2, size * 0.02);
    ctx.beginPath();
    ctx.moveTo(size * 0.58, size * 0.66);
    ctx.lineTo(size * 0.7, size * 0.84);
    ctx.stroke();
  } else if (index === 2) {
    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, "#2c1a4c");
    bg.addColorStop(1, "#120c22");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(245, 214, 140, 0.95)";
    ctx.lineWidth = Math.max(1.6, size * 0.016);
    ctx.beginPath();
    ctx.ellipse(size * 0.5, size * 0.26, size * 0.17, size * 0.05, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#f0c56a";
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.42);
    ctx.quadraticCurveTo(size * 0.16, size * 0.26, size * 0.1, size * 0.64);
    ctx.quadraticCurveTo(size * 0.32, size * 0.5, size * 0.5, size * 0.72);
    ctx.quadraticCurveTo(size * 0.68, size * 0.5, size * 0.9, size * 0.64);
    ctx.quadraticCurveTo(size * 0.84, size * 0.26, size * 0.5, size * 0.42);
    ctx.fill();
  } else {
    ctx.fillStyle = "#0b1018";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#1a2433";
    ctx.fillRect(size * 0.08, size * 0.16, size * 0.28, size * 0.72);
    ctx.fillRect(size * 0.64, size * 0.1, size * 0.28, size * 0.78);
    ctx.fillStyle = "#121820";
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(size * 0.13, size * (0.24 + i * 0.16), size * 0.07, size * 0.08);
      ctx.fillRect(size * 0.72, size * (0.2 + i * 0.16), size * 0.07, size * 0.08);
    }
    const glow = ctx.createRadialGradient(size * 0.5, size * 0.62, size * 0.02, size * 0.5, size * 0.62, size * 0.3);
    glow.addColorStop(0, "rgba(255, 220, 150, 0.98)");
    glow.addColorStop(1, "rgba(255, 180, 80, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(size * 0.26, size * 0.26, size * 0.48, size * 0.64);
    ctx.fillStyle = "#f6e2b0";
    ctx.fillRect(size * 0.42, size * 0.46, size * 0.16, size * 0.36);
  }
  ctx.restore();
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
  const chars = typeof Intl !== "undefined" && Intl.Segmenter
    ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].map((s) => s.segment)
    : [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  const align = ctx.textAlign;
  ctx.textAlign = "left";
  chars.forEach((c, i) => { ctx.fillText(c, x, y); x += widths[i] + spacing; });
  ctx.textAlign = align;
}

const ALBUM_MARKS = [
  ["GB&GR", "2018"],
  ["DRFL", "2019"],
  ["LND", "2020"],
  ["FD", "2021"],
];

/**
 * @param {object} o
 * @param {number} o.number global vigil id
 * @param {string} o.country country display name
 * @param {number} o.countryLights
 * @param {string} o.time local time string
 * @param {string} o.date date string
 * @param {string} o.tribute optional line
 * @param {boolean[]} o.stamps 4 album unlocked flags
 * @param {HTMLImageElement[]} o.covers album covers
 * @param {object} o.text localized labels
 */
function loadLogoMark() {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL ? import.meta.env.BASE_URL : "/") + "logo-mark.png";
  });
}

function drawLogoStamp(ctx, img, cx, cy, size) {
  if (!img) return;
  const x = cx - size / 2;
  const y = cy - size / 2;
  const r = 12;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + size, y, x + size, y + size, r);
  ctx.arcTo(x + size, y + size, x, y + size, r);
  ctx.arcTo(x, y + size, x, y, r);
  ctx.arcTo(x, y, x + size, y, r);
  ctx.closePath();
  ctx.fillStyle = "#efeae0";
  ctx.fill();
  ctx.clip();
  ctx.drawImage(img, x + 6, y + 6, size - 12, size - 12);
  ctx.restore();
}

export async function renderVigilPass(o) {
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
  const logoMark = await loadLogoMark();
  const text = o.text || {};
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#040712");
  bg.addColorStop(0.5, "#0b132b");
  bg.addColorStop(1, "#05070e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = "rgba(220,228,255," + (0.15 + rnd() * 0.5).toFixed(2) + ")";
    ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 0.5 + rnd() * 1.2, 0, Math.PI * 2); ctx.fill();
  }
  const moon = ctx.createRadialGradient(W * 0.5, 120, 0, W * 0.5, 120, 520);
  moon.addColorStop(0, "rgba(150,170,255,0.16)");
  moon.addColorStop(1, "rgba(150,170,255,0)");
  ctx.fillStyle = moon;
  ctx.fillRect(0, 0, W, H);

  const tx = 60, ty = 50, tw = W - 120, th = H - 100, notchY = 905;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  ticketPath(ctx, tx, ty, tw, th, 28, notchY, 22);
  const card = ctx.createLinearGradient(0, ty, 0, ty + th);
  card.addColorStop(0, "#0e1530");
  card.addColorStop(0.55, "#0a1024");
  card.addColorStop(1, "#070a18");
  ctx.fillStyle = card;
  ctx.fill();
  ctx.restore();
  ticketPath(ctx, tx, ty, tw, th, 28, notchY, 22);
  ctx.strokeStyle = "rgba(245,200,110,0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ticketPath(ctx, tx + 14, ty + 14, tw - 28, th - 28, 20, notchY, 12);
  ctx.strokeStyle = "rgba(155,135,245,0.28)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  drawLogoStamp(ctx, logoMark, W / 2, ty + 40, 40);
  ctx.fillStyle = "rgba(245,200,110,0.95)";
  fitFont(ctx, text.header || "999 CLUB · MIDNIGHT VIGIL PASS", "600", 28, SERIF, tw - 120);
  spaced(ctx, text.header || "999 CLUB · MIDNIGHT VIGIL PASS", W / 2, ty + 92, 3);
  ctx.fillStyle = "rgba(220,224,245,0.75)";
  fitFont(ctx, text.sub || "", "400", 24, SANS, tw - 140);
  ctx.fillText(text.sub || "", W / 2, ty + 124);

  ctx.save();
  ctx.shadowColor = "rgba(200,210,255,0.55)"; ctx.shadowBlur = 36;
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 190px " + SERIF;
  ctx.fillText("999", W / 2, ty + 320);
  ctx.restore();

  ctx.fillStyle = "rgba(245,200,110,0.9)";
  ctx.font = "500 24px " + SERIF;
  spaced(ctx, text.turning || "TURNING 666 INTO 999", W / 2, ty + 404, 4);

  const line = (y) => {
    const g = ctx.createLinearGradient(tx + 60, 0, tx + tw - 60, 0);
    g.addColorStop(0, "rgba(245,200,110,0)");
    g.addColorStop(0.5, "rgba(245,200,110,0.6)");
    g.addColorStop(1, "rgba(245,200,110,0)");
    ctx.strokeStyle = g; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(tx + 60, y); ctx.lineTo(tx + tw - 60, y); ctx.stroke();
  };
  line(ty + 418);

  ctx.fillStyle = "rgba(200,206,235,0.7)";
  fitFont(ctx, text.keeper || "VIGIL KEEPER · GLOBAL NO.", "500", 22, SANS, tw - 160);
  spaced(ctx, text.keeper || "VIGIL KEEPER · GLOBAL NO.", W / 2, ty + 444, 3);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 84px " + SERIF;
  const numberLabel = o.number == null
    ? (text.unknownNumber || "NO. ——")
    : "NO. " + String(o.number).padStart(6, "0");
  fitFont(ctx, numberLabel, "600", 84, SERIF, tw - 140, 28);
  ctx.fillText(numberLabel, W / 2, ty + 530);

  const rows = [
    [text.country || "COUNTRY", o.country || "—"],
    [text.countryLights || "LIGHTS FROM THIS COUNTRY", String(o.countryLights ?? "—")],
    [text.time || "LOCAL TIME", (o.date ? o.date + "  " : "") + (o.time || "")],
  ];
  let y = ty + 590;
  rows.forEach(([k, v]) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(200,206,235,0.62)";
    fitFont(ctx, k, "500", 21, SANS, 330);
    ctx.fillText(k, tx + 70, y);
    ctx.textAlign = "right";
    ctx.fillStyle = "#f4efe4";
    fitFont(ctx, v, "600", 30, SERIF, 360);
    ctx.fillText(v, tx + tw - 70, y + 2);
    y += 58;
  });
  ctx.textAlign = "center";

  const tribute = o.tribute || text.quote || "Long Live 999";
  ctx.fillStyle = "rgba(230,222,255,0.85)";
  const s = fitFont(ctx, "“" + tribute + "”", "italic 500", 28, SERIF, tw - 160, 16);
  ctx.font = "italic 500 " + s + "px " + SERIF;
  ctx.fillText("“" + tribute + "”", W / 2, y + 8);

  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = "rgba(245,200,110,0.45)";
  ctx.beginPath(); ctx.moveTo(tx + 34, notchY); ctx.lineTo(tx + tw - 34, notchY); ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "rgba(200,206,235,0.7)";
  ctx.font = "500 20px " + SANS;
  spaced(ctx, text.stamps || "UNLOCKED ALBUM MEMORIES", W / 2, notchY + 44, 3);
  const size = 140, gap = 26;
  const totalW = size * 4 + gap * 3;
  const x0 = (W - totalW) / 2;
  for (let i = 0; i < 4; i++) {
    const x = x0 + i * (size + gap);
    const yy = notchY + 64;
    const lit = !o.stamps || o.stamps[i];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, yy, size, size);
    ctx.clip();
    if (!lit) ctx.globalAlpha = 0.25;
    drawAlbumStamp(ctx, i, x, yy, size);
    ctx.restore();
    ctx.strokeStyle = lit ? "rgba(245,200,110,0.8)" : "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, yy, size, size);
    ctx.fillStyle = lit ? "rgba(245,220,170,0.95)" : "rgba(200,206,235,0.5)";
    ctx.font = "600 20px " + SERIF;
    ctx.fillText(ALBUM_MARKS[i][0] + " · " + ALBUM_MARKS[i][1], x + size / 2, yy + size + 28);
  }

  ctx.fillStyle = "rgba(200,206,235,0.55)";
  ctx.font = "400 18px " + SANS;
  ctx.fillText("JUICEWRLDSTOMB · 999", W / 2, ty + th - 30);

  return new Promise((resolve) => c.toBlob((b) => resolve(b), "image/png"));
}

function landscapeTicketPath(ctx, x, y, w, h, r, notchX, notchR) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(notchX - notchR, y);
  ctx.arc(notchX, y, notchR, Math.PI, 0, true);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(notchX + notchR, y + h);
  ctx.arc(notchX, y + h, notchR, 0, Math.PI, true);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

export async function renderVigilPassLandscape(o) {
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
  const logoMark = await loadLogoMark();
  const text = o.text || {};
  const LW = 1400;
  const LH = 720;
  const c = document.createElement("canvas");
  c.width = LW;
  c.height = LH;
  const ctx = c.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, LW, LH);
  bg.addColorStop(0, "#040712");
  bg.addColorStop(0.5, "#0b132b");
  bg.addColorStop(1, "#05070e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LW, LH);
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = "rgba(220,228,255," + (0.15 + rnd() * 0.5).toFixed(2) + ")";
    ctx.beginPath(); ctx.arc(rnd() * LW, rnd() * LH, 0.5 + rnd() * 1.2, 0, Math.PI * 2); ctx.fill();
  }

  const tx = 36, ty = 28, tw = LW - 72, th = LH - 56, notchX = 860;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 12;
  landscapeTicketPath(ctx, tx, ty, tw, th, 26, notchX, 18);
  const card = ctx.createLinearGradient(0, ty, 0, ty + th);
  card.addColorStop(0, "#0e1530");
  card.addColorStop(0.55, "#0a1024");
  card.addColorStop(1, "#070a18");
  ctx.fillStyle = card;
  ctx.fill();
  ctx.restore();
  landscapeTicketPath(ctx, tx, ty, tw, th, 26, notchX, 18);
  ctx.strokeStyle = "rgba(245,200,110,0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = "rgba(245,200,110,0.45)";
  ctx.beginPath(); ctx.moveTo(notchX, ty + 28); ctx.lineTo(notchX, ty + th - 28); ctx.stroke();
  ctx.setLineDash([]);

  drawLogoStamp(ctx, logoMark, tx + 78, ty + 70, 56);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(245,200,110,0.95)";
  fitFont(ctx, text.header || "999 CLUB · MIDNIGHT VIGIL PASS", "600", 26, SERIF, 620);
  ctx.fillText(text.header || "999 CLUB · MIDNIGHT VIGIL PASS", tx + 120, ty + 64);
  ctx.fillStyle = "rgba(220,224,245,0.75)";
  fitFont(ctx, text.sub || "", "400", 20, SANS, 620);
  ctx.fillText(text.sub || "", tx + 120, ty + 94);

  ctx.save();
  ctx.shadowColor = "rgba(200,210,255,0.55)"; ctx.shadowBlur = 28;
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 108px " + SERIF;
  ctx.fillText("999", tx + 56, ty + 214);
  ctx.restore();

  ctx.fillStyle = "rgba(245,200,110,0.9)";
  ctx.font = "500 20px " + SERIF;
  ctx.fillText(text.turning || "TURNING 666 INTO 999", tx + 56, ty + 258);

  ctx.fillStyle = "rgba(200,206,235,0.7)";
  fitFont(ctx, text.keeper || "VIGIL KEEPER · GLOBAL NO.", "500", 18, SANS, 700);
  ctx.fillText(text.keeper || "VIGIL KEEPER · GLOBAL NO.", tx + 56, ty + 312);
  ctx.fillStyle = "#ffffff";
  const numberLabel = o.number == null
    ? (text.unknownNumber || "NO. ——")
    : "NO. " + String(o.number).padStart(6, "0");
  fitFont(ctx, numberLabel, "600", 58, SERIF, 700, 28);
  ctx.fillText(numberLabel, tx + 56, ty + 376);

  const rows = [
    [text.country || "COUNTRY", o.country || "—"],
    [text.countryLights || "LIGHTS FROM THIS COUNTRY", String(o.countryLights ?? "—")],
    [text.time || "LOCAL TIME", (o.date ? o.date + "  " : "") + (o.time || "")],
  ];
  let y = ty + 428;
  rows.forEach(([k, v]) => {
    ctx.fillStyle = "rgba(200,206,235,0.62)";
    fitFont(ctx, k, "500", 16, SANS, 280);
    ctx.fillText(k, tx + 56, y);
    ctx.fillStyle = "#f4efe4";
    fitFont(ctx, v, "600", 24, SERIF, 400);
    ctx.fillText(v, tx + 340, y);
    y += 42;
  });

  const tribute = o.tribute || text.quote || "Long Live 999";
  ctx.fillStyle = "rgba(230,222,255,0.85)";
  const s = fitFont(ctx, "“" + tribute + "”", "italic 500", 24, SERIF, 720, 16);
  ctx.font = "italic 500 " + s + "px " + SERIF;
  ctx.fillText("“" + tribute + "”", tx + 56, ty + th - 36);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(200,206,235,0.7)";
  ctx.font = "500 18px " + SANS;
  ctx.fillText(text.stamps || "UNLOCKED ALBUM MEMORIES", notchX + (tx + tw - notchX) / 2, ty + 78);
  const size = 148, gap = 22;
  const colW = tx + tw - notchX;
  const x0 = notchX + (colW - (size * 2 + gap)) / 2;
  for (let i = 0; i < 4; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = x0 + col * (size + gap);
    const yy = ty + 108 + row * (size + 52);
    const lit = !o.stamps || o.stamps[i];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, yy, size, size);
    ctx.clip();
    if (!lit) ctx.globalAlpha = 0.25;
    drawAlbumStamp(ctx, i, x, yy, size);
    ctx.restore();
    ctx.strokeStyle = lit ? "rgba(245,200,110,0.8)" : "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, yy, size, size);
    ctx.fillStyle = lit ? "rgba(245,220,170,0.95)" : "rgba(200,206,235,0.5)";
    ctx.font = "600 18px " + SERIF;
    ctx.fillText(ALBUM_MARKS[i][0] + " · " + ALBUM_MARKS[i][1], x + size / 2, yy + size + 26);
  }

  ctx.fillStyle = "rgba(200,206,235,0.55)";
  ctx.font = "400 16px " + SANS;
  ctx.fillText("JUICEWRLDSTOMB · 999", notchX + colW / 2, ty + th - 28);

  return new Promise((resolve) => c.toBlob((b) => resolve(b), "image/png"));
}
