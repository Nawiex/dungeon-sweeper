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

console.log('Generating Dungeon Sweeper WAV audio assets...');
writeWav('public/assets/audio/music/bgm_exploration.wav', generateBgmExploration());
writeWav('public/assets/audio/sfx/disarm_success.wav', generateDisarmSuccess());
writeWav('public/assets/audio/sfx/disarm_fail.wav', generateDisarmFail());
writeWav('public/assets/audio/sfx/combat_win.wav', generateCombatWin());
writeWav('public/assets/audio/sfx/combat_lose.wav', generateCombatLose());
writeWav('public/assets/audio/sfx/power_cast.wav', generatePowerCast());
writeWav('public/assets/audio/sfx/floor_complete.wav', generateFloorComplete());
console.log('Done! All .wav assets are ready in /public/assets/audio/.');
