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

export function paintCoverScene(canvas, img, layout, viewW, viewH) {
  if (!canvas || !img || !img.naturalWidth) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(viewW * dpr));
  canvas.height = Math.max(1, Math.round(viewH * dpr));
  canvas.style.width = viewW + "px";
  canvas.style.height = viewH + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#3a2216";
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.drawImage(img, layout.ox, layout.oy, layout.dw, layout.dh);
}
