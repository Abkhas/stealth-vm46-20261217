// No audio files: every sound is synthesized — salt crunch, the
// noon bell, a pebble tick, and the soft hush of teal shade.
let ctx = null;
function audio() {
  if (!ctx && typeof window !== 'undefined' && window.AudioContext) {
    ctx = new window.AudioContext();
  }
  return ctx;
}
function tone(freq, seconds, type = 'sine', gain = 0.08) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + seconds);
}
export const noonAudio = {
  crunch: () => tone(180, 0.09, 'square', 0.03),
  pebble: () => tone(920, 0.12, 'sine', 0.06),
  bell: () => { tone(660, 0.9, 'sine', 0.1); tone(990, 0.7, 'sine', 0.05); },
  shade: () => tone(330, 0.25, 'sine', 0.04),
  wary: () => tone(440, 0.3, 'triangle', 0.07),
  caught: () => tone(140, 0.6, 'sawtooth', 0.09),
  pearl: () => { tone(880, 0.2); setTimeout(() => tone(1320, 0.3), 120); },
};
