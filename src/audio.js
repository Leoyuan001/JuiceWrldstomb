const BASE = import.meta.env.BASE_URL || "/";

export const ALBUMS = [
  { id: "gbgr", album: "Goodbye & Good Riddance", year: 2018, song: "Lucid Dreams", cover: "albums/gbgr.jpg", track: "tracks/gbgr-lucid-dreams.mp3" },
  { id: "drfl", album: "Death Race for Love", year: 2019, song: "Robbery", cover: "albums/drfl.jpg", track: "tracks/drfl-robbery.mp3" },
  { id: "lnd", album: "Legends Never Die", year: 2020, song: "Life's A Mess", cover: "albums/lnd.jpg", track: "tracks/lnd-lifes-a-mess.mp3" },
  { id: "fd", album: "Fighting Demons", year: 2021, song: "Already Dead", cover: "albums/fd.jpg", track: "tracks/fd-already-dead.mp3" },
];

export function createAudioEngine() {
  const player = new Audio();
  player.preload = "auto";
  player.loop = true;
  let volume = 0.7;
  let muted = false;
  let current = null;
  let fadeTimer = 0;
  let target = 0.7;
  let ducked = false;
  let ambience = null;
  let ambienceGain = null;
  let ambienceLevel = 0;

  function apply() {
    player.volume = muted ? 0 : target;
    player.muted = muted;
  }

  function fadeTo(next, ms = 700) {
    window.clearInterval(fadeTimer);
    const start = target;
    const t0 = performance.now();
    fadeTimer = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / ms);
      target = start + (next - start) * p;
      apply();
      if (p >= 1) window.clearInterval(fadeTimer);
    }, 33);
  }

  return {
    get current() { return current; },
    setVolume(v) {
      volume = Math.max(0, Math.min(1, v));
      if (!ducked) { target = volume; apply(); }
      if (ambienceGain && ambience && !muted) ambienceGain.gain.setTargetAtTime(ambienceLevel, ambience.currentTime, 0.03);
    },
    setMuted(v) {
      muted = !!v;
      apply();
      if (ambienceGain && ambience) ambienceGain.gain.setTargetAtTime(muted ? 0 : ambienceLevel, ambience.currentTime, 0.03);
    },
    get muted() { return muted; },
    async playAlbum(id) {
      const album = ALBUMS.find((a) => a.id === id);
      if (!album) return;
      if (current === id && !player.paused) return;
      current = id;
      player.src = BASE + album.track;
      try { await player.play(); } catch {}
      if (!ducked) fadeTo(volume, 800);
    },
    pause() { player.pause(); },
    resume() { if (current) player.play().catch(() => {}); },
    duck() { ducked = true; fadeTo(0, 500); },
    unduck() { ducked = false; fadeTo(volume, 800); if (current) player.play().catch(() => {}); },
    startAmbience() {
      if (ambience) return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
        data[i] = last;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 480;
      ambienceGain = ctx.createGain();
      ambienceGain.gain.value = 0;
      src.connect(filter);
      filter.connect(ambienceGain);
      ambienceGain.connect(ctx.destination);
      src.start();
      ambience = ctx;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    },
    fadeAmbience(to, ms = 1200) {
      if (!ambienceGain || !ambience) return;
      const targetLevel = muted ? 0 : Math.max(0, Math.min(1, to)) * volume * 0.22;
      const start = ambienceLevel;
      const t0 = performance.now();
      const tick = () => {
        const p = Math.min(1, (performance.now() - t0) / ms);
        ambienceLevel = start + (targetLevel - start) * p;
        ambienceGain.gain.setTargetAtTime(ambienceLevel, ambience.currentTime, 0.03);
        if (p < 1) window.setTimeout(tick, 33);
      };
      tick();
    },
    stop() { player.pause(); current = null; },
  };
}
