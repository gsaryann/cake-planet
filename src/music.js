// Pure Web Audio winter music synthesizer (festive music-box + upbeat Jingle Bells!)
export function createMusic() {
  let ctx = null;
  let enabled = true;
  let started = false;
  let mode = 'winter'; // 'winter' | 'jingle'
  let stepIndex = 0;
  let timerId = null;

  const NOTE = {
    R: 0,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
  };

  // Cheerful winter background melody ("We Wish You a Merry Christmas")
  const WINTER_MELODY = [
    ['D4', 1], ['G4', 1], ['G4', 0.5], ['A4', 0.5], ['G4', 0.5], ['F4', 0.5], ['E4', 1], ['E4', 1],
    ['E4', 1], ['A4', 1], ['A4', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5], ['F4', 1], ['D4', 1],
    ['D4', 1], ['B4', 1], ['B4', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 1], ['E4', 1],
    ['D4', 0.5], ['D4', 0.5], ['E4', 1], ['A4', 1], ['F4', 1], ['G4', 2], ['R', 1],
  ];

  // Upbeat "Jingle Bells" chorus for the fireworks finale!
  const JINGLE_BELLS = [
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 3], ['R', 1],
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
    ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
    ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 3], ['R', 1],
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
    ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
    ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 3], ['R', 1],
  ];

  function ensureCtx() {
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) ctx = new Ctx();
    }
    if (ctx && ctx.state === 'suspended') {
      return ctx.resume().catch(() => {});
    }
    return Promise.resolve();
  }

  function playBellNote(freq, durSec, volume) {
    if (!ctx || !enabled || freq <= 0 || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.32, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.22, durSec * 1.15));

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + Math.max(0.24, durSec * 1.2));
    harmonic.stop(now + Math.max(0.24, durSec * 1.2));
  }

  function scheduleNext() {
    if (!enabled) return;
    const seq = mode === 'jingle' ? JINGLE_BELLS : WINTER_MELODY;
    const beatMs = mode === 'jingle' ? 230 : 320;
    const [noteName, beats] = seq[stepIndex % seq.length];
    stepIndex++;

    const durSec = (beats * beatMs) / 1000;
    playBellNote(NOTE[noteName] || 0, durSec, mode === 'jingle' ? 0.09 : 0.06);

    timerId = setTimeout(scheduleNext, beats * beatMs);
  }

  function start() {
    ensureCtx().then(() => {
      if (!ctx || !enabled) return;
      if (!started) {
        started = true;
        scheduleNext();
      }
    });
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    stepIndex = 0;
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
    if (enabled) {
      ensureCtx().then(() => {
        started = true;
        scheduleNext();
      });
    }
  }

  function toggle() {
    enabled = !enabled;
    if (!enabled && timerId) {
      clearTimeout(timerId);
      timerId = null;
    } else if (enabled) {
      ensureCtx().then(() => {
        started = true;
        if (!timerId) scheduleNext();
      });
    }
    return enabled;
  }

  return {
    start,
    setMode,
    toggle,
    isEnabled: () => enabled,
  };
}
