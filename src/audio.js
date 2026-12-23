const BASE = import.meta.env.BASE_URL || "/";

export const ALBUMS = [
  { id: "gbgr", album: "Goodbye & Good Riddance", year: 2018, song: "Lucid Dreams", cover: "albums/gbgr.jpg", track: "tracks/gbgr-lucid-dreams.mp3", cols: 3, rows: 3 },
  { id: "drfl", album: "Death Race for Love", year: 2019, song: "Robbery", cover: "albums/drfl.jpg", track: "tracks/drfl-robbery.mp3", cols: 3, rows: 3 },
  { id: "lnd", album: "Legends Never Die", year: 2020, song: "Life's A Mess", cover: "albums/lnd.jpg", track: "tracks/lnd-lifes-a-mess.mp3", cols: 3, rows: 3 },
  { id: "fd", album: "Fighting Demons", year: 2021, song: "Already Dead", cover: "albums/fd.jpg", track: "tracks/fd-already-dead.mp3", cols: 3, rows: 3 },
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
    }, 40);
  }

  return {
    get current() { return current; },
    setVolume(v) { volume = Math.max(0, Math.min(1, v)); if (!ducked) { target = volume; apply(); } },
    setMuted(v) { muted = !!v; apply(); },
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
    stop() { player.pause(); current = null; },
  };
}
