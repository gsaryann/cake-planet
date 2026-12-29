// Real HTML5 <audio> Christmas music controller
// Tracks: "Jingle Bells (Calm)" & "Jingle Bells" by Kevin MacLeod (incompetech.com), CC-BY 4.0
export function createMusic() {
  const bgAudio = document.querySelector('#bgMusic');
  const finaleAudio = document.querySelector('#finaleMusic');

  if (bgAudio) bgAudio.volume = 0.28;
  if (finaleAudio) finaleAudio.volume = 0.42;

  let enabled = true;
  let mode = 'winter'; // 'winter' | 'jingle'

  function activeTrack() {
    return mode === 'jingle' ? finaleAudio : bgAudio;
  }

  function otherTrack() {
    return mode === 'jingle' ? bgAudio : finaleAudio;
  }

  function syncPlayback() {
    const active = activeTrack();
    const other = otherTrack();
    if (other) {
      other.pause();
      other.currentTime = 0;
    }
    if (!active) return;
    if (enabled) {
      active.play().catch(() => {});
    } else {
      active.pause();
    }
  }

  function start() {
    if (!enabled) return;
    const active = activeTrack();
    if (active && active.paused) {
      active.play().catch(() => {});
    }
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    syncPlayback();
  }

  function toggle() {
    enabled = !enabled;
    syncPlayback();
    return enabled;
  }

  return {
    start,
    setMode,
    toggle,
    isEnabled: () => enabled,
  };
}
