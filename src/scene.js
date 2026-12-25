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

export function layoutMobileLandscapeScene(sc, viewW, viewH) {
  const box = requiredSceneBox(sc);
  const topReserve = 46;
  const bottomReserve = 34;
  const sideReserve = 10;
  const usableW = Math.max(240, viewW - sideReserve * 2);
  const usableH = Math.max(180, viewH - topReserve - bottomReserve);
  const boxW = Math.max(1, (box.r - box.x) * sc.w);
  const boxH = Math.max(1, (box.b - box.y) * sc.h);
  const scale = Math.min(usableW / boxW, usableH / boxH);
  const dw = sc.w * scale;
  const dh = sc.h * scale;
  let ox = sideReserve + usableW * 0.5 - dw * ((box.x + box.r) / 2);
  let oy = topReserve + usableH * 0.5 - dh * ((box.y + box.b) / 2);
  if (dw >= viewW) ox = Math.min(0, Math.max(viewW - dw, ox));
  else ox = Math.min(Math.max(ox, sideReserve - box.x * dw), viewW - sideReserve - box.r * dw);
  const minOy = topReserve - box.y * dh;
  const maxOy = viewH - bottomReserve - box.b * dh;
  oy = Math.min(Math.max(oy, Math.min(minOy, maxOy)), Math.max(minOy, maxOy));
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
