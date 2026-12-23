const W = 900;
const H = 1260;
const SERIF = '"Cormorant Garamond", "Noto Serif", Georgia, serif';
const SANS = '"Noto Sans", "PingFang SC", system-ui, sans-serif';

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

export async function renderVigilPass({ number, country, countryLights, time, date, stamps, covers, text }) {
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch {}
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#140e0c");
  bg.addColorStop(1, "#090706");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const tx = 60, ty = 50, tw = W - 120, th = H - 100, notchY = 905;
  ticketPath(ctx, tx, ty, tw, th, 28, notchY, 22);
  ctx.fillStyle = "#16110f";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = "600 28px " + SERIF;
  ctx.fillText(text.header || "999 CLUB", W / 2, ty + 78);
  ctx.font = "400 22px " + SANS;
  ctx.fillStyle = "rgba(244,236,226,0.7)";
  ctx.fillText(text.sub || "", W / 2, ty + 116);

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 180px " + SERIF;
  ctx.fillText("999", W / 2, ty + 310);
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "500 22px " + SERIF;
  ctx.fillText(text.turning || "Turning 666 into 999", W / 2, ty + 360);

  ctx.fillStyle = "rgba(244,236,226,0.65)";
  ctx.font = "500 20px " + SANS;
  ctx.fillText(text.keeper || "VIGIL KEEPER", W / 2, ty + 430);
  ctx.fillStyle = "#fff";
  ctx.font = "600 72px " + SERIF;
  ctx.fillText("NO. " + String(number || 1).padStart(6, "0"), W / 2, ty + 510);

  const rows = [
    [text.country || "COUNTRY", country || "—"],
    [text.countryLights || "LIGHTS", String(countryLights ?? "—")],
    [text.time || "TIME", (date ? date + "  " : "") + (time || "")],
  ];
  let y = ty + 580;
  rows.forEach(([k, v]) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(244,236,226,0.6)";
    ctx.font = "500 20px " + SANS;
    ctx.fillText(k, tx + 70, y);
    ctx.textAlign = "right";
    ctx.fillStyle = "#f4ece2";
    ctx.font = "600 28px " + SERIF;
    ctx.fillText(v, tx + tw - 70, y);
    y += 56;
  });

  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath(); ctx.moveTo(tx + 34, notchY); ctx.lineTo(tx + tw - 34, notchY); ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(244,236,226,0.7)";
  ctx.font = "500 20px " + SANS;
  ctx.fillText(text.stamps || "ALBUMS", W / 2, notchY + 44);

  const size = 140, gap = 26;
  const totalW = size * 4 + gap * 3;
  const x0 = (W - totalW) / 2;
  for (let i = 0; i < 4; i++) {
    const x = x0 + i * (size + gap);
    const yy = notchY + 64;
    if (covers && covers[i]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, yy, size, size);
      ctx.clip();
      if (!stamps || !stamps[i]) ctx.globalAlpha = 0.28;
      ctx.drawImage(covers[i], x, yy, size, size);
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.strokeRect(x, yy, size, size);
  }

  ctx.fillStyle = "rgba(244,236,226,0.5)";
  ctx.font = "400 18px " + SANS;
  ctx.fillText("JUICEWRLDSTOMB · 999", W / 2, ty + th - 30);
  return new Promise((resolve) => c.toBlob((b) => resolve(b), "image/png"));
}
