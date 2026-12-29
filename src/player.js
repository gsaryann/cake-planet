import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export function createPlayerVisuals(scene, camera) {
  // CRITICAL: attach camera to scene so first-person hand & tools actually render!
  scene.add(camera);

  const rig = new THREE.Group();
  rig.position.set(0.38, -0.34, -0.62);
  camera.add(rig);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0bc90, roughness: 0.72 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xe86f54, roughness: 0.85 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5136, roughness: 0.82 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xdde5ea, roughness: 0.22, metalness: 0.78 });

  // Forearm + sleeve
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 4, 8), skinMat);
  arm.rotation.set(0.45, 0, -0.38);
  arm.position.set(0.08, -0.1, 0.16);
  rig.add(arm);

  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.22, 10), sleeveMat);
  sleeve.rotation.set(0.45, 0, -0.38);
  sleeve.position.set(0.16, -0.22, 0.32);
  rig.add(sleeve);

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), skinMat);
  hand.scale.set(1.0, 0.85, 1.15);
  hand.position.set(-0.02, 0.04, -0.02);
  rig.add(hand);

  const toolGroup = new THREE.Group();
  toolGroup.position.set(-0.02, 0.06, -0.08);
  rig.add(toolGroup);

  function setToolLevel(level) {
    toolGroup.clear();
    if (level === 0) {
      // Bare hand with 4 fingers + thumb
      for (let i = 0; i < 4; i++) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.11, 3, 6), skinMat);
        finger.rotation.x = Math.PI / 2 - 0.25;
        finger.position.set(-0.06 + i * 0.04, 0.015, -0.09);
        toolGroup.add(finger);
      }
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.085, 3, 6), skinMat);
      thumb.rotation.set(0.7, 0, 0.65);
      thumb.position.set(-0.1, -0.01, -0.03);
      toolGroup.add(thumb);
    } else if (level === 1) {
      // Wooden chopsticks (Палочки)
      for (const s of [-1, 1]) {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.016, 0.42, 6), woodMat);
        stick.rotation.set(Math.PI / 2 - 0.18, 0, s * 0.08);
        stick.position.set(s * 0.03, 0.02, -0.18);
        toolGroup.add(stick);
      }
    } else if (level === 2) {
      // Teaspoon (Чайная ложка)
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.36, 8), metalMat);
      handle.rotation.x = Math.PI / 2 - 0.2;
      handle.position.set(0, 0.02, -0.14);
      toolGroup.add(handle);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 8), metalMat);
      bowl.scale.set(0.85, 0.35, 1.35);
      bowl.position.set(0, 0.055, -0.34);
      toolGroup.add(bowl);
    } else if (level === 3) {
      // Fork (Вилка)
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.34, 8), metalMat);
      handle.rotation.x = Math.PI / 2 - 0.18;
      handle.position.set(0, 0.02, -0.14);
      toolGroup.add(handle);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.05), metalMat);
      neck.position.set(0, 0.05, -0.3);
      toolGroup.add(neck);
      for (let i = 0; i < 4; i++) {
        const tine = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.14), metalMat);
        tine.position.set(-0.045 + i * 0.03, 0.055, -0.38);
        toolGroup.add(tine);
      }
    } else if (level === 4) {
      // Cake knife (Нож для торта)
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.22, 8), woodMat);
      handle.rotation.x = Math.PI / 2 - 0.15;
      handle.position.set(0, 0.01, -0.06);
      toolGroup.add(handle);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.085, 0.42), metalMat);
      blade.position.set(0, 0.05, -0.34);
      toolGroup.add(blade);
    } else if (level === 5) {
      // Pastry spatula (Лопатка кондитера)
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.32, 8), woodMat);
      handle.rotation.x = Math.PI / 2 - 0.2;
      handle.position.set(0, 0.01, -0.12);
      toolGroup.add(handle);
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.28), metalMat);
      scoop.rotation.x = -0.18;
      scoop.position.set(0, 0.05, -0.38);
      toolGroup.add(scoop);
    } else {
      // Golden Turbo Shovel (Турбо-лопата)
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffcf48,
        emissive: 0x7a4e00,
        emissiveIntensity: 0.25,
        roughness: 0.18,
        metalness: 0.85,
      });
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.34, 8), woodMat);
      handle.rotation.x = Math.PI / 2 - 0.2;
      handle.position.set(0, 0.01, -0.12);
      toolGroup.add(handle);
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.34), goldMat);
      scoop.rotation.x = -0.2;
      scoop.position.set(0, 0.06, -0.4);
      toolGroup.add(scoop);
    }
  }

  // Crumb particle pool
  const crumbs = [];
  const crumbGeo = new THREE.DodecahedronGeometry(0.065, 0);

  function spawnCrumbs(pos, primaryColor, count = 7) {
    const palette = [primaryColor, 0xfff0d4, 0xe2ae64, 0xc92c4d, 0x6f4027];
    for (let i = 0; i < count; i++) {
      const col = i < Math.ceil(count * 0.6) ? primaryColor : palette[i % palette.length];
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 });
      const bit = new THREE.Mesh(crumbGeo, mat);
      const sc = 0.65 + Math.random() * 0.95;
      bit.scale.setScalar(sc);
      bit.position.set(
        pos.x + (Math.random() - 0.5) * 0.55,
        pos.y + 0.1 + Math.random() * 0.25,
        pos.z + (Math.random() - 0.5) * 0.55
      );
      bit.castShadow = true;
      scene.add(bit);
      crumbs.push({
        mesh: bit,
        vx: (Math.random() - 0.5) * 3.4,
        vy: 1.8 + Math.random() * 2.6,
        vz: (Math.random() - 0.5) * 3.4,
        rotSpeed: 4 + Math.random() * 6,
        age: 0,
        maxAge: 0.9 + Math.random() * 0.5,
      });
    }
  }

  // Procedural WebAudio sounds (zero external assets)
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playBiteSound() {
    try {
      ensureAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220 + Math.random() * 70, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.085);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    } catch {
      // Ignore autoplay restrictions
    }
  }

  function playUnlockSound() {
    try {
      ensureAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        gain.gain.setValueAtTime(0.09, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.22);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.23);
      });
    } catch {
      // Ignore
    }
  }

  function playSellSound() {
    try {
      ensureAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      [660, 880].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.08, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.17);
      });
    } catch {
      // Ignore
    }
  }

  let biteSwing = 0;
  let walkPhase = 0;

  function triggerBiteAnim() {
    biteSwing = 1.0;
    playBiteSound();
  }

  function update(dt, isMoving, grounded) {
    if (biteSwing > 0) {
      biteSwing = Math.max(0, biteSwing - dt * 5.2);
    }
    if (isMoving && grounded) {
      walkPhase += dt * 9.5;
    }

    const bobX = isMoving && grounded ? Math.cos(walkPhase) * 0.016 : 0;
    const bobY = isMoving && grounded ? Math.abs(Math.sin(walkPhase)) * 0.018 : 0;
    const swingCurve = Math.sin(biteSwing * Math.PI);

    rig.position.set(
      0.38 + bobX - swingCurve * 0.12,
      -0.34 - bobY + swingCurve * 0.08,
      -0.62 - swingCurve * 0.18
    );
    rig.rotation.set(-swingCurve * 0.52, swingCurve * 0.22, swingCurve * 0.15);

    // Update flying crumbs
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const c = crumbs[i];
      c.age += dt;
      c.vy -= 11.5 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += c.rotSpeed * dt;
      c.mesh.rotation.z += c.rotSpeed * 0.7 * dt;
      if (c.age >= c.maxAge) {
        scene.remove(c.mesh);
        c.mesh.material.dispose();
        crumbs.splice(i, 1);
      }
    }
  }

  setToolLevel(0);

  return {
    setToolLevel,
    triggerBiteAnim,
    playUnlockSound,
    playSellSound,
    spawnCrumbs,
    update,
  };
}
