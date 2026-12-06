// Tiny WebAudio sound effects — no audio files, no network. All blips are
// oscillators; nothing is created until the first user gesture.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, ms, type, gain) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.05, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + ms / 1000);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + ms / 1000);
  } catch (e) { /* sound is decoration; never break the game */ }
}

export const sfx = {
  setMuted(m) { muted = !!m; },
  isMuted() { return muted; },
  blip() { tone(660, 90, 'sine', 0.04); },
  select() { tone(520, 70, 'triangle', 0.04); },
  travel() { tone(220, 320, 'sawtooth', 0.03); tone(440, 320, 'sine', 0.03); },
  sling() { tone(880, 200, 'sine', 0.05); tone(1320, 260, 'sine', 0.04); },
  glyph(i) { tone(420 + i * 90, 160, 'sine', 0.06); },
  wrong() { tone(160, 220, 'square', 0.04); },
  good() { tone(523, 140, 'sine', 0.05); setTimeout(() => tone(784, 200, 'sine', 0.05), 120); },
  link() { tone(523, 120, 'sine', 0.05); setTimeout(() => tone(659, 120, 'sine', 0.05), 110); setTimeout(() => tone(784, 260, 'sine', 0.05), 220); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 300, 'sine', 0.06), i * 160)); },
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 320, 'sine', 0.05), i * 200)); },
};
