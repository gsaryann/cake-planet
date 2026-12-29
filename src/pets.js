import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { WORLD, DOGS } from './config.js';

export function createPets(scene, terrain, shopZone, onDogBite) {
  let activeDog = null;
  let activeBreedId = -1;

  const blackMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffcf48,
    roughness: 0.25,
    metalness: 0.7,
  });

  function buildDogMesh(spec) {
    const g = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: spec.bodyColor, roughness: 0.82 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: spec.bellyColor, roughness: 0.85 });
    const collarMat = new THREE.MeshStandardMaterial({ color: spec.collarColor, roughness: 0.45 });

    // Torso
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.78), furMat);
    body.position.set(0, 0.44, 0);
    body.castShadow = true;
    g.add(body);

    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.62), bellyMat);
    belly.position.set(0, 0.29, 0);
    g.add(belly);

    // Collar
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.12), collarMat);
    collar.position.set(0, 0.56, 0.36);
    g.add(collar);

    // Head pivot for chomp animation
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.62, 0.38);
    g.add(headPivot);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.38), furMat);
    head.position.set(0, 0.08, 0.12);
    head.castShadow = true;
    headPivot.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), bellyMat);
    snout.position.set(0, 0.01, 0.34);
    headPivot.add(snout);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.06), blackMat);
    nose.position.set(0, 0.05, 0.46);
    headPivot.add(nose);

    for (const sx of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), blackMat);
      eye.position.set(sx, 0.14, 0.31);
      headPivot.add(eye);

      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.08), furMat);
      ear.position.set(sx * 1.45, 0.26, 0.08);
      ear.rotation.z = sx > 0 ? -0.18 : 0.18;
      headPivot.add(ear);
    }

    if (spec.crown) {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.14, 6), goldMat);
      crown.position.set(0, 0.32, 0.12);
      headPivot.add(crown);
    }

    // Wagging tail
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.1), furMat);
    tail.position.set(0, 0.62, -0.42);
    tail.rotation.x = -0.55;
    g.add(tail);

    // 4 animated legs
    const legs = [];
    for (const [lx, lz] of [
      [-0.15, 0.26],
      [0.15, 0.26],
      [-0.15, -0.26],
      [0.15, -0.26],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), bellyMat);
      leg.position.set(lx, 0.15, lz);
      leg.castShadow = true;
      g.add(leg);
      legs.push(leg);
    }

    g.scale.setScalar(spec.scale);
    return { group: g, headPivot, tail, legs };
  }

  function pickEdibleTarget() {
    for (let tries = 0; tries < 24; tries++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 1.5 + Math.random() * (WORLD.ISLAND_RADIUS - 3.0);
      const tx = Math.cos(angle) * r;
      const tz = Math.sin(angle) * r;
      // Avoid carving directly under the shop stand & sell pad
      if (Math.hypot(tx - shopZone.x, tz - shopZone.z) < 3.4) continue;
      if (Math.hypot(tx - (-4.2), tz - 7.4) < 3.2) continue;
      if (terrain.getHeightAt(tx, tz) > WORLD.BASE_Y + 0.18) {
        return { x: tx, z: tz };
      }
    }
    return { x: (Math.random() - 0.5) * 14, z: (Math.random() - 0.5) * 14 };
  }

  function setDogBreed(breedId, fallbackX, fallbackZ) {
    const spec = DOGS[breedId];
    if (!spec) return null;

    // Preserve existing dog's position/target when upgrading!
    let sx = fallbackX + 1.2;
    let sz = fallbackZ + 1.2;
    let yaw = 0;
    let target = pickEdibleTarget();

    if (activeDog) {
      sx = activeDog.x;
      sz = activeDog.z;
      yaw = activeDog.yaw;
      target = { x: activeDog.targetX, z: activeDog.targetZ };
      scene.remove(activeDog.group);
    }

    const rig = buildDogMesh(spec);
    const sy = Math.max(WORLD.BASE_Y, terrain.getHeightAt(sx, sz));
    rig.group.position.set(sx, sy, sz);
    rig.group.rotation.y = yaw;
    scene.add(rig.group);

    activeDog = {
      spec,
      ...rig,
      x: sx,
      z: sz,
      yaw,
      targetX: target.x,
      targetZ: target.z,
      eatTimer: 0.35,
      chompAnim: 0,
      walkPhase: 0,
      bitesAtSpot: 0,
    };
    activeBreedId = breedId;
    return activeDog;
  }

  function update(dt, now) {
    if (!activeDog) return;
    const d = activeDog;
    const dx = d.targetX - d.x;
    const dz = d.targetZ - d.z;
    const dist = Math.hypot(dx, dz);

    if (d.chompAnim > 0) {
      d.chompAnim = Math.max(0, d.chompAnim - dt * 5.0);
    }

    // Happy tail wag always!
    d.tail.rotation.z = Math.sin(now * 0.014 + d.walkPhase) * 0.55;

    if (dist > 0.55) {
      // Trot toward target cake spot
      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - d.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      d.yaw += diff * Math.min(1, dt * 8);

      const step = Math.min(dist, d.spec.speed * dt);
      d.x += (dx / dist) * step;
      d.z += (dz / dist) * step;

      d.walkPhase += dt * d.spec.speed * 3.8;
      d.legs[0].rotation.x = Math.sin(d.walkPhase) * 0.55;
      d.legs[3].rotation.x = Math.sin(d.walkPhase) * 0.55;
      d.legs[1].rotation.x = -Math.sin(d.walkPhase) * 0.55;
      d.legs[2].rotation.x = -Math.sin(d.walkPhase) * 0.55;
    } else {
      // Relax legs and chomp the cake!
      for (const leg of d.legs) leg.rotation.x *= 0.85;
      d.eatTimer -= dt;
      if (d.eatTimer <= 0) {
        d.eatTimer = d.spec.cooldown;
        const biteX = d.x + Math.sin(d.yaw) * 0.45;
        const biteZ = d.z + Math.cos(d.yaw) * 0.45;

        const res = terrain.carveBite(biteX, biteZ, d.spec.biteRadius, d.spec.biteDepth);
        if (res.volumeRemoved > 0.004) {
          d.chompAnim = 1.0;
          d.bitesAtSpot++;
          onDogBite(
            d.spec,
            new THREE.Vector3(biteX, res.centerY, biteZ),
            res.crumbColor
          );
          if (d.bitesAtSpot >= 3 || res.centerY <= WORLD.BASE_Y + 0.12) {
            d.bitesAtSpot = 0;
            const next = pickEdibleTarget();
            d.targetX = next.x;
            d.targetZ = next.z;
          }
        } else {
          // Reached non-edible floor here — pick a fresh tasty spot!
          d.bitesAtSpot = 0;
          const next = pickEdibleTarget();
          d.targetX = next.x;
          d.targetZ = next.z;
        }
      }
    }

    // Chomp head-bob animation
    d.headPivot.rotation.x = Math.sin(d.chompAnim * Math.PI) * 0.72;

    // Keep dog grounded on deformable terrain
    const y = Math.max(WORLD.BASE_Y, terrain.getHeightAt(d.x, d.z));
    d.group.position.set(d.x, y, d.z);
    d.group.rotation.y = d.yaw;
  }

  return {
    setDogBreed,
    update,
    getActiveBreedId: () => activeBreedId,
  };
}
