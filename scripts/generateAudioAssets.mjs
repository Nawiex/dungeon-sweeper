/**
 * Dungeon Sweeper — Procedural WAV Asset Generator (Node built-ins only)
 * Generates lightweight 16-bit 22.05kHz mono PCM .wav files inside /public/assets/audio/
 * optimized for fast web delivery on Vercel while preserving warm analog tone.
 * Run: node scripts/generateAudioAssets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SAMPLE_RATE = 22050;

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

/** Deterministic pseudo-random noise for clean drums & metallic clicks. */
function makeNoise(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

/** Soft tanh saturation for warm analog tone without harsh digital clipping. */
function softClip(x) {
  return Math.tanh(x * 1.15);
}

/** Encode mono Float32 samples [-1, 1] into a standard 16-bit PCM WAV Buffer. */
function encodeWavMono(samples, sampleRate = SAMPLE_RATE) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28); // Byte rate
  buffer.writeUInt16LE(2, 32); // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buffer;
}

function writeWav(relativePath, samples) {
  const fullPath = path.join(ROOT, relativePath);
  ensureDir(path.dirname(fullPath));
  fs.writeFileSync(fullPath, encodeWavMono(samples));
  const kb = (fs.statSync(fullPath).size / 1024).toFixed(1);
  console.log(`✓ Generated ${relativePath} (${kb} KB)`);
}

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * 1. bgm_exploration.wav
 * Seamless 4-bar atmospheric dungeon loop at 75 BPM (12.8 seconds exact):
 * Deep analog D-minor bassline + slow lo-fi dungeon drum beat + subtle crystalline pulse.
 */
function generateBgmExploration() {
  const bpm = 75;
  const beatSec = 60 / bpm; // 0.8s per beat
  const totalBeats = 16; // 4 bars of 4/4
  const durationSec = beatSec * totalBeats; // 12.8s
  const totalSamples = Math.round(durationSec * SAMPLE_RATE);
  const out = new Float32Array(totalSamples);
  const rand = makeNoise(4201);

  // Bass pattern in 8th notes (32 steps across 4 bars): D2, F2, G2, A2, C2, Bb1
  const bassNotes = [
    38, 0, 38, 41, 38, 0, 43, 41,
    38, 0, 38, 45, 43, 0, 41, 38,
    34, 0, 34, 38, 36, 0, 41, 38,
    36, 0, 36, 43, 41, 0, 40, 38,
  ];
  const eighthSec = beatSec / 2;

  // Atmospheric bell/pluck notes (sparse, Kurzgesagt cosmic-dungeon shimmer)
  const pluckEvents = [
    { beat: 0, midi: 62 },
    { beat: 1.5, midi: 69 },
    { beat: 3, midi: 65 },
    { beat: 4, midi: 64 },
    { beat: 6, midi: 69 },
    { beat: 7.5, midi: 72 },
    { beat: 8, midi: 70 },
    { beat: 10, midi: 65 },
    { beat: 12, midi: 67 },
    { beat: 14, midi: 64 },
    { beat: 15, midi: 69 },
  ];

  // Low-pass filter state for warm deep bass
  let bassLp = 0;
  let noiseLp = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const beatPos = t / beatSec;
    let mix = 0;

    // --- Deep Warm Bassline ---
    const stepIdx = Math.floor(t / eighthSec) % bassNotes.length;
    const stepTime = t - stepIdx * eighthSec;
    const midi = bassNotes[stepIdx];
    if (midi > 0) {
      const freq = midiToHz(midi);
      const env =
        Math.min(1, stepTime / 0.014) *
        Math.exp(-stepTime * 3.8);
      // Fundamental sine + gentle sub-warm saw/triangle harmonic
      const rawBass =
        Math.sin(2 * Math.PI * freq * t) * 0.72 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.24 +
        (2 * ((freq * t) % 1) - 1) * 0.16;
      bassLp += 0.25 * (rawBass - bassLp);
      mix += bassLp * env * 0.42;
    } else {
      bassLp *= 0.99;
    }

    // --- Slow Dungeon Drum Beat ---
    const barBeat = beatPos % 4;
    // Soft deep kick on beats 0 and 2.5
    for (const kickBeat of [0, 2.5]) {
      const dt = (barBeat - kickBeat + 4) % 4 * beatSec;
      if (dt < 0.28) {
        const kickFreq = 46 + 98 * Math.exp(-dt * 26);
        const kickEnv = Math.exp(-dt * 11.5);
        mix += Math.sin(2 * Math.PI * kickFreq * dt) * kickEnv * 0.44;
      }
    }

    // Muted rim/snare on beat 2 (half-time dungeon groove)
    {
      const dt = ((barBeat - 2 + 4) % 4) * beatSec;
      if (dt < 0.19) {
        const n = rand();
        noiseLp += 0.45 * (n - noiseLp);
        const snareEnv = Math.exp(-dt * 22);
        const body = Math.sin(2 * Math.PI * 185 * dt) * Math.exp(-dt * 28);
        mix += (noiseLp * 0.6 + body * 0.4) * snareEnv * 0.26;
      }
    }

    // Subtle crisp hi-hat on off-beats
    const halfBeatDt = (beatPos % 0.5) * beatSec;
    if (halfBeatDt < 0.045) {
      const accent = Math.floor(beatPos * 2) % 2 === 1 ? 0.08 : 0.04;
      const hatEnv = Math.exp(-halfBeatDt * 85);
      mix += rand() * hatEnv * accent;
    }

    // --- Dark Ambient Pad (D minor chord: D3 + A3 + F3 slow breath) ---
    const padBreath = 0.55 + 0.45 * Math.sin(2 * Math.PI * (t / durationSec));
    const pad =
      Math.sin(2 * Math.PI * midiToHz(50) * t) * 0.45 +
      Math.sin(2 * Math.PI * midiToHz(57) * t) * 0.35 +
      Math.sin(2 * Math.PI * midiToHz(53) * t) * 0.25;
    mix += pad * padBreath * 0.095;

    // --- Crystalline Kurzgesagt Plucks ---
    for (const ev of pluckEvents) {
      const dt = t - ev.beat * beatSec;
      if (dt >= 0 && dt < 0.9) {
        const hz = midiToHz(ev.midi);
        const env = Math.min(1, dt / 0.008) * Math.exp(-dt * 4.2);
        const tone =
          Math.sin(2 * Math.PI * hz * dt) * 0.7 +
          Math.sin(2 * Math.PI * hz * 2 * dt) * 0.22;
        mix += tone * env * 0.12;
      }
    }

    out[i] = softClip(mix * 0.85);
  }

  // Seamless zero-crossing crossfade at loop boundaries (25ms)
  const fadeSamples = Math.floor(0.025 * SAMPLE_RATE);
  for (let i = 0; i < fadeSamples; i++) {
    const k = i / fadeSamples;
    out[i] *= k;
    out[totalSamples - 1 - i] *= k;
  }

  return out;
}

/** 2. disarm_success.wav — Crisp metallic lock click + bright two-note unlock chime. */
function generateDisarmSuccess() {
  const duration = 0.46;
  const n = Math.round(duration * SAMPLE_RATE);
  const out = new Float32Array(n);
  const rand = makeNoise(101);

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;

    // Mechanical tumbler click at t=0.00 and t=0.075
    if (t < 0.03) {
      s += (rand() * 0.5 + Math.sin(2 * Math.PI * 1950 * t) * 0.5) * Math.exp(-t * 140) * 0.45;
    }
    if (t >= 0.075 && t < 0.115) {
      const dt = t - 0.075;
      s += (rand() * 0.4 + Math.sin(2 * Math.PI * 2650 * dt) * 0.6) * Math.exp(-dt * 120) * 0.48;
    }

    // Bright unlock chime (A5 -> E6)
    if (t >= 0.11) {
      const dt = t - 0.11;
      s += Math.sin(2 * Math.PI * 880 * dt) * Math.exp(-dt * 11) * 0.34;
    }
    if (t >= 0.19) {
      const dt = t - 0.19;
      s +=
        (Math.sin(2 * Math.PI * 1318.5 * dt) * 0.75 +
          Math.sin(2 * Math.PI * 2637 * dt) * 0.25) *
        Math.exp(-dt * 9.5) *
        0.38;
    }

    out[i] = softClip(s);
  }
  return out;
}

/** 3. disarm_fail.wav — Sharp metallic snap + descending broken-lockpick clatter. */
function generateDisarmFail() {
  const duration = 0.42;
  const n = Math.round(duration * SAMPLE_RATE);
  const out = new Float32Array(n);
  const rand = makeNoise(202);

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;

    // Metallic snap burst
    if (t < 0.07) {
      const snapTone = Math.sin(2 * Math.PI * (3200 - t * 24000) * t);
      s += (rand() * 0.65 + snapTone * 0.35) * Math.exp(-t * 52) * 0.62;
    }

    // Broken downward clink (G4 -> D4)
    if (t >= 0.045) {
      const dt = t - 0.045;
      const freq = 392 * Math.exp(-dt * 3.4);
      s +=
        (Math.sin(2 * Math.PI * freq * dt) * 0.65 +
          Math.sin(2 * Math.PI * freq * 2.3 * dt) * 0.35) *
        Math.exp(-dt * 10.5) *
        0.42;
    }

    out[i] = softClip(s);
  }
  return out;
}

/** 4. combat_win.wav — Punchy clash impact + victorious rising triad. */
function generateCombatWin() {
  const duration = 0.72;
  const n = Math.round(duration * SAMPLE_RATE);
  const out = new Float32Array(n);
  const rand = makeNoise(303);

  const chord = [
    { start: 0.14, hz: 523.25 }, // C5
    { start: 0.22, hz: 659.25 }, // E5
    { start: 0.3, hz: 783.99 },  // G5
    { start: 0.38, hz: 1046.5 }, // C6
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;

    // Initial sword/clash punch
    if (t < 0.18) {
      const thumpHz = 62 + 160 * Math.exp(-t * 32);
      s += Math.sin(2 * Math.PI * thumpHz * t) * Math.exp(-t * 18) * 0.58;
      s += rand() * Math.exp(-t * 46) * 0.35;
    }

    // Victorious bright arpeggio
    for (const note of chord) {
      if (t >= note.start) {
        const dt = t - note.start;
        const env = Math.min(1, dt / 0.008) * Math.exp(-dt * 6.8);
        s +=
          (Math.sin(2 * Math.PI * note.hz * dt) * 0.72 +
            Math.sin(2 * Math.PI * note.hz * 2 * dt) * 0.22) *
          env *
          0.24;
      }
    }

    out[i] = softClip(s);
  }
  return out;
}

/** 5. combat_lose.wav — Heavy blunt recoil thud + low descending knockback tone. */
function generateCombatLose() {
  const duration = 0.56;
  const n = Math.round(duration * SAMPLE_RATE);
  const out = new Float32Array(n);
  const rand = makeNoise(404);

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;

    // Heavy impact thud
    const thudFreq = 48 + 140 * Math.exp(-t * 24);
    s += Math.sin(2 * Math.PI * thudFreq * t) * Math.exp(-t * 10) * 0.62;

    // Dry crunch noise
    if (t < 0.14) {
      s += rand() * Math.exp(-t * 28) * 0.38;
    }

    // Low dissonant recoil drop
    if (t >= 0.06) {
      const dt = t - 0.06;
      const dropHz = 210 * Math.exp(-dt * 2.6);
      s +=
        (Math.sin(2 * Math.PI * dropHz * dt) * 0.65 +
          Math.sin(2 * Math.PI * dropHz * 1.48 * dt) * 0.35) *
        Math.exp(-dt * 6.5) *
        0.34;
    }

    out[i] = softClip(s);
  }
  return out;
}

/** 6. power_cast.wav — Shimmering arcane sweep shared by all Job abilities & Rune Seal. */
function generatePowerCast() {
  const duration = 0.58;
  const n = Math.round(duration * SAMPLE_RATE);
  const out = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.03) * Math.exp(-t * 5.2);
    const sweepHz = 360 + 620 * (1 - Math.exp(-t * 5.5));
    const shimmer = 1 + 0.04 * Math.sin(2 * Math.PI * 24 * t);

    const s =
      (Math.sin(2 * Math.PI * sweepHz * shimmer * t) * 0.45 +
        Math.sin(2 * Math.PI * sweepHz * 1.5 * t) * 0.3 +
        Math.sin(2 * Math.PI * 1318.5 * t) * Math.exp(-t * 7.5) * 0.25) *
      env *
      0.65;

    out[i] = softClip(s);
  }
  return out;
}

/** 7. floor_complete.wav — Celebratory 4-note ascending Kurzgesagt portal fanfare. */
function generateFloorComplete() {
  const duration = 1.12;
  const n = Math.round(duration * SAMPLE_RATE);
  const out = new Float32Array(n);

  const notes = [
    { start: 0.0, hz: 523.25, dur: 0.32 },  // C5
    { start: 0.14, hz: 659.25, dur: 0.35 }, // E5
    { start: 0.28, hz: 783.99, dur: 0.42 }, // G5
    { start: 0.44, hz: 1046.5, dur: 0.68 }, // C6
    { start: 0.44, hz: 1318.5, dur: 0.68 }, // E6 shimmer
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;

    for (const note of notes) {
      if (t >= note.start) {
        const dt = t - note.start;
        if (dt < note.dur) {
          const env = Math.min(1, dt / 0.012) * Math.exp(-dt * 4.4);
          s +=
            (Math.sin(2 * Math.PI * note.hz * dt) * 0.68 +
              Math.sin(2 * Math.PI * note.hz * 2 * dt) * 0.22 +
              Math.sin(2 * Math.PI * note.hz * 0.5 * dt) * 0.14) *
            env *
            0.26;
        }
      }
    }

    out[i] = softClip(s);
  }
  return out;
}

function generateSfx(duration, renderSample) {
  const samples = new Float32Array(Math.round(duration * SAMPLE_RATE));
  for (let i = 0; i < samples.length; i++) {
    samples[i] = softClip(renderSample(i / SAMPLE_RATE, i));
  }
  return samples;
}

function pluck(freq, t, decay, level = 0.3, harmonic = 0.2) {
  const env = Math.min(1, t / 0.006) * Math.exp(-t * decay);
  return (
    Math.sin(2 * Math.PI * freq * t) * (1 - harmonic) +
    Math.sin(2 * Math.PI * freq * 2 * t) * harmonic
  ) * env * level;
}

function generateLootCommon() {
  const notes = [{ at: 0, hz: 784 }, { at: 0.105, hz: 988 }];
  return generateSfx(0.27, (t) =>
    notes.reduce((mix, note) => mix + (t >= note.at ? pluck(note.hz, t - note.at, 13, 0.34) : 0), 0),
  );
}

function generateLootRare() {
  const notes = [{ at: 0, hz: 880 }, { at: 0.115, hz: 1175 }, { at: 0.23, hz: 1568 }];
  return generateSfx(0.46, (t) =>
    notes.reduce((mix, note) => mix + (t >= note.at ? pluck(note.hz, t - note.at, 8, 0.3, 0.28) : 0), 0),
  );
}

function generateDebuffApplied() {
  const notes = [{ at: 0, hz: 510 }, { at: 0.095, hz: 365 }, { at: 0.19, hz: 245 }];
  return generateSfx(0.39, (t) => {
    let mix = 0;
    for (const note of notes) {
      if (t >= note.at) {
        const dt = t - note.at;
        mix += pluck(note.hz, dt, 8, 0.31, 0.38);
      }
    }
    return mix;
  });
}

function generateShieldBlock() {
  const rand = makeNoise(505);
  return generateSfx(0.31, (t) => {
    const ring =
      Math.sin(2 * Math.PI * 1245 * t) * Math.exp(-t * 15) * 0.25 +
      Math.sin(2 * Math.PI * 1870 * t) * Math.exp(-t * 19) * 0.2 +
      Math.sin(2 * Math.PI * 2520 * t) * Math.exp(-t * 25) * 0.12;
    const strike = t < 0.035 ? rand() * Math.exp(-t * 115) * 0.42 : 0;
    return ring + strike;
  });
}

function generateManaDrain() {
  const rand = makeNoise(606);
  return generateSfx(0.32, (t) => {
    const freq = 690 * Math.exp(-t * 5.2);
    const suction = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 7) * 0.37;
    const filteredNoise = rand() * Math.exp(-t * 24) * (0.18 + 0.22 * Math.min(1, t / 0.04));
    return suction + filteredNoise;
  });
}

function generateCleanse() {
  const rand = makeNoise(707);
  return generateSfx(0.43, (t) => {
    const sweep = 420 + 560 * Math.min(1, t / 0.28);
    const tone = Math.sin(2 * Math.PI * sweep * t) * Math.exp(-t * 3.7) * 0.32;
    const airyNoise = rand() * Math.exp(-t * 13) * 0.11;
    const shimmer = Math.sin(2 * Math.PI * 1320 * t) * Math.exp(-t * 8) * 0.09;
    return tone + airyNoise + shimmer;
  });
}

function generateItemDrink() {
  const rand = makeNoise(808);
  return generateSfx(0.29, (t) => {
    let bubbles = 0;
    for (const at of [0.015, 0.105, 0.19]) {
      if (t >= at) {
        const dt = t - at;
        bubbles += Math.sin(2 * Math.PI * (360 + 110 * Math.exp(-dt * 35)) * dt) *
          Math.exp(-dt * 48) * 0.19;
      }
    }
    const glug = Math.sin(2 * Math.PI * 185 * t) * Math.exp(-t * 15) * 0.15;
    const liquid = t < 0.21 ? rand() * Math.exp(-t * 16) * 0.09 : 0;
    return bubbles + glug + liquid;
  });
}

function generateItemScroll() {
  const rand = makeNoise(909);
  let noiseState = 0;
  return generateSfx(0.34, (t) => {
    const envelope = Math.exp(-t * 9) * (t < 0.22 ? 1 : Math.exp(-(t - 0.22) * 20));
    noiseState += 0.22 * (rand() - noiseState);
    const rustle = noiseState * envelope * 0.48;
    const sparkle = Math.sin(2 * Math.PI * (720 + 360 * t) * t) * Math.exp(-t * 8) * 0.14;
    return rustle + sparkle;
  });
}

function generateItemDrop() {
  const rand = makeNoise(1010);
  return generateSfx(0.2, (t) => {
    const body = Math.sin(2 * Math.PI * (145 - 55 * t) * t) * Math.exp(-t * 24) * 0.42;
    const thud = rand() * Math.exp(-t * 95) * 0.23;
    return body + thud;
  });
}

function generateActionBlocked() {
  const rand = makeNoise(1111);
  return generateSfx(0.19, (t) => {
    const clunk = Math.sin(2 * Math.PI * (155 - 35 * t) * t) * Math.exp(-t * 30) * 0.42;
    const knock = t < 0.025 ? rand() * Math.exp(-t * 130) * 0.2 : 0;
    return clunk + knock;
  });
}

function generateLevelUpReady() {
  const notes = [
    { at: 0, hz: 523.25 },
    { at: 0.12, hz: 659.25 },
    { at: 0.24, hz: 783.99 },
    { at: 0.36, hz: 1046.5 },
  ];
  return generateSfx(0.64, (t) =>
    notes.reduce((mix, note) => mix + (t >= note.at ? pluck(note.hz, t - note.at, 6, 0.28, 0.22) : 0), 0),
  );
}

function generateObjectiveComplete() {
  const notes = [
    { at: 0.08, hz: 392 },
    { at: 0.17, hz: 587.33 },
    { at: 0.28, hz: 783.99 },
    { at: 0.4, hz: 1174.66 },
  ];
  return generateSfx(0.64, (t) => {
    const impact = Math.sin(2 * Math.PI * (82 + 75 * Math.exp(-t * 26)) * t) *
      Math.exp(-t * 12) * 0.34;
    const chord = notes.reduce(
      (mix, note) => mix + (t >= note.at ? pluck(note.hz, t - note.at, 4.7, 0.23, 0.24) : 0),
      0,
    );
    return impact + chord;
  });
}

function generatePerceptionPing() {
  const notes = [{ at: 0, hz: 1397 }, { at: 0.095, hz: 1760 }];
  return generateSfx(0.29, (t) =>
    notes.reduce((mix, note) => mix + (t >= note.at ? pluck(note.hz, t - note.at, 16, 0.2) : 0), 0),
  );
}

function generatePerceptionBoss() {
  const notes = [{ at: 0, hz: 740 }, { at: 0.105, hz: 554 }];
  return generateSfx(0.36, (t) =>
    notes.reduce((mix, note) => mix + (t >= note.at ? pluck(note.hz, t - note.at, 8, 0.27, 0.32) : 0), 0),
  );
}

function generateResurrect() {
  const notes = [
    { at: 0, hz: 392 },
    { at: 0.13, hz: 493.88 },
    { at: 0.26, hz: 587.33 },
    { at: 0.39, hz: 783.99 },
  ];
  return generateSfx(0.64, (t) =>
    notes.reduce((mix, note) => mix + (t >= note.at ? pluck(note.hz, t - note.at, 4.8, 0.24, 0.2) : 0), 0),
  );
}

/** 22. coin_gain.wav — Crisp metallic 3-coin clink (~235ms, 22.05kHz mono). */
function generateCoinGain() {
  const strikes = [
    { at: 0, hz: 1975.5, overtone: 4186.0, amp: 0.34 },
    { at: 0.064, hz: 2489.0, overtone: 5274.0, amp: 0.38 },
    { at: 0.128, hz: 3136.0, overtone: 6271.9, amp: 0.32 },
  ];
  return generateSfx(0.24, (t) => {
    let mix = 0;
    for (const strike of strikes) {
      if (t >= strike.at) {
        const dt = t - strike.at;
        const env = Math.min(1, dt / 0.002) * Math.exp(-dt * 28);
        const shimmer =
          Math.sin(2 * Math.PI * strike.hz * dt) * 0.68 +
          Math.sin(2 * Math.PI * strike.overtone * dt) * 0.32;
        mix += shimmer * env * strike.amp;
      }
    }
    return mix;
  });
}

console.log('Generating Dungeon Sweeper WAV audio assets...');
writeWav('public/assets/audio/music/bgm_exploration.wav', generateBgmExploration());
writeWav('public/assets/audio/sfx/disarm_success.wav', generateDisarmSuccess());
writeWav('public/assets/audio/sfx/disarm_fail.wav', generateDisarmFail());
writeWav('public/assets/audio/sfx/combat_win.wav', generateCombatWin());
writeWav('public/assets/audio/sfx/combat_lose.wav', generateCombatLose());
writeWav('public/assets/audio/sfx/power_cast.wav', generatePowerCast());
writeWav('public/assets/audio/sfx/floor_complete.wav', generateFloorComplete());
writeWav('public/assets/audio/sfx/loot_common.wav', generateLootCommon());
writeWav('public/assets/audio/sfx/loot_rare.wav', generateLootRare());
writeWav('public/assets/audio/sfx/debuff_applied.wav', generateDebuffApplied());
writeWav('public/assets/audio/sfx/shield_block.wav', generateShieldBlock());
writeWav('public/assets/audio/sfx/mana_drain.wav', generateManaDrain());
writeWav('public/assets/audio/sfx/cleanse.wav', generateCleanse());
writeWav('public/assets/audio/sfx/item_drink.wav', generateItemDrink());
writeWav('public/assets/audio/sfx/item_scroll.wav', generateItemScroll());
writeWav('public/assets/audio/sfx/item_drop.wav', generateItemDrop());
writeWav('public/assets/audio/sfx/action_blocked.wav', generateActionBlocked());
writeWav('public/assets/audio/sfx/level_up_ready.wav', generateLevelUpReady());
writeWav('public/assets/audio/sfx/objective_complete.wav', generateObjectiveComplete());
writeWav('public/assets/audio/sfx/perception_ping.wav', generatePerceptionPing());
writeWav('public/assets/audio/sfx/perception_boss.wav', generatePerceptionBoss());
writeWav('public/assets/audio/sfx/resurrect.wav', generateResurrect());
writeWav('public/assets/audio/sfx/coin_gain.wav', generateCoinGain());
console.log('Done! All .wav assets are ready in /public/assets/audio/.');
