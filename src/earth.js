// Lazy host for the 3D night Earth. The Three.js module and its texture load
// only when the finale asks for them, and a missing WebGL context leaves the
// rest of the site running.

const noop = {
  resize() {},
  start() {},
  stop() {},
  setBeacons() {},
  focusCountry() {},
  fireArc() {},
  setAlpha() {},
  setHorizon() {},
  get rotation() { return 0; },
  setZoom() {},
  getZoom() { return 0; },
  dispose() {},
};

function preferSmallTexture() {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const phone = coarse || window.innerWidth <= 820;
  const lowMemory = (navigator.deviceMemory && navigator.deviceMemory <= 2) || !!navigator.connection?.saveData;
  return phone || lowMemory;
}

function webglAvailable() {
  try {
    const probe = document.createElement("canvas");
    return !!(probe.getContext("webgl2") || probe.getContext("webgl") || probe.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

function freshCanvas(canvas) {
  const next = canvas.cloneNode(false);
  next.className = canvas.className;
  next.id = canvas.id;
  canvas.replaceWith(next);
  return next;
}

export function createEarth(canvas) {
  let liveCanvas = canvas;
  let impl = noop;
  let loading = null;
  let started = false;
  let horizon = null;
  let alpha = 1;
  let beacons = [];
  let focus = null;
  let zoom = 0;

  function applyState() {
    if (impl === noop) return;
    impl.setHorizon(horizon);
    impl.setAlpha(alpha);
    impl.setBeacons(beacons);
    if (focus) impl.focusCountry(focus);
    impl.setZoom(zoom);
    impl.resize();
    if (started) impl.start();
  }

  function load() {
    if (loading) return loading;
    loading = (async () => {
      if (!webglAvailable()) {
        impl = noop;
        return impl;
      }
      try {
        const mod = await import("./earth3d.js");
        liveCanvas = freshCanvas(liveCanvas);
        const base = import.meta.env.BASE_URL || "/";
        impl = mod.createEarth(liveCanvas, {
          textureBase: new URL("assets/", new URL(base, location.href)).href,
          texture: preferSmallTexture() ? "1024" : "2048",
        });
        applyState();
        return impl;
      } catch {
        impl = noop;
        return impl;
      }
    })();
    return loading;
  }

  return {
    load,
    get canvas() { return liveCanvas; },
    resize() { impl.resize(); },
    start() {
      started = true;
      load().then(() => { if (started) impl.start(); });
    },
    stop() {
      started = false;
      impl.stop();
    },
    setBeacons(list) {
      beacons = Array.isArray(list) ? list : [];
      impl.setBeacons(beacons);
    },
    focusCountry(code) {
      focus = code || null;
      impl.focusCountry(code);
    },
    fireArc(code) { impl.fireArc(code); },
    setAlpha(value) {
      alpha = value;
      impl.setAlpha(value);
    },
    setHorizon(next) {
      horizon = next;
      impl.setHorizon(next);
    },
    get rotation() { return impl.rotation; },
    setZoom(value) {
      zoom = value;
      impl.setZoom(value);
    },
    getZoom() { return impl.getZoom(); },
    dispose() {
      started = false;
      impl.dispose();
    },
  };
}
