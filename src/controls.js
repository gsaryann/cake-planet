export function createControls(canvas, callbacks) {
  const keys = {};
  const move = { x: 0, y: 0 };
  let yaw = 0;
  let pitch = 0.22;
  let mouseLocked = false;
  let isEating = false;

  // Desktop Pointer Lock + free mouse look
  canvas.addEventListener('click', () => {
    if (callbacks.isPaused?.()) return;
    if (!('ontouchstart' in window) && document.pointerLockElement !== canvas) {
      canvas.requestPointerLock?.();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    mouseLocked = document.pointerLockElement === canvas;
    if (!mouseLocked) isEating = false;
  });

  document.addEventListener('mousemove', (e) => {
    if (mouseLocked) {
      yaw -= e.movementX * 0.0024;
      pitch = Math.max(-1.18, Math.min(1.18, pitch + e.movementY * 0.0024));
    }
  });

  // Desktop eating: LMB (when pointer locked), RMB, dblclick, or E
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 2) {
      e.preventDefault();
      isEating = true;
      callbacks.onInstantBite();
    } else if (e.button === 0 && mouseLocked) {
      isEating = true;
      callbacks.onInstantBite();
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0 || e.button === 2) {
      isEating = false;
    }
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  canvas.addEventListener('dblclick', (e) => {
    if (e.button === 0) {
      e.preventDefault();
      callbacks.onInstantBite();
    }
  });

  // Keyboard movement, jump, eat, shop, finder, finale vacuum, cheats
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Backquote' || e.code === 'F9') {
      e.preventDefault();
      callbacks.onToggleCheats?.();
      return;
    }
    if (e.shiftKey && !e.altKey) {
      if (e.code === 'Digit1') { e.preventDefault(); callbacks.onCheat?.('coins'); return; }
      if (e.code === 'Digit2') { e.preventDefault(); callbacks.onCheat?.('maxAll'); return; }
      if (e.code === 'Digit3') { e.preventDefault(); callbacks.onCheat?.('sell'); return; }
      if (e.code === 'Digit4') { e.preventDefault(); callbacks.onCheat?.('speed'); return; }
      if (e.code === 'Digit5') { e.preventDefault(); callbacks.onCheat?.('tpCart'); return; }
    }
    if (e.shiftKey && e.altKey && e.code === 'KeyH') {
      e.preventDefault();
      callbacks.onTriggerFinale?.();
      return;
    }
    if (e.code === 'KeyB') {
      e.preventDefault();
      callbacks.onToggleShop?.();
      return;
    }
    if (e.code === 'KeyQ') {
      e.preventDefault();
      callbacks.onFindUneaten?.();
      return;
    }
    if (e.code === 'KeyT') {
      e.preventDefault();
      callbacks.onToggleBuildMode?.();
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      callbacks.onToggleMusic?.();
      return;
    }
    if (e.code === 'Escape' && callbacks.isPaused?.()) {
      callbacks.onCloseShop?.();
      return;
    }
    if (callbacks.isPaused?.()) return;
    if (e.code === 'Space') {
      e.preventDefault();
      callbacks.onJump();
    }
    if (e.code === 'KeyE') {
      if (!isEating) callbacks.onInstantBite();
      isEating = true;
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'KeyE') {
      isEating = false;
    }
  });

  // Mobile touch look on canvas
  let touchLookId = null;
  let touchX = 0;
  let touchY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' && touchLookId === null) {
      touchLookId = e.pointerId;
      touchX = e.clientX;
      touchY = e.clientY;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' && e.pointerId === touchLookId) {
      yaw -= (e.clientX - touchX) * 0.0052;
      pitch = Math.max(-1.18, Math.min(1.18, pitch + (e.clientY - touchY) * 0.0052));
      touchX = e.clientX;
      touchY = e.clientY;
    }
  });

  const endTouchLook = (e) => {
    if (e.pointerId === touchLookId) touchLookId = null;
  };
  window.addEventListener('pointerup', endTouchLook);
  window.addEventListener('pointercancel', endTouchLook);

  // Mobile Jump & Bite buttons
  const jumpBtn = document.querySelector('#jump');
  if (jumpBtn) {
    jumpBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      callbacks.onJump();
    });
  }

  const biteBtn = document.querySelector('#bite');
  if (biteBtn) {
    biteBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      isEating = true;
      callbacks.onInstantBite();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => {
      biteBtn.addEventListener(ev, () => {
        isEating = false;
      });
    });
  }

  // Mobile virtual joystick
  const stick = document.querySelector('#stick');
  const nub = document.querySelector('#nub');
  let stickId = null;

  function updateStick(e) {
    const r = stick.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const maxLen = 38;
    const len = Math.min(maxLen, Math.hypot(dx, dy));
    const a = Math.atan2(dy, dx);
    move.x = (Math.cos(a) * len) / maxLen;
    move.y = (Math.sin(a) * len) / maxLen;
    nub.style.transform = `translate(${move.x * maxLen}px, ${move.y * maxLen}px)`;
  }

  function resetStick() {
    stickId = null;
    move.x = 0;
    move.y = 0;
    nub.style.transform = '';
  }

  if (stick && nub) {
    stick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      stickId = e.pointerId;
      stick.setPointerCapture(stickId);
      updateStick(e);
    });
    stick.addEventListener('pointermove', (e) => {
      if (e.pointerId === stickId) updateStick(e);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => {
      stick.addEventListener(ev, resetStick);
    });
  }

  function getMoveInput() {
    const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const kz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    return {
      x: kx + move.x,
      z: kz + move.y,
    };
  }

  return {
    getMoveInput,
    getYaw: () => yaw,
    getPitch: () => pitch,
    isEating: () => isEating,
    isMouseLocked: () => mouseLocked,
  };
}
