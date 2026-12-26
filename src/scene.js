export function requiredSceneBox(sc) {
  let minX = 1;
  let minY = 1;
  let maxX = 0;
  let maxY = 0;
  const add = (x, y, w, h) => {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w);
    maxY = Math.max(maxY, y + h);
  };
  add(sc.tomb.x, sc.tomb.y, sc.tomb.w, sc.tomb.h);
  add(sc.mic.x, sc.mic.y, sc.mic.w, sc.mic.h);
  add(sc.mail.x, sc.mail.y, sc.mail.w, sc.mail.h);
  sc.shards.forEach((sh) => add(sh.x, sh.y, sh.w, sh.w * 0.95));
  add(0.68, 0.16, 0.3, 0.36);
  return {
    x: Math.max(0, minX - 0.02),
    y: Math.max(0, minY - 0.03),
    r: Math.min(1, maxX + 0.02),
    b: Math.min(1, maxY + 0.025),
  };
}

export function layoutPortraitScene(sc, viewW, viewH) {
  const topReserve = 72;
  const bottomReserve = 118;
  const usableH = Math.max(260, viewH - topReserve - bottomReserve);
  const tombTargetW = Math.min(viewW * 0.58, usableH * 0.46, 320);
  const scale = tombTargetW / Math.max(1, sc.tomb.w * sc.w);
  const dw = sc.w * scale;
  const dh = sc.h * scale;
  const tombCx = (sc.tomb.x + sc.tomb.w / 2) * dw;
  const tombCy = (sc.tomb.y + sc.tomb.h * 0.46) * dh;
  let ox = viewW * 0.5 - tombCx;
  let oy = topReserve + usableH * 0.34 - tombCy;
  const tombLeft = ox + sc.tomb.x * dw;
  const tombRight = ox + (sc.tomb.x + sc.tomb.w) * dw;
  const tombTop = oy + sc.tomb.y * dh;
  const tombBottom = oy + (sc.tomb.y + sc.tomb.h) * dh;
  if (tombLeft < 10) ox += 10 - tombLeft;
  if (tombRight > viewW - 10) ox -= tombRight - (viewW - 10);
  if (tombTop < topReserve) oy += topReserve - tombTop;
  if (tombBottom > viewH - bottomReserve - 36) oy -= tombBottom - (viewH - bottomReserve - 36);
  return { scale, dw, dh, ox, oy, box: requiredSceneBox(sc) };
}

export function layoutMobileLandscapeScene(sc, viewW, viewH, bottomReserve) {
  const box = requiredSceneBox(sc);
  const hintBand = Math.max(bottomReserve || 0, Math.min(34, Math.max(24, viewH * 0.085)));
  const usableH = Math.max(200, viewH - hintBand);
  let scale = usableH / sc.h;
  if (sc.w * scale > viewW) scale = viewW / sc.w;
  const dw = sc.w * scale;
  const dh = sc.h * scale;
  let ox = (viewW - dw) / 2;
  let oy = Math.max(0, (usableH - dh) / 2);
  const stoneBottom = oy + box.b * dh;
  if (stoneBottom > usableH) oy -= stoneBottom - usableH;
  const lanternTop = oy + 0.16 * dh;
  if (lanternTop < 6) oy += 6 - lanternTop;
  if (dw >= viewW) ox = Math.min(0, Math.max(viewW - dw, ox));
  else ox = (viewW - dw) / 2;
  return { scale, dw, dh, ox, oy, box };
}

export function layoutCoverScene(sc, viewW, viewH) {
  const box = requiredSceneBox(sc);
  const boxW = Math.max(1, (box.r - box.x) * sc.w);
  const boxH = Math.max(1, (box.b - box.y) * sc.h);
  const cover = Math.max(viewW / sc.w, viewH / sc.h);
  const fit = Math.min(viewW / boxW, viewH / boxH);
  const scale = Math.min(cover, fit);
  const dw = sc.w * scale;
  const dh = sc.h * scale;
  let ox = viewW * 0.5 - dw * ((box.x + box.r) / 2);
  let oy = viewH * 0.5 - dh * ((box.y + box.b) / 2);
  if (dw >= viewW) ox = Math.min(0, Math.max(viewW - dw, ox));
  else ox = (viewW - dw) / 2;
  if (dh >= viewH) oy = Math.min(0, Math.max(viewH - dh, oy));
  return { scale, dw, dh, ox, oy, box };
}

function drawCoverRegion(ctx, img, sx, sy, sw, sh, dx, dy, dw, dh) {
  if (dw <= 1 || dh <= 1 || sw <= 1 || sh <= 1) return;
  const scale = Math.max(dw / sw, dh / sh);
  const rw = sw * scale;
  const rh = sh * scale;
  const rx = dx + (dw - rw) / 2;
  const ry = dy + (dh - rh) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, rx, ry, rw, rh);
  ctx.restore();
}

export function paintExtendedScene(canvas, img, layout, viewW, viewH) {
  if (!canvas || !img || !img.naturalWidth) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(viewW * dpr));
  canvas.height = Math.max(1, Math.round(viewH * dpr));
  canvas.style.width = viewW + "px";
  canvas.style.height = viewH + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, viewW, viewH);

  const { ox, oy, dw, dh } = layout;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  ctx.fillStyle = "#5a301c";
  ctx.fillRect(0, 0, viewW, viewH);

  if (oy > 0.5) {
    drawCoverRegion(ctx, img, 0, 0, iw * 0.46, ih * 0.5, 0, 0, viewW, oy + dh * 0.22);
  }
  if (oy + dh < viewH - 0.5) {
    const top = Math.max(0, oy + dh * 0.78);
    drawCoverRegion(ctx, img, iw * 0.02, ih * 0.7, iw * 0.5, ih * 0.3, 0, top, viewW, viewH - top);
  }
  if (ox > 0.5) {
    drawCoverRegion(ctx, img, 0, 0, iw * 0.2, ih, 0, 0, ox + 10, viewH);
  }
  if (ox + dw < viewW - 0.5) {
    const left = ox + dw - 10;
    drawCoverRegion(ctx, img, iw * 0.8, 0, iw * 0.2, ih, left, 0, viewW - left, viewH);
  }
}

function drawFeatheredArt(ctx, img, ox, oy, dw, dh, featherX, featherY, dpr) {
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.round(dw * dpr));
  off.height = Math.max(1, Math.round(dh * dpr));
  const o = off.getContext("2d");
  o.setTransform(dpr, 0, 0, dpr, 0, 0);
  o.drawImage(img, 0, 0, dw, dh);
  o.globalCompositeOperation = "destination-in";
  if (featherX > 0.5) {
    const gx = o.createLinearGradient(0, 0, dw, 0);
    const fx = Math.min(0.45, featherX / dw);
    gx.addColorStop(0, "rgba(0,0,0,0)");
    gx.addColorStop(fx, "rgba(0,0,0,1)");
    gx.addColorStop(1 - fx, "rgba(0,0,0,1)");
    gx.addColorStop(1, "rgba(0,0,0,0)");
    o.fillStyle = gx;
    o.fillRect(0, 0, dw, dh);
  }
  if (featherY > 0.5) {
    const gy = o.createLinearGradient(0, 0, 0, dh);
    const fy = Math.min(0.45, featherY / dh);
    gy.addColorStop(0, "rgba(0,0,0,0)");
    gy.addColorStop(fy, "rgba(0,0,0,1)");
    gy.addColorStop(1 - fy, "rgba(0,0,0,1)");
    gy.addColorStop(1, "rgba(0,0,0,0)");
    o.fillStyle = gy;
    o.fillRect(0, 0, dw, dh);
  }
  ctx.drawImage(off, ox, oy, dw, dh);
}

function paintClampedWing(ctx, img, side, ox, oy, dw, dh, viewW, viewH, feather) {
  const gap = side === "left" ? ox : viewW - (ox + dw);
  if (gap < 0.5) return;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const srcW = Math.max(8, iw * 0.035);
  const sx = side === "left" ? 0 : iw - srcW;
  ctx.save();
  ctx.filter = "blur(6px)";
  if (side === "left") ctx.drawImage(img, sx, 0, srcW, ih, -10, oy, ox + feather + 12, dh);
  else ctx.drawImage(img, sx, 0, srcW, ih, ox + dw - feather - 2, oy, gap + feather + 12, dh);
  ctx.restore();
}

function paintClampedBand(ctx, canvas, edge, oy, dh, viewW, viewH, feather, dpr) {
  const gap = edge === "top" ? oy : viewH - (oy + dh);
  if (gap < 0.5) return;
  const srcY = edge === "top"
    ? Math.max(0, Math.round(oy * dpr))
    : Math.min(canvas.height - 1, Math.round((oy + dh - 1) * dpr));
  ctx.save();
  ctx.beginPath();
  if (edge === "top") ctx.rect(0, 0, viewW, oy + feather);
  else ctx.rect(0, oy + dh - feather, viewW, gap + feather);
  ctx.clip();
  ctx.filter = "blur(16px)";
  if (edge === "top") ctx.drawImage(canvas, 0, srcY, canvas.width, 1, 0, -20, viewW, oy + feather + 28);
  else ctx.drawImage(canvas, 0, srcY, canvas.width, 1, 0, oy + dh - feather - 8, viewW, gap + feather + 28);
  ctx.restore();
}

export function paintSeamlessScene(canvas, img, layout, viewW, viewH) {
  if (!canvas || !img || !img.naturalWidth) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(viewW * dpr));
  canvas.height = Math.max(1, Math.round(viewH * dpr));
  canvas.style.width = viewW + "px";
  canvas.style.height = viewH + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, viewW, viewH);

  const { ox, oy, dw, dh } = layout;
  const featherX = ox > 0.5 || ox + dw < viewW - 0.5 ? 10 : 0;
  const featherY = oy > 0.5 || oy + dh < viewH - 0.5 ? 14 : 0;
  ctx.fillStyle = "#1c120e";
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.drawImage(img, ox, oy, dw, dh);
  paintClampedWing(ctx, img, "left", ox, oy, dw, dh, viewW, viewH, featherX);
  paintClampedWing(ctx, img, "right", ox, oy, dw, dh, viewW, viewH, featherX);
  if (oy > 0.5) {
    ctx.drawImage(img, 0, 0, img.naturalWidth, 1, ox, 0, dw, oy + 1);
    paintClampedBand(ctx, canvas, "top", oy, dh, viewW, viewH, Math.max(featherY, 12), dpr);
  }
  if (oy + dh < viewH - 0.5) {
    const srcY = Math.min(canvas.height - 1, Math.max(0, Math.round((oy + dh - 1) * dpr)));
    ctx.drawImage(canvas, 0, srcY, canvas.width, 1, 0, oy + dh - 1, viewW, viewH - (oy + dh) + 1);
    paintClampedBand(ctx, canvas, "bottom", oy, dh, viewW, viewH, Math.max(featherY, 12), dpr);
  }
  if (featherX > 0.5 || featherY > 0.5) drawFeatheredArt(ctx, img, ox, oy, dw, dh, featherX, featherY, dpr);
}
