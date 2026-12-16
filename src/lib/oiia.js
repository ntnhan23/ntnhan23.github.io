// The shelf cat's party trick. Poke it often enough and it spins to "u i a u i a".
// If public/sounds/oiia.mp3 is there it plays that; otherwise a little voice is made on
// the spot: a buzzing tone pushed through two vowel filters that glide u, i, a.

const FILE = '/sounds/oiia.mp3';
// When the file is singing, in seconds (measured with ffmpeg silencedetect); the cat
// spins in these and sits facing you in the pauses.
const SUNG = [[0.13, 1.63], [2.97, 4.97], [6.3, 8.29]];
const VOWEL = { u: [330, 800], i: [300, 2400], a: [800, 1250] };
const PITCH = { u: 470, i: 700, a: 560 };
const SYL = 0.17; // seconds per vowel

function synth(volume) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return { duration: 3, stop() {} };
  const ac = new Ctx();
  const t0 = ac.currentTime + 0.03;
  const seq = 'uiauia'.repeat(3).split('');
  const dur = seq.length * SYL + 0.25;

  const osc = ac.createOscillator();
  osc.type = 'sawtooth';
  const vib = ac.createOscillator();
  const vibAmt = ac.createGain();
  vib.frequency.value = 7;
  vibAmt.gain.value = 9;
  vib.connect(vibAmt).connect(osc.frequency);

  const f1 = ac.createBiquadFilter();
  const f2 = ac.createBiquadFilter();
  f1.type = f2.type = 'bandpass';
  f1.Q.value = 7;
  f2.Q.value = 9;
  const g2 = ac.createGain();
  g2.gain.value = 0.6;
  const env = ac.createGain();
  const out = ac.createGain();
  out.gain.value = volume;
  osc.connect(f1).connect(env);
  osc.connect(f2).connect(g2).connect(env);
  env.connect(out).connect(ac.destination);

  env.gain.setValueAtTime(0, t0);
  seq.forEach((v, k) => {
    const t = t0 + k * SYL;
    osc.frequency.setTargetAtTime(PITCH[v] * (k % 6 < 3 ? 1 : 1.06), t, 0.025);
    f1.frequency.setTargetAtTime(VOWEL[v][0], t, 0.03);
    f2.frequency.setTargetAtTime(VOWEL[v][1], t, 0.03);
    // each vowel swells and dips a little, so the syllables are heard apart
    env.gain.setTargetAtTime(1.6, t, 0.02);
    env.gain.setTargetAtTime(0.7, t + SYL * 0.72, 0.03);
  });
  env.gain.setTargetAtTime(0, t0 + seq.length * SYL, 0.05);
  osc.start(t0);
  vib.start(t0);
  osc.stop(t0 + dur);
  vib.stop(t0 + dur);
  osc.onended = () => ac.close().catch(() => {});
  return { duration: dur, stop() { try { osc.stop(); } catch { /* already stopped */ } } };
}

let hasFile = null; // unknown until the first try

// Starts the sound and calls back with how long it lasts, in seconds, and when it sings.
export function playOiia(onLength, volume = 0.5) {
  if (hasFile === false) {
    const s = synth(volume * 0.5);
    onLength(s.duration, [[0, s.duration - 0.25]]);
    return s;
  }
  const audio = new Audio(FILE);
  audio.volume = volume;
  let fallback = null;
  const toSynth = () => {
    hasFile = false;
    if (fallback) return;
    fallback = synth(volume * 0.5);
    onLength(fallback.duration, [[0, fallback.duration - 0.25]]);
  };
  audio.addEventListener('loadedmetadata', () => { hasFile = true; if (!fallback) onLength(audio.duration, SUNG); }, { once: true });
  audio.addEventListener('error', toSynth, { once: true });
  audio.play().catch(toSynth);
  return {
    stop() { audio.pause(); if (fallback) fallback.stop(); },
  };
}
