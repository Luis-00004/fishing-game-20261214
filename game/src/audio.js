// Tiny WebAudio synth — no audio assets, everything is oscillators.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  cast()    { tone(520, 0.28, "sine", 0.08, 180); },
  splash()  { tone(300, 0.18, "triangle", 0.10, 90); tone(720, 0.10, "sine", 0.05, 1400, 0.03); },
  align()   { tone(880, 0.12, "sine", 0.07); tone(1174, 0.14, "sine", 0.07, null, 0.09); },
  strike()  { tone(1400, 0.16, "square", 0.06, 700); },
  reel()    { tone(240, 0.07, "triangle", 0.05, 320); },
  caught()  { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.11, null, i * 0.09)); },
  snap()    { tone(900, 0.25, "sawtooth", 0.08, 120); },
  buy()     { tone(988, 0.12, "sine", 0.09); tone(1318, 0.18, "sine", 0.09, null, 0.08); },
  denied()  { tone(196, 0.2, "square", 0.06, 147); },
  win()     { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.12, null, i * 0.12)); },
};
