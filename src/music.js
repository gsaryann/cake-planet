// Pure Web Audio winter music synthesizer (music-box winter theme + Jingle Bells finale!)
export function createMusic() {
  let ctx = null;
  let enabled = true;
  let started = false;
  let mode = 'winter'; // 'winter' | 'jingle'
  let stepIndex = 0;
  let timerId = null;

  // Note frequency helper
  const NOTE = {
    R: 0,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
  };

  // Gentle cozy winter background melody ("We Wish You a Merry Christmas" music-box vibe)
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
      ctx.resume().catch(() => {});
    }
  }

  function playBellNote(freq, durSec, volume) {
    if (!ctx || !enabled || freq <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.22, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.18, durSec * 1.15));

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + Math.max(0.2, durSec * 1.2));
    harmonic.stop(now + Math.max(0.2, durSec * 1.2));
  }

  function scheduleNext() {
    if (!enabled) return;
    const seq = mode === 'jingle' ? JINGLE_BELLS : WINTER_MELODY;
    const beatMs = mode === 'jingle' ? 235 : 340;
    const [noteName, beats] = seq[stepIndex % seq.length];
    stepIndex++;

    const durSec = (beats * beatMs) / 1000;
    playBellNote(NOTE[noteName] || 0, durSec, mode === 'jingle' ? 0.085 : 0.055);

    timerId = setTimeout(scheduleNext, beats * beatMs);
  }

  function start() {
    if (started) {
      ensureCtx();
      return;
    }
    ensureCtx();
    if (!ctx) return;
    started = true;
    if (enabled) scheduleNext();
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    stepIndex = 0;
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
    if (started && enabled) {
      scheduleNext();
    }
  }

  function toggle() {
    enabled = !enabled;
    if (!enabled && timerId) {
      clearTimeout(timerId);
      timerId = null;
    } else if (enabled) {
      ensureCtx();
      started = true;
      scheduleNext();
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
