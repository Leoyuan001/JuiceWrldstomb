// Zero-copyright soundtrack built entirely with the Web Audio API.
//
// Tracks:
//   "beat" (default) — "Lucid Dreams (Beat)": an ~84 BPM, F# minor late-night instrumental tribute.
//        Karplus-Strong plucked acoustic-guitar arpeggios, warm 808 sub-bass,
//        soft lo-fi snare/rimshot, delicate hi-hats, gentle reverb + dotted-eighth delay,
//        with a subtle rain / vinyl warmth underneath.
//   "rain" — "Rainy Night Ambience": filtered rain + vinyl crackle + slow warm pads
//        (softer breeze and airier pads by day).
//
// Nothing here reproduces the original recording; it is an original synthesized homage.

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ---------------- beat: chord progression (F# minor) ----------------
// Each bar: bass root, guitar chord tones, pad tones.
const BEAT_BARS = [
  { bass: 30, guitar: [54, 57, 61, 66, 69], pad: [54, 57, 61] }, // F#m
  { bass: 26, guitar: [50, 57, 62, 66, 69], pad: [50, 54, 57] }, // Dmaj7
  { bass: 33, guitar: [52, 57, 61, 64, 69], pad: [52, 57, 61] }, // Amaj7
  { bass: 28, guitar: [52, 56, 59, 64, 68], pad: [52, 56, 59] }, // E6
  { bass: 30, guitar: [54, 57, 61, 66, 69], pad: [54, 57, 61] }, // F#m
  { bass: 26, guitar: [50, 57, 62, 66, 69], pad: [50, 54, 57] }, // Dmaj7
  { bass: 25, guitar: [49, 52, 56, 61, 64], pad: [49, 52, 56] }, // C#m
  { bass: 25, guitar: [49, 52, 56, 59, 64], pad: [49, 56, 59] }, // C#7
];
// 16-step fingerpicking pattern: index into bar.guitar, null = rest
const PICK = [0, null, 2, 3, 1, null, 4, 3, 0, null, 2, 4, 1, 3, null, 2];
const PICK_B = [0, null, 2, 4, 1, 3, null, 4, 0, 2, null, 3, 1, null, 4, null];

const NIGHT_CHORDS = [
  [57, 60, 64, 67, 71],
  [53, 57, 60, 64, 69],
  [48, 55, 59, 62, 64],
  [52, 55, 59, 62, 66],
];
const DAY_CHORDS = [
  [60, 64, 67, 71, 74],
  [57, 60, 64, 67, 71],
  [53, 57, 60, 64, 67],
  [55, 59, 62, 66, 69],
];

export function createSoundscape() {
  let ctx = null;
  let master, beatBus, padBus, noiseBus, padLp, guitarBus, drumBus;
  let noiseBuf = null;
  let rain = null;
  let crackleTimer = 0;
  let chordTimer = 0;
  let chordIndex = 0;
  let mode = "night";
  let track = "beat";
  let playing = true;
  let volume = 0.7;
  let muted = false;
  let duck = 1;
  let started = false;

  // beat sequencer
  const BPM = 84;
  const STEP = 60 / BPM / 4; // 16th note
  let seqTimer = 0;
  let nextStepTime = 0;
  let step = 0; // absolute 16th step
  const ksCache = new Map();

  function makeNoiseBuffer() {
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.96 + white * 0.04 * 3.2;
        d[i] = last;
      }
    }
    return buf;
  }

  function whiteBuffer(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  let whiteBuf = null;

  function impulse(seconds = 3.2, decay = 2.6) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function applyGain(ramp = 0.6) {
    if (!ctx) return;
    const target = muted || !playing ? 0 : volume * duck;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(target, ctx.currentTime, ramp / 3);
  }

  /* ---------------- rain + vinyl ---------------- */
  function startRain() {
    if (rain) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 380;
    const lp2 = ctx.createBiquadFilter();
    lp2.type = "lowpass";
    lp2.frequency.value = 2600;
    lp2.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.value = 0;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.01;
    lfo.connect(lfoGain).connect(g.gain);
    lfo.start();
    src.connect(hp).connect(lp2).connect(g).connect(noiseBus);
    src.start();
    rain = { src, g, lp2, hp, lfo };
    applyRainLevel(true);
  }

  function applyRainLevel(initial = false) {
    if (!rain) return;
    const t = ctx.currentTime;
    const night = mode === "night";
    let level;
    if (track === "beat") level = 0.028;
    else level = night ? 0.06 : 0.024;
    rain.g.gain.setTargetAtTime(level, t, initial ? 0.05 : 1.2);
    const airy = track === "rain" && !night;
    rain.lp2.frequency.setTargetAtTime(airy ? 900 : 2300, t, 1.2);
    rain.hp.frequency.setTargetAtTime(airy ? 160 : 360, t, 1.2);
  }

  function crackle() {
    if (!ctx) return;
    if (track === "rain" && mode !== "night") return;
    const n = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const t = ctx.currentTime + Math.random() * 0.25;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1800 + Math.random() * 2600;
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      const amp = (track === "beat" ? 0.035 : 0.06) + Math.random() * 0.07;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(amp, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.012 + Math.random() * 0.02);
      src.connect(bp).connect(g).connect(noiseBus);
      src.start(t, Math.random() * 3);
      src.stop(t + 0.08);
    }
  }

  function scheduleCrackle() {
    window.clearTimeout(crackleTimer);
    crackleTimer = window.setTimeout(() => {
      crackle();
      scheduleCrackle();
    }, 90 + Math.random() * 380);
  }

  /* ---------------- pads (rain ambience + beat backing) ---------------- */
  function epNote(midi, t, dur, vel, pan, dest) {
    const f = mtof(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.09);
    g.gain.exponentialRampToValueAtTime(vel * 0.45, t + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    const o1 = ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.12;
    const o3 = ctx.createOscillator();
    o3.type = "triangle";
    o3.frequency.value = f;
    o3.detune.value = 6;
    const g3 = ctx.createGain();
    g3.gain.value = 0.08;
    const trem = ctx.createOscillator();
    trem.frequency.value = 4.2;
    const tremG = ctx.createGain();
    tremG.gain.value = 0.08;
    trem.connect(tremG).connect(g.gain);
    o1.connect(g);
    o2.connect(g2).connect(g);
    o3.connect(g3).connect(g);
    g.connect(p).connect(dest || padLp);
    [o1, o2, o3, trem].forEach((o) => {
      o.start(t);
      o.stop(t + dur + 0.1);
    });
  }

  function padNote(midi, t, dur, vel, attack) {
    const f = mtof(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + (attack || dur * 0.35));
    g.gain.setValueAtTime(vel, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    [-7, 7].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = f;
      o.detune.value = det;
      o.connect(g);
      o.start(t);
      o.stop(t + dur + 0.1);
    });
    g.connect(padLp);
  }

  function playChord() {
    if (!ctx || track !== "rain") return;
    const night = mode === "night";
    const chords = night ? NIGHT_CHORDS : DAY_CHORDS;
    const chord = chords[chordIndex % chords.length];
    chordIndex++;
    const t = ctx.currentTime + 0.05;
    const dur = night ? 7.2 : 8.4;
    chord.forEach((m, i) => {
      const vel = (night ? 0.085 : 0.06) * (i === 0 ? 1.1 : 1) * (0.9 + Math.random() * 0.2);
      epNote(m, t + i * (night ? 0.11 : 0.16), dur - i * 0.1, vel, (i - 2) * 0.18);
    });
    padNote(chord[0] - 12, t, dur + 1.2, night ? 0.07 : 0.05);
    padNote(chord[2], t + 0.3, dur, night ? 0.025 : 0.03);
    padLp.frequency.setTargetAtTime(night ? 1150 : 1750, t, 1.5);
  }

  function scheduleChord() {
    window.clearTimeout(chordTimer);
    if (track === "rain") playChord();
    chordTimer = window.setTimeout(scheduleChord, mode === "night" ? 6400 : 7600);
  }

  /* ---------------- guitar: Karplus-Strong pluck ---------------- */
  function ksBuffer(midi) {
    if (ksCache.has(midi)) return ksCache.get(midi);
    const sr = ctx.sampleRate;
    const freq = mtof(midi);
    const seconds = 3.2;
    const len = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);
    const N = Math.max(2, Math.round(sr / freq - 0.5));
    const ring = new Float32Array(N);
    // excitation: softened noise burst (finger, not pick click)
    let prev = 0;
    for (let i = 0; i < N; i++) {
      const w = Math.random() * 2 - 1;
      prev = prev * 0.45 + w * 0.55;
      ring[i] = prev;
    }
    // decay depends slightly on pitch; higher notes ring a little shorter
    const decay = 0.9965 - Math.max(0, midi - 50) * 0.00006;
    let idx = 0;
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const cur = ring[idx];
      const nxt = ring[(idx + 1) % N];
      ring[idx] = 0.5 * (cur + nxt) * decay;
      idx = (idx + 1) % N;
      // body warmth: gentle one-pole low-pass
      lp = lp + 0.55 * (cur - lp);
      const env = Math.min(1, i / 40) * Math.pow(1 - i / len, 0.6);
      out[i] = lp * env;
    }
    ksCache.set(midi, buf);
    return buf;
  }

  function pluck(midi, t, vel, pan) {
    const src = ctx.createBufferSource();
    src.buffer = ksBuffer(midi);
    src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.002;
    const g = ctx.createGain();
    g.gain.value = vel;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    src.connect(g).connect(p).connect(guitarBus);
    src.start(t);
    src.stop(t + 3.2);
  }

  /* ---------------- 808 sub bass ---------------- */
  function bass808(midi, t, dur, vel) {
    const f = mtof(midi);
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(f * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    const o2 = ctx.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = f;
    const g2 = ctx.createGain();
    g2.gain.value = 0.18;
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * 2 - 1;
      curve[i] = Math.tanh(x * 1.6);
    }
    shaper.curve = curve;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 220;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.02);
    g.gain.setValueAtTime(vel, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(shaper);
    o2.connect(g2).connect(shaper);
    shaper.connect(lp).connect(g).connect(beatBus);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  /* ---------------- drums ---------------- */
  function noiseHit(t, dur, type, freq, q, vel, dest) {
    const src = ctx.createBufferSource();
    src.buffer = whiteBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest || drumBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  function snare(t, vel) {
    // soft lo-fi snare: muffled noise body + a little tone
    noiseHit(t, 0.2, "bandpass", 1700, 0.7, vel * 0.55);
    noiseHit(t, 0.12, "highpass", 4200, 0.6, vel * 0.18);
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g).connect(drumBus);
    o.start(t);
    o.stop(t + 0.15);
  }

  function rim(t, vel) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = 820;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1500;
    bp.Q.value = 1.4;
    o.connect(g).connect(bp).connect(drumBus);
    o.start(t);
    o.stop(t + 0.06);
    noiseHit(t, 0.03, "bandpass", 2600, 2, vel * 0.4);
  }

  function hat(t, vel, open) {
    noiseHit(t, open ? 0.22 : 0.045, "highpass", 7200, 0.7, vel);
  }

  /* ---------------- beat sequencer ---------------- */
  function scheduleStep(absStep, t) {
    const bar = Math.floor(absStep / 16) % BEAT_BARS.length;
    const s = absStep % 16;
    const cycle = Math.floor(absStep / (16 * BEAT_BARS.length));
    const b = BEAT_BARS[bar];
    const swing = s % 2 === 1 ? STEP * 0.12 : 0; // light lo-fi swing
    const tt = t + swing;

    // guitar arpeggio
    const pattern = cycle % 2 === 0 ? PICK : PICK_B;
    const gi = pattern[s];
    if (gi !== null && gi !== undefined) {
      const accent = s === 0 ? 1.15 : s % 4 === 0 ? 1.0 : 0.82;
      const vel = 0.34 * accent * (0.92 + Math.random() * 0.14);
      pluck(b.guitar[gi], tt, vel, -0.18 + (gi / 4) * 0.36);
      // occasional soft octave shimmer on the top note
      if (gi === 4 && Math.random() < 0.25) pluck(b.guitar[gi] + 12 > 84 ? b.guitar[gi] : b.guitar[gi], tt + 0.01, vel * 0.25, 0.3);
    }

    // 808: root on 1, a soft re-hit later in the bar
    if (s === 0) bass808(b.bass, t, STEP * 9, 0.5);
    if (s === 10 && bar % 2 === 1) bass808(b.bass, t, STEP * 5, 0.36);
    if (s === 14 && bar === BEAT_BARS.length - 1) bass808(b.bass + 1, t, STEP * 2, 0.28);

    // drums
    if (s === 4 || s === 12) snare(t, 0.55);
    if (s === 7 && bar % 4 === 3) rim(tt, 0.28);
    if (s === 15 && bar % 2 === 1) rim(tt, 0.2);
    if (s % 2 === 0) hat(tt, s % 4 === 0 ? 0.09 : 0.065, false);
    else if (s % 4 === 3 && bar % 2 === 1) hat(tt, 0.05, false);
    if (s === 14 && bar % 4 === 1) hat(t, 0.05, true);

    // warm pad under each bar
    if (s === 0) {
      const dur = STEP * 16 + 0.6;
      b.pad.forEach((m) => padNote(m, t, dur, 0.022, 1.1));
    }
  }

  function seqTick() {
    if (!ctx || track !== "beat") return;
    while (nextStepTime < ctx.currentTime + 0.16) {
      if (nextStepTime >= ctx.currentTime - 0.05) scheduleStep(step, Math.max(nextStepTime, ctx.currentTime));
      nextStepTime += STEP;
      step++;
    }
  }

  function startSeq() {
    window.clearInterval(seqTimer);
    nextStepTime = ctx.currentTime + 0.08;
    seqTimer = window.setInterval(seqTick, 40);
  }
  function stopSeq() {
    window.clearInterval(seqTimer);
    seqTimer = 0;
  }

  function applyTrack(initial = false) {
    if (!ctx) return;
    const t = ctx.currentTime;
    beatBus.gain.setTargetAtTime(track === "beat" ? 1 : 0, t, 0.4);
    if (track === "beat") {
      if (!seqTimer) startSeq();
      window.clearTimeout(chordTimer);
    } else {
      window.setTimeout(() => {
        if (track !== "beat") stopSeq();
      }, 1500);
      window.clearTimeout(chordTimer);
      chordTimer = window.setTimeout(scheduleChord, initial ? 200 : 900);
    }
    applyRainLevel(initial);
  }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    const masterLp = ctx.createBiquadFilter();
    masterLp.type = "lowpass";
    masterLp.frequency.value = 9000;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    comp.attack.value = 0.01;
    comp.release.value = 0.25;
    master.connect(masterLp).connect(comp).connect(ctx.destination);

    noiseBus = ctx.createGain();
    noiseBus.gain.value = 1;
    noiseBus.connect(master);

    // pads
    padBus = ctx.createGain();
    padBus.gain.value = 1;
    padLp = ctx.createBiquadFilter();
    padLp.type = "lowpass";
    padLp.frequency.value = 1300;
    padLp.Q.value = 0.5;
    const padConv = ctx.createConvolver();
    padConv.buffer = impulse();
    const padWet = ctx.createGain();
    padWet.gain.value = 0.35;
    padLp.connect(padBus);
    padLp.connect(padConv).connect(padWet).connect(padBus);
    padBus.connect(master);

    // beat bus: guitar + 808 + drums, with reverb and dotted-eighth delay on the guitar
    beatBus = ctx.createGain();
    beatBus.gain.value = track === "beat" ? 1 : 0;
    const beatLp = ctx.createBiquadFilter();
    beatLp.type = "lowpass";
    beatLp.frequency.value = 7200; // keep it warm, never harsh
    beatBus.connect(beatLp).connect(master);

    guitarBus = ctx.createGain();
    guitarBus.gain.value = 0.9;
    const gTone = ctx.createBiquadFilter();
    gTone.type = "lowpass";
    gTone.frequency.value = 3800;
    gTone.Q.value = 0.6;
    const body = ctx.createBiquadFilter();
    body.type = "peaking";
    body.frequency.value = 220;
    body.gain.value = 2.5;
    guitarBus.connect(body).connect(gTone).connect(beatBus);

    const rev = ctx.createConvolver();
    rev.buffer = impulse(3.6, 2.2);
    const revWet = ctx.createGain();
    revWet.gain.value = 0.32;
    gTone.connect(rev).connect(revWet).connect(beatBus);

    const dly = ctx.createDelay(2);
    dly.delayTime.value = STEP * 3; // dotted eighth
    const fb = ctx.createGain();
    fb.gain.value = 0.3;
    const dlp = ctx.createBiquadFilter();
    dlp.type = "lowpass";
    dlp.frequency.value = 2400;
    const dWet = ctx.createGain();
    dWet.gain.value = 0.22;
    gTone.connect(dly);
    dly.connect(dlp).connect(fb).connect(dly);
    dlp.connect(dWet).connect(beatBus);

    drumBus = ctx.createGain();
    drumBus.gain.value = 0.8;
    const drumLp = ctx.createBiquadFilter();
    drumLp.type = "lowpass";
    drumLp.frequency.value = 8500;
    drumBus.connect(drumLp).connect(beatBus);
    const drumRev = ctx.createGain();
    drumRev.gain.value = 0.12;
    drumLp.connect(rev);
    revWet.gain.value = 0.32;
    void drumRev;

    noiseBuf = makeNoiseBuffer();
    whiteBuf = whiteBuffer(1.0);
    return true;
  }

  return {
    start() {
      if (!started) {
        if (!build()) return;
        started = true;
        startRain();
        scheduleCrackle();
        applyTrack(true);
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      applyGain(2.5);
    },
    get started() {
      return started;
    },
    setPlaying(p) {
      playing = !!p;
      if (ctx && playing && ctx.state === "suspended") ctx.resume().catch(() => {});
      applyGain(playing ? 1.2 : 0.5);
    },
    get playing() {
      return playing;
    },
    setTrack(next) {
      const nt = next === "rain" ? "rain" : "beat";
      if (nt === track) return;
      track = nt;
      applyTrack(false);
    },
    get track() {
      return track;
    },
    setMode(next) {
      const m = next === "night" ? "night" : "day";
      if (m === mode) return;
      mode = m;
      if (!ctx) return;
      applyRainLevel();
    },
    setVolume(v) {
      volume = Math.max(0, Math.min(1, v));
      applyGain(0.2);
    },
    setMuted(m) {
      muted = !!m;
      applyGain(0.4);
    },
    duck(on) {
      duck = on ? 0.1 : 1;
      applyGain(0.8);
    },
    chime(i = 0) {
      if (!ctx || muted || !playing) return;
      const notes = [66, 69, 73, 76, 78]; // F# minor pentatonic-ish, in key with the beat
      const t = ctx.currentTime + 0.02;
      pluck(notes[i % notes.length], t, 0.5, 0);
      pluck(notes[i % notes.length] + 12, t + 0.09, 0.22, 0.2);
    },
    finale() {
      if (!ctx || muted || !playing) return;
      const t = ctx.currentTime + 0.05;
      [54, 57, 61, 66, 69, 73].forEach((m, i) => pluck(m, t + i * 0.16, 0.42, (i - 2.5) * 0.15));
    },
    get contextState() {
      return ctx ? ctx.state : "none";
    },
    get bpm() {
      return BPM;
    },
  };
}
