import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { WORLD, PLAYER_CONFIG, TOOLS, BAGS, DOGS } from './config.js';
import { createTextures } from './textures.js';
import { createTerrain } from './terrain.js';
import { createCity } from './city.js';
import { createPhysics } from './physics.js';
import { createPlayerVisuals } from './player.js';
import { createControls } from './controls.js';
import { createUI } from './ui.js';
import { createPets } from './pets.js';
import { createMusic } from './music.js';

// Scene & Renderer (Crisp snowy winter sky!)
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb6dff5);
scene.fog = new THREE.Fog(0xb6dff5, 36, 102);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.08, 180);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);

// Bright sunny winter lighting (transitions smoothly to starry night for finale fireworks!)
const daySkyColor = new THREE.Color(0xb6dff5);
const nightSkyColor = new THREE.Color(0x0b1228);
const dayHemiSky = new THREE.Color(0xf2fbff);
const nightHemiSky = new THREE.Color(0x2d4170);
const dayHemiGround = new THREE.Color(0x9fb5c9);
const nightHemiGround = new THREE.Color(0x1e1828);

const hemiLight = new THREE.HemisphereLight(0xeefaff, 0x8e6b4f, 1.9);
scene.add(hemiLight);
const sun = new THREE.DirectionalLight(0xfff4da, 3.0);
sun.position.set(-24, 42, 24);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -30;
sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30;
sun.shadow.camera.bottom = -30;
sun.shadow.camera.near = 5;
sun.shadow.camera.far = 110;
sun.shadow.bias = -0.0005;
scene.add(sun);

// Twinkling starry sky dome (fades in during finale night!)
const starCount = 450;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(0.15 + Math.random() * 0.85);
  const r = 72 + Math.random() * 18;
  starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPos[i * 3 + 1] = r * Math.cos(phi);
  starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.65,
  transparent: true,
  opacity: 0,
  fog: false,
  depthWrite: false,
});
const starField = new THREE.Points(starGeo, starMat);
scene.add(starField);

// Falling 3D winter snowflakes across the whole Cake Planet!
const snowCount = 520;
const snowPos = new Float32Array(snowCount * 3);
for (let i = 0; i < snowCount; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 46;
  snowPos[i * 3 + 1] = Math.random() * 22;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 46;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.24,
  transparent: true,
  opacity: 0.88,
  depthWrite: false,
});
const snowField = new THREE.Points(snowGeo, snowMat);
scene.add(snowField);

const music = createMusic();
const musicBtn = document.querySelector('#musicBtn');
function handleToggleMusic() {
  const on = music.toggle();
  if (musicBtn) musicBtn.textContent = on ? '🎵 Музыка: ВКЛ (M)' : '🔇 Музыка: ВЫКЛ (M)';
}
if (musicBtn) {
  musicBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handleToggleMusic();
  });
}
// Start gentle winter background music on first user interaction (ignore music button itself)
const bootMusicOnce = (e) => {
  if (e && e.target === musicBtn) return;
  music.start();
  window.removeEventListener('pointerdown', bootMusicOnce);
  window.removeEventListener('keydown', bootMusicOnce);
};
window.addEventListener('pointerdown', bootMusicOnce);
window.addEventListener('keydown', bootMusicOnce);

let nightMix = 0;
let fireworkTotalTime = 0;
let fireworksFinished = false;
const MAX_FIREWORK_SECONDS = 120; // 2 minutes max!

// Build world systems
const textures = createTextures();
const terrain = createTerrain(scene, textures);
const city = createCity(scene, terrain, textures);
const visuals = createPlayerVisuals(scene, camera);

const physics = createPhysics(terrain, city, (obj, impactSpeed) => {
  const count = Math.min(14, Math.round(impactSpeed * 2.5));
  visuals.spawnCrumbs(obj.group.position, 0xe2ae64, count);
});

// Autonomous cake-eating dogs!
const pets = createPets(scene, terrain, city.shopZone, (dogSpec, pos, crumbColor) => {
  visuals.spawnCrumbs(pos, crumbColor, 4);
  eaten++;
  coins += dogSpec.coinsPerBite;
  syncUI();
});

// Simulator progression state (manual shop upgrades, NO auto-unlock!)
let level = 0;
let bagLevel = 0;
let dogLevel = -1;
let eaten = 0;
let bag = 0;
let coins = 0;
let eatCooldown = 0;
let inShopZone = false;
let finderActive = false;
let finderTarget = null;
let victoryShown = false;
let allMaxedNotified = false;
let finaleActive = false;
let finaleDone = false;
let giftWaitingPickup = false;
let giftCollected = false;
let buildUnlocked = false;
let buildMode = false;
let finaleTimer = 0;
let fireworkClock = 0;
const ownedTools = new Set([0]);
const ownedBags = new Set([0]);
const ownedDogs = new Set();

function isAllMaxed() {
  return (
    ownedTools.has(TOOLS.length - 1) &&
    ownedBags.has(BAGS.length - 1) &&
    ownedDogs.has(DOGS.length - 1)
  );
}

// 3D Swirling Vortex Ring for the Finale Mega-Vacuum
const vortexRing = new THREE.Mesh(
  new THREE.TorusGeometry(2.6, 0.14, 10, 40),
  new THREE.MeshBasicMaterial({
    color: 0xffd447,
    transparent: true,
    opacity: 0.85,
  })
);
vortexRing.rotation.x = Math.PI / 2;
vortexRing.visible = false;
scene.add(vortexRing);

// 3D Fireworks Launcher Box ("Коробка салюта") + Rising Rockets + Huge Bright Starbursts!
const fireworkBox = new THREE.Group();
const fwBoxBody = new THREE.Mesh(
  new THREE.BoxGeometry(1.35, 0.72, 1.05),
  new THREE.MeshStandardMaterial({
    color: 0x263875,
    emissive: 0x162452,
    emissiveIntensity: 0.85,
    roughness: 0.45,
  })
);
fwBoxBody.position.y = 0.36;
fireworkBox.add(fwBoxBody);

const fwBoxStripe = new THREE.Mesh(
  new THREE.BoxGeometry(1.4, 0.2, 1.1),
  new THREE.MeshStandardMaterial({
    color: 0xffd447,
    emissive: 0xc98a00,
    emissiveIntensity: 0.8,
    roughness: 0.3,
  })
);
fwBoxStripe.position.y = 0.42;
fireworkBox.add(fwBoxStripe);

// 6 mortar launch tubes sticking out of the top of the firework box
const fwTubeMat = new THREE.MeshStandardMaterial({
  color: 0xe83b5c,
  emissive: 0x701124,
  emissiveIntensity: 0.7,
  roughness: 0.4,
});
const fwTubePositions = [];
for (let row = -1; row <= 1; row += 2) {
  for (let col = -1; col <= 1; col++) {
    const tx = col * 0.36;
    const tz = row * 0.22;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.42, 10), fwTubeMat);
    tube.position.set(tx, 0.86, tz);
    fireworkBox.add(tube);
    fwTubePositions.push(new THREE.Vector3(tx, 1.08, tz));
  }
}
const fwBoxLight = new THREE.PointLight(0xffb84d, 3.2, 14);
fwBoxLight.position.set(0, 1.4, 0);
fireworkBox.add(fwBoxLight);
fireworkBox.visible = false;
scene.add(fireworkBox);

const fireworks = [];
const fwRockets = [];
const fwGeo = new THREE.SphereGeometry(0.24, 8, 6);
const fwRocketGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.48, 8);
const fwColors = [0xff3b6b, 0xffe44d, 0x2effc8, 0x4db8ff, 0xd87aff, 0xff8c24];

const fwFlashLight = new THREE.PointLight(0xffffff, 0, 36);
scene.add(fwFlashLight);

function launchFireworkBurst(cx, cy, cz, count = 42, forcedColor = null) {
  const baseColor = forcedColor ?? fwColors[Math.floor(Math.random() * fwColors.length)];
  const secondColor = fwColors[Math.floor(Math.random() * fwColors.length)];
  fwFlashLight.position.set(cx, cy, cz);
  fwFlashLight.color.setHex(baseColor);
  fwFlashLight.intensity = 10;

  for (let i = 0; i < count; i++) {
    const col = i % 3 === 0 ? secondColor : baseColor;
    const mat = new THREE.MeshBasicMaterial({ color: col, fog: false });
    const p = new THREE.Mesh(fwGeo, mat);
    p.position.set(cx, cy, cz);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const spd = 5.5 + Math.random() * 6.5;
    scene.add(p);
    fireworks.push({
      mesh: p,
      vx: Math.sin(phi) * Math.cos(theta) * spd,
      vy: Math.cos(phi) * spd + 1.8,
      vz: Math.sin(phi) * Math.sin(theta) * spd,
      age: 0,
      maxAge: 1.35 + Math.random() * 0.6,
    });
  }
}

function shootRocketFromBox() {
  if (!fireworkBox.visible) return;
  const tubeOffset = fwTubePositions[Math.floor(Math.random() * fwTubePositions.length)];
  const start = tubeOffset.clone().applyMatrix4(fireworkBox.matrixWorld);
  const col = fwColors[Math.floor(Math.random() * fwColors.length)];
  const rocket = new THREE.Mesh(
    fwRocketGeo,
    new THREE.MeshBasicMaterial({ color: col, fog: false })
  );
  rocket.position.copy(start);
  scene.add(rocket);

  // Small muzzle sparks at the tube!
  launchFireworkBurst(start.x, start.y, start.z, 8, 0xffe46b);

  fwRockets.push({
    mesh: rocket,
    color: col,
    vx: (Math.random() - 0.5) * 2.6,
    vy: 11.5 + Math.random() * 3.5,
    vz: (Math.random() - 0.5) * 2.6,
    targetY: start.y + 6.5 + Math.random() * 3.8,
    sparkClock: 0,
  });
}

// Bright self-illuminated 3D Gift Box dropped right in front of the player!
const giftBox = new THREE.Group();
const boxMat = new THREE.MeshStandardMaterial({
  color: 0xff335c,
  emissive: 0x8f102c,
  emissiveIntensity: 0.9,
  roughness: 0.3,
});
const ribbonMat = new THREE.MeshStandardMaterial({
  color: 0xffe047,
  emissive: 0xd49600,
  emissiveIntensity: 0.95,
  roughness: 0.2,
  metalness: 0.45,
});
const boxBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 1.1), boxMat);
boxBase.position.y = 0.48;
boxBase.castShadow = true;
giftBox.add(boxBase);
const boxLid = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 1.2), boxMat);
boxLid.position.y = 1.02;
boxLid.castShadow = true;
giftBox.add(boxLid);
const rib1 = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.16, 0.18), ribbonMat);
rib1.position.y = 0.58;
giftBox.add(rib1);
const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.16, 1.24), ribbonMat);
rib2.position.y = 0.58;
giftBox.add(rib2);
for (const s of [-1, 1]) {
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 16), ribbonMat);
  bow.position.set(s * 0.18, 1.24, 0);
  bow.rotation.y = s * 0.4;
  giftBox.add(bow);
}
const giftAuraRing = new THREE.Mesh(
  new THREE.RingGeometry(0.85, 1.22, 32),
  new THREE.MeshBasicMaterial({
    color: 0xffe46b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  })
);
giftAuraRing.rotation.x = -Math.PI / 2;
giftAuraRing.position.y = 0.06;
giftBox.add(giftAuraRing);
const giftLight = new THREE.PointLight(0xffd46b, 2.8, 12);
giftLight.position.set(0, 1.6, 0);
giftBox.add(giftLight);
giftBox.visible = false;
scene.add(giftBox);

function triggerFinale() {
  if (finaleActive || finaleDone) return;
  if (!isAllMaxed()) {
    ui.showToast('Сначала улучши всё до максимума: ⚡ Турбо-лопату, 🌌 Желудок и 🐺 Мега-пса!');
    return;
  }
  ui.setShopOpen(false);
  finaleActive = true;
  finaleTimer = 0;
  const ps = physics.playerState;
  // Teleport Cake Shop cart & golden Sell Pad right beside the player!
  city.shopZone.teleportTo(ps.x + 1.0, ps.z - 1.0);
  vortexRing.visible = true;
  visuals.playUnlockSound();
  ui.showToast('🌀 МЕГА-ПЫЛЕСОС ЗАПУЩЕН! Тележка рядом — всё летит в тебя! 🍰');
  syncUI();
}

// 3D Sky-Beam Beacon for finding remaining uneaten cake/objects
const finderBeacon = new THREE.Group();
const beamMat = new THREE.MeshBasicMaterial({
  color: 0x38f2c8,
  transparent: true,
  opacity: 0.36,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const beamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.38, 18, 14, 1, true), beamMat);
beamMesh.position.y = 9.0;
finderBeacon.add(beamMesh);

const arrowMesh = new THREE.Mesh(
  new THREE.ConeGeometry(0.42, 0.9, 8),
  new THREE.MeshBasicMaterial({ color: 0xffe46b })
);
arrowMesh.rotation.x = Math.PI;
arrowMesh.position.y = 2.8;
finderBeacon.add(arrowMesh);

const beaconRing = new THREE.Mesh(
  new THREE.RingGeometry(0.55, 0.85, 28),
  new THREE.MeshBasicMaterial({
    color: 0x38f2c8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  })
);
beaconRing.rotation.x = -Math.PI / 2;
beaconRing.position.y = 0.08;
finderBeacon.add(beaconRing);
finderBeacon.visible = false;
scene.add(finderBeacon);

function computeWorldPercent() {
  const terrainPct = terrain.getEatenPercent();
  const totalObjs = city.objects.length || 1;
  const eatenObjs = city.objects.filter((o) => !o.alive).length;
  const objPct = (eatenObjs / totalObjs) * 100;
  return terrainPct * 0.85 + objPct * 0.15;
}

function findNearestUneatenTarget(fromX, fromZ) {
  let best = terrain.findNearestUneatenTerrain(fromX, fromZ);
  for (const obj of city.objects) {
    if (!obj.alive) continue;
    const ox = obj.group.position.x;
    const oz = obj.group.position.z;
    const d = Math.hypot(ox - fromX, oz - fromZ);
    if (!best || d < best.dist) {
      best = {
        x: ox,
        y: obj.group.position.y + obj.height * 0.5,
        z: oz,
        dist: d,
        label: obj.name,
        obj,
      };
    }
  }
  return best;
}

function refreshFinder(showFeedback = false) {
  if (!finderActive) {
    finderBeacon.visible = false;
    finderTarget = null;
    return;
  }
  const ps = physics.playerState;
  finderTarget = findNearestUneatenTarget(ps.x, ps.z);
  if (!finderTarget) {
    finderBeacon.visible = false;
    finderActive = false;
    if (showFeedback) ui.showToast('🎉 Всё съедено! На планете больше не осталось торта!');
    return;
  }
  finderBeacon.visible = true;
  finderBeacon.position.set(
    finderTarget.x,
    Math.max(WORLD.BASE_Y, terrain.getHeightAt(finderTarget.x, finderTarget.z)),
    finderTarget.z
  );
  if (showFeedback) {
    ui.showToast(`🔍 Найдено: ${finderTarget.label} (${Math.round(finderTarget.dist)} м)`);
  }
}

function toggleFinder() {
  finderActive = !finderActive;
  if (finderActive) {
    refreshFinder(true);
  } else {
    finderBeacon.visible = false;
    finderTarget = null;
    ui.showToast('🔍 Поиск выключен');
  }
  syncUI();
}

function toggleBuildMode() {
  if (!buildUnlocked) {
    ui.showToast('Режим стройки откроется после сбора подарка 🎁 (или через Чит-панель F9)');
    return;
  }
  buildMode = !buildMode;
  targetRing.material.color.setHex(buildMode ? 0x38f29e : 0xffffff);
  ui.showToast(
    buildMode
      ? '🔨 Режим СТРОЙКИ ВКЛ! Кусай пустое место — мир вырастет заново!'
      : '😋 Режим ПОЕДАНИЯ ВКЛ!'
  );
  syncUI();
}

function getUIState() {
  const worldPercent = computeWorldPercent();
  const maxed = isAllMaxed();
  if (maxed && !allMaxedNotified) {
    allMaxedNotified = true;
    ui.showToast('🔥 ВСЁ ПРОКАЧАНО! Жми Shift + Alt + H (или кнопку 🌀), чтобы схавать ВЕСЬ мир!');
  }
  if (!victoryShown && worldPercent >= 99.5 && city.objects.every((o) => !o.alive)) {
    victoryShown = true;
    ui.showToast('🎉 ПОБЕДА! Ты полностью съел всю Cake Planet! 🍰🌍');
  }
  return {
    eaten,
    bag,
    coins,
    level,
    bagLevel,
    dogLevel,
    ownedSet: ownedTools,
    ownedBags,
    ownedDogs,
    inShopZone,
    worldPercent,
    finderActive,
    allMaxed: maxed,
    finaleActive,
    buildUnlocked,
    buildMode,
  };
}

function syncUI() {
  ui.updateStats(getUIState());
}

const ui = createUI({
  onToggleShop: () => {
    const next = !ui.isShopOpen();
    ui.setShopOpen(next);
    if (next) ui.renderShop(getUIState());
    syncUI();
  },
  onCloseShop: () => {
    ui.setShopOpen(false);
    syncUI();
  },
  onFindUneaten: () => toggleFinder(),
  onTriggerFinale: () => triggerFinale(),
  onToggleBuildMode: () => toggleBuildMode(),
  onToggleMusic: () => handleToggleMusic(),
  onOpenGift: () => {
    const ps = physics.playerState;
    visuals.playUnlockSound();
    for (let i = 0; i < 6; i++) {
      launchFireworkBurst(
        ps.x + (Math.random() - 0.5) * 14,
        7 + Math.random() * 7,
        ps.z + (Math.random() - 0.5) * 14,
        36
      );
    }
  },
  onBuyTool: (id) => {
    const tool = TOOLS[id];
    if (!tool || ownedTools.has(id)) return;
    if (coins < tool.price) {
      ui.showToast('Не хватает монет! Поешь и продай в лавке 💰');
      return;
    }
    coins -= tool.price;
    ownedTools.add(id);
    level = id;
    visuals.setToolLevel(level);
    visuals.playUnlockSound();
    ui.showToast(`Куплен инструмент: ${tool.name}!`);
    syncUI();
  },
  onEquipTool: (id) => {
    if (!ownedTools.has(id)) return;
    level = id;
    visuals.setToolLevel(level);
    ui.showToast(`Взял в руки: ${TOOLS[id].name}`);
    syncUI();
  },
  onBuyBag: (id) => {
    const b = BAGS[id];
    if (!b || ownedBags.has(id)) return;
    if (coins < b.price) {
      ui.showToast('Не хватает монет! Продай торт у лавки 💰');
      return;
    }
    coins -= b.price;
    ownedBags.add(id);
    bagLevel = id;
    visuals.playUnlockSound();
    ui.showToast(`Куплена сумка: ${b.name} (${b.capacity})!`);
    syncUI();
  },
  onEquipBag: (id) => {
    if (!ownedBags.has(id)) return;
    bagLevel = id;
    bag = Math.min(bag, BAGS[bagLevel].capacity);
    ui.showToast(`Надета сумка: ${BAGS[id].name}`);
    syncUI();
  },
  onBuyDog: (id) => {
    const spec = DOGS[id];
    if (!spec || ownedDogs.has(id)) return;
    if (coins < spec.price) {
      ui.showToast('Не хватает монет! Продай торт у лавки 💰');
      return;
    }
    coins -= spec.price;
    ownedDogs.add(id);
    const wasNone = dogLevel < 0;
    dogLevel = id;
    const ps = physics.playerState;
    pets.setDogBreed(id, ps.x, ps.z);
    visuals.playUnlockSound();
    ui.showToast(
      wasNone
        ? `${spec.name} теперь твой помощник! 🐾`
        : `Собака улучшена до: ${spec.name}! 🐾`
    );
    syncUI();
  },
  onEquipDog: (id) => {
    if (!ownedDogs.has(id)) return;
    dogLevel = id;
    const ps = physics.playerState;
    pets.setDogBreed(id, ps.x, ps.z);
    ui.showToast(`Выбрана собака: ${DOGS[id].name}`);
    syncUI();
  },
});

// Target indicator ring on aimed surface
const targetRing = new THREE.Mesh(
  new THREE.RingGeometry(0.75, 0.96, 32),
  new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  })
);
targetRing.visible = false;
scene.add(targetRing);

const raycaster = new THREE.Raycaster();
raycaster.far = PLAYER_CONFIG.REACH;
const screenCenter = new THREE.Vector2(0, 0);
const upAxis = new THREE.Vector3(0, 0, 1);
let currentAim = null;

function describeTerrainPoint(pt) {
  const carved = terrain.getCarvedAt(pt.x, pt.z);
  if (pt.y <= WORLD.BASE_Y + 0.03 && carved > 0.1) {
    return { label: 'Подставка (несъедобная основа)', edible: false };
  }
  if (carved > 0.09) {
    return { label: 'Начинка торта 🍰', edible: true };
  }
  const ax = Math.abs(pt.x);
  const az = Math.abs(pt.z);
  const r = Math.hypot(pt.x, pt.z);
  if ((ax < WORLD.ROAD_HALF_WIDTH || az < WORLD.ROAD_HALF_WIDTH) && r < 17.8) {
    return { label: 'Асфальт', edible: true };
  }
  if ((ax < WORLD.SIDEWALK_HALF_WIDTH || az < WORLD.SIDEWALK_HALF_WIDTH) && r < 18.1) {
    return { label: 'Тротуар', edible: true };
  }
  return { label: 'Снег и сугроб ❄️', edible: true };
}

function updateAim() {
  const tool = TOOLS[level];
  if (buildMode) {
    raycaster.setFromCamera(screenCenter, camera);
    const hits = raycaster.intersectObjects([terrain.mesh, terrain.foundation], false);
    currentAim = null;
    if (!hits.length) {
      targetRing.visible = false;
      ui.setAimLabel('🔨 Наведи на подставку или землю, чтобы построить мир заново');
      return;
    }
    const hit = hits[0];
    currentAim = { type: 'build', hit };
    targetRing.visible = true;
    targetRing.scale.setScalar(Math.max(1.4, tool.biteRadius * 1.15));
    targetRing.position.set(hit.point.x, hit.point.y + 0.06, hit.point.z);
    targetRing.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    ui.setAimLabel('🔨 Построить кусок мира · ЛКМ / ПКМ / E');
    return;
  }

  const maxBag = BAGS[bagLevel].capacity;
  if (bag >= maxBag) {
    currentAim = null;
    targetRing.visible = false;
    ui.setAimLabel('Сумка полна! Иди в жёлтый круг у лавки (продать 🍰→💰)');
    return;
  }

  raycaster.setFromCamera(screenCenter, camera);
  const targets = [terrain.mesh, ...city.edibleMeshes];
  const hits = raycaster.intersectObjects(targets, false);

  // Skip hits that fall inside already-carved empty bite holes on city objects!
  let hit = null;
  for (const h of hits) {
    const cObj = h.object.userData?.cityObject;
    if (cObj && city.isPointCarvedInObject(cObj, h.point)) {
      continue;
    }
    hit = h;
    break;
  }

  currentAim = null;
  if (!hit) {
    targetRing.visible = false;
    ui.setAimLabel('Подойди ближе и наведи на любой объект или землю');
    return;
  }

  const cityObj = hit.object.userData?.cityObject;

  if (cityObj && cityObj.alive) {
    currentAim = { type: 'object', obj: cityObj, hit };
    targetRing.visible = true;
    targetRing.scale.setScalar(Math.min(0.65, Math.max(0.24, cityObj.biteScale * 1.25)));
    targetRing.position.copy(hit.point);
    if (hit.face) {
      const worldNormal = hit.face.normal
        .clone()
        .transformDirection(hit.object.matrixWorld)
        .normalize();
      targetRing.position.addScaledVector(worldNormal, 0.03);
      targetRing.quaternion.setFromUnitVectors(upAxis, worldNormal);
    }
    ui.setAimLabel(`Кусать: ${cityObj.name} · ${tool.name}`);
  } else if (hit.object === terrain.mesh) {
    const info = describeTerrainPoint(hit.point);
    currentAim = { type: 'terrain', hit, edible: info.edible };
    targetRing.visible = info.edible;
    if (info.edible) {
      targetRing.scale.setScalar(tool.biteRadius * 0.85);
      targetRing.position.copy(hit.point);
      targetRing.position.y += 0.05;
      targetRing.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
      ui.setAimLabel(`Кусать: ${info.label} · ${tool.name}`);
    } else {
      ui.setAimLabel(info.label);
    }
  }
}

function addBagCrumbs(amount) {
  const maxBag = BAGS[bagLevel].capacity;
  bag = Math.min(maxBag, bag + amount);
  if (bag >= maxBag) {
    ui.showToast('Сумка полна! Иди в жёлтый круг у лавки, чтобы продать 🍰→💰');
  }
}

function performBite() {
  if (ui.isShopOpen()) return;
  if (eatCooldown > 0) return;

  const tool = TOOLS[level];

  // Reverse-Bite Build Mode: regrow cake, grass, asphalt & pop buildings back to life!
  if (buildMode) {
    if (!currentAim || currentAim.type !== 'build') return;
    const pt = currentAim.hit.point;
    const buildR = Math.max(2.1, tool.biteRadius * 1.25);
    const buildD = Math.max(1.4, tool.biteDepth * 1.25);
    const res = terrain.restoreBite(pt.x, pt.z, buildR, buildD);
    const restoredObjs = city.restoreObjectsNear(pt.x, pt.z, buildR + 0.8);

    if (res.volumeRestored > 0.002 || restoredObjs.length > 0) {
      visuals.triggerBiteAnim();
      visuals.spawnCrumbs(pt, 0x62d989, 7);
      if (restoredObjs.length > 0) {
        visuals.playSellSound();
        ui.showToast(`🔨 Восстановлено: ${restoredObjs[0].name}!`);
      }
      eatCooldown = Math.min(0.16, tool.cooldown);
      syncUI();
    }
    return;
  }

  const maxBag = BAGS[bagLevel].capacity;
  if (bag >= maxBag) {
    ui.showToast('Сумка полна! Продай торт у лавки в жёлтом круге 💰');
    eatCooldown = 0.5;
    return;
  }

  if (!currentAim) {
    ui.showToast('Наведи прицел на землю или любой объект');
    return;
  }

  if (currentAim.type === 'object') {
    const { obj, hit } = currentAim;
    const res = city.biteObject(obj, hit.object, hit.point, tool.propDamage, tool.biteRadius);
    visuals.triggerBiteAnim();
    visuals.spawnCrumbs(hit.point, 0xe2ae64, res.eatenCompletely ? 14 : 6);

    eaten++;
    const biteReward = Math.max(tool.crumbsPerBite, Math.round(tool.crumbsPerBite * 1.25));
    const bonus = res.eatenCompletely ? obj.crumbReward * 3 : 0;
    addBagCrumbs(biteReward + bonus);
    eatCooldown = tool.cooldown;

    if (res.eatenCompletely) {
      ui.showToast(`Полностью съел: ${obj.name}! (+${bonus} бонус 🍰)`);
      if (finderActive) refreshFinder(false);
    }
    syncUI();
    return;
  }

  if (currentAim.type === 'terrain') {
    if (!currentAim.edible) {
      ui.showToast('Добрался до несъедобной подставки!');
      eatCooldown = 0.35;
      return;
    }

    const pt = currentAim.hit.point;
    const result = terrain.carveBite(pt.x, pt.z, tool.biteRadius, tool.biteDepth);
    if (result.volumeRemoved <= 0.002) {
      ui.showToast('Тут уже несъедобное дно!');
      eatCooldown = 0.3;
      return;
    }

    visuals.triggerBiteAnim();
    visuals.spawnCrumbs(pt, result.crumbColor, 4 + level);

    eaten++;
    // Volume-proportional reward guarantees >15,000 coins in the world (enough for ALL upgrades!)
    const volReward = Math.max(
      tool.crumbsPerBite,
      Math.round(result.volumeRemoved * 0.6 + tool.crumbsPerBite * 0.5)
    );
    addBagCrumbs(volReward);
    eatCooldown = tool.cooldown;
    if (finderActive) refreshFinder(false);
    syncUI();
  }
}

const cheatPanel = document.querySelector('#cheatPanel');
const cheatClose = document.querySelector('#cheatClose');
let superSpeed = false;

function runCheat(code) {
  const ps = physics.playerState;
  if (code === 'coins') {
    coins += 1000;
    visuals.playSellSound();
    ui.showToast('🛠️ Чит: +1000 💰 монет!');
    syncUI();
  } else if (code === 'maxAll') {
    for (const t of TOOLS) ownedTools.add(t.id);
    for (const b of BAGS) ownedBags.add(b.id);
    for (const d of DOGS) ownedDogs.add(d.id);
    level = TOOLS.length - 1;
    bagLevel = BAGS.length - 1;
    dogLevel = DOGS.length - 1;
    visuals.setToolLevel(level);
    pets.setDogBreed(dogLevel, ps.x, ps.z);
    visuals.playUnlockSound();
    ui.showToast('🛠️ Чит: ВСЁ прокачано на МАКСИМУМ! ⚡🌌🐺');
    syncUI();
  } else if (code === 'sell') {
    if (bag > 0) {
      const gained = bag;
      coins += gained;
      bag = 0;
      visuals.playSellSound();
      ui.showToast(`🛠️ Чит: сумка продана (+${gained} 💰)!`);
    } else {
      ui.showToast('🛠️ Сумка и так пуста');
    }
    syncUI();
  } else if (code === 'speed') {
    superSpeed = !superSpeed;
    ps.speedMult = superSpeed ? 2.3 : 1;
    ps.jumpMult = superSpeed ? 1.85 : 1;
    ui.showToast(superSpeed ? '🚀 Супер-скорость и мега-прыжок ВКЛ!' : '🚶 Обычная скорость');
  } else if (code === 'tpCart') {
    city.shopZone.teleportTo(ps.x + 1.4, ps.z - 1.4);
    visuals.playSellSound();
    ui.showToast('🛒 Тележка телепортирована к тебе!');
  } else if (code === 'build') {
    buildUnlocked = true;
    toggleBuildMode();
  } else if (code === 'finale') {
    if (!isAllMaxed()) runCheat('maxAll');
    triggerFinale();
  }
}

function toggleCheatPanel() {
  if (!cheatPanel) return;
  const next = !cheatPanel.classList.contains('open');
  cheatPanel.classList.toggle('open', next);
  if (next && document.pointerLockElement) {
    document.exitPointerLock?.();
  }
}

if (cheatClose) {
  cheatClose.addEventListener('click', () => cheatPanel.classList.remove('open'));
}
if (cheatPanel) {
  cheatPanel.querySelectorAll('[data-cheat]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      runCheat(btn.dataset.cheat);
    });
  });
}
window.cheat = runCheat;

const controls = createControls(renderer.domElement, {
  onJump: () => physics.jump(),
  onInstantBite: () => performBite(),
  onToggleShop: () => {
    const next = !ui.isShopOpen();
    ui.setShopOpen(next);
    if (next) ui.renderShop(getUIState());
    syncUI();
  },
  onCloseShop: () => {
    ui.setShopOpen(false);
    syncUI();
  },
  onFindUneaten: () => toggleFinder(),
  onTriggerFinale: () => triggerFinale(),
  onToggleBuildMode: () => toggleBuildMode(),
  onToggleMusic: () => handleToggleMusic(),
  onToggleCheats: () => toggleCheatPanel(),
  onCheat: (code) => runCheat(code),
  onOpenGift: () => {
    const ps = physics.playerState;
    visuals.playUnlockSound();
    for (let i = 0; i < 6; i++) {
      launchFireworkBurst(
        ps.x + (Math.random() - 0.5) * 14,
        7 + Math.random() * 7,
        ps.z + (Math.random() - 0.5) * 14,
        36
      );
    }
  },
  isPaused: () => ui.isShopOpen(),
});

syncUI();

// Main animation loop
let prevTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.04, (now - prevTime) / 1000);
  prevTime = now;

  if (eatCooldown > 0) {
    eatCooldown = Math.max(0, eatCooldown - dt);
  }

  city.shopZone.update(now);

  // Animate 3D uneaten-cake beacon when active
  if (finderActive && finderBeacon.visible) {
    arrowMesh.position.y = 2.6 + Math.sin(now * 0.006) * 0.45;
    arrowMesh.rotation.y = now * 0.003;
    const pulse = 1 + Math.sin(now * 0.005) * 0.14;
    beaconRing.scale.setScalar(pulse);
    if (finderTarget && finderTarget.obj && !finderTarget.obj.alive) {
      refreshFinder(false);
    }
  }

  const paused = ui.isShopOpen();
  const moveInput = paused ? { x: 0, z: 0 } : controls.getMoveInput();
  const yaw = controls.getYaw();
  const pitch = controls.getPitch();

  physics.updatePlayer(dt, moveInput.x, moveInput.z, yaw);
  physics.updateCityObjects(dt);
  pets.update(dt, now);

  const ps = physics.playerState;
  camera.position.set(ps.x, ps.y + PLAYER_CONFIG.EYE_HEIGHT, ps.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = -pitch;

  // Finale Mega-Vacuum: pull all city objects & carve all remaining cake straight into the player!
  if (finaleActive) {
    finaleTimer += dt;
    vortexRing.position.set(ps.x, Math.max(WORLD.BASE_Y, ps.y) + 0.65, ps.z);
    vortexRing.rotation.z += dt * 4.5;

    // 1. Pull every remaining city object in a swirling vortex toward the player
    let aliveObjs = 0;
    for (const obj of city.objects) {
      if (!obj.alive) continue;
      aliveObjs++;
      const pos = obj.group.position;
      const dx = ps.x - pos.x;
      const dy = ps.y + 1.1 - pos.y;
      const dz = ps.z - pos.z;
      const dist = Math.hypot(dx, dy, dz);

      if (dist < 2.2) {
        obj.alive = false;
        scene.remove(obj.group);
        for (let i = city.edibleMeshes.length - 1; i >= 0; i--) {
          if (city.edibleMeshes[i].userData.cityObject === obj) {
            city.edibleMeshes.splice(i, 1);
          }
        }
        visuals.spawnCrumbs(pos, 0xffd447, 10);
        visuals.triggerBiteAnim();
        eaten += 3;
        coins += obj.crumbReward * 4;
      } else {
        const pullSpeed = 12 + finaleTimer * 4.5;
        // Swirl tangent + inward pull
        const nx = dx / dist;
        const ny = dy / dist;
        const nz = dz / dist;
        pos.x += (nx * pullSpeed - nz * 5.0) * dt;
        pos.y += (ny * pullSpeed + 1.2) * dt;
        pos.z += (nz * pullSpeed + nx * 5.0) * dt;
        obj.group.rotation.x += dt * 3.2;
        obj.group.rotation.y += dt * 4.0;
      }
    }

    // 2. Rapidly vacuum-carve remaining cake terrain across the planet & auto-sell at cart
    for (let k = 0; k < 5; k++) {
      const spot = terrain.findNearestUneatenTerrain(
        ps.x + (Math.random() - 0.5) * 28,
        ps.z + (Math.random() - 0.5) * 28
      );
      if (spot) {
        const res = terrain.carveBite(spot.x, spot.z, 3.6, 2.8);
        if (res.volumeRemoved > 0.01) {
          eaten++;
          coins += Math.max(5, Math.round(res.volumeRemoved * 0.6));
          if (k === 0) {
            visuals.spawnCrumbs(new THREE.Vector3(spot.x, res.centerY, spot.z), res.crumbColor, 5);
          }
        }
      }
    }

    if (bag > 0) {
      coins += bag;
      bag = 0;
    }
    syncUI();

    // Check if everything is devoured!
    if ((aliveObjs === 0 && terrain.getEatenPercent() >= 99.0) || finaleTimer > 6.5) {
      // Sweep any remaining tiny crumbs
      for (const obj of city.objects) {
        if (obj.alive) {
          obj.alive = false;
          scene.remove(obj.group);
        }
      }
      city.edibleMeshes.length = 0;
      finaleActive = false;
      finaleDone = true;
      vortexRing.visible = false;

      // Drop bright 3D Gift Box & 3D Firework Launcher Box directly in front of the player!
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);

      const clampToPlatter = (x, z) => {
        const r = Math.hypot(x, z);
        if (r > WORLD.ISLAND_RADIUS - 2.2) {
          return { x: (x / r) * (WORLD.ISLAND_RADIUS - 2.2), z: (z / r) * (WORLD.ISLAND_RADIUS - 2.2) };
        }
        return { x, z };
      };

      const gp = clampToPlatter(ps.x + fwdX * 3.6, ps.z + fwdZ * 3.6);
      giftBox.position.set(gp.x, Math.max(WORLD.BASE_Y, terrain.getHeightAt(gp.x, gp.z)), gp.z);
      giftBox.visible = true;
      giftWaitingPickup = true;

      // Place Firework Launcher Box ("Коробка салюта") right ahead of the gift box in plain view!
      const bp = clampToPlatter(ps.x + fwdX * 7.6, ps.z + fwdZ * 7.6);
      fireworkBox.position.set(bp.x, Math.max(WORLD.BASE_Y, terrain.getHeightAt(bp.x, bp.z)), bp.z);
      fireworkBox.rotation.y = yaw;
      fireworkBox.visible = true;
      fireworkBox.updateMatrixWorld(true);

      // Switch music to upbeat Jingle Bells & launch salvo of rockets right out of the Firework Box!
      music.start();
      music.setMode('jingle');
      fireworkTotalTime = 0;
      fireworksFinished = false;
      visuals.playUnlockSound();
      shootRocketFromBox();
      setTimeout(() => shootRocketFromBox(), 180);
      setTimeout(() => shootRocketFromBox(), 360);

      syncUI();
      ui.showToast('🎆 ВСЁ СХАВАЛ! Салют под Jingle Bells прямо перед тобой — подойди к подарку 🎁!');
    }
  }

  // Smoothly transition sky to starry night for the fireworks finale (keeping scene readable!)
  const targetNight = finaleDone ? 1 : 0;
  if (Math.abs(nightMix - targetNight) > 0.001) {
    nightMix += (targetNight - nightMix) * Math.min(1, dt * 1.6);
    scene.background.copy(daySkyColor).lerp(nightSkyColor, nightMix);
    scene.fog.color.copy(scene.background);
    hemiLight.color.copy(dayHemiSky).lerp(nightHemiSky, nightMix);
    hemiLight.groundColor.copy(dayHemiGround).lerp(nightHemiGround, nightMix);
    hemiLight.intensity = THREE.MathUtils.lerp(1.9, 1.15, nightMix);
    sun.intensity = THREE.MathUtils.lerp(3.0, 0.95, nightMix);
    starMat.opacity = nightMix * 0.95;
  }

  if (fwFlashLight.intensity > 0.05) {
    fwFlashLight.intensity *= Math.pow(0.05, dt);
  } else {
    fwFlashLight.intensity = 0;
  }

  // Update rising Firework Rockets shooting out of the Firework Box!
  for (let i = fwRockets.length - 1; i >= 0; i--) {
    const r = fwRockets[i];
    r.mesh.position.x += r.vx * dt;
    r.mesh.position.y += r.vy * dt;
    r.mesh.position.z += r.vz * dt;
    r.sparkClock += dt;
    if (r.sparkClock >= 0.045) {
      r.sparkClock = 0;
      const trail = new THREE.Mesh(
        fwGeo,
        new THREE.MeshBasicMaterial({ color: 0xffe484, fog: false })
      );
      trail.scale.setScalar(0.45);
      trail.position.copy(r.mesh.position);
      scene.add(trail);
      fireworks.push({
        mesh: trail,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -1.2,
        vz: (Math.random() - 0.5) * 0.8,
        age: 0,
        maxAge: 0.35,
      });
    }
    if (r.mesh.position.y >= r.targetY) {
      launchFireworkBurst(r.mesh.position.x, r.mesh.position.y, r.mesh.position.z, 46, r.color);
      scene.remove(r.mesh);
      r.mesh.material.dispose();
      fwRockets.splice(i, 1);
    }
  }

  // Ongoing celebratory fireworks & waiting for player to walk up and collect the 3D Gift Box!
  if (finaleDone) {
    if (giftWaitingPickup && giftBox.visible) {
      giftBox.rotation.y += dt * 1.4;
      giftAuraRing.scale.setScalar(1 + Math.sin(now * 0.006) * 0.12);
      ui.setAimLabel('🎁 Подойди к подарку на полу, чтобы забрать!');

      const distToGift = Math.hypot(ps.x - giftBox.position.x, ps.z - giftBox.position.z);
      if (distToGift < 1.95) {
        giftWaitingPickup = false;
        giftCollected = true;
        buildUnlocked = true;
        buildMode = true;
        targetRing.material.color.setHex(0x38f29e);
        giftBox.visible = false;
        visuals.playUnlockSound();
        for (let i = 0; i < 4; i++) {
          setTimeout(() => shootRocketFromBox(), i * 140);
        }
        syncUI();
        ui.showFinaleEnding(eaten, coins);
      }
    }

    // Stop launching fireworks automatically after 2 minutes (120 seconds)
    if (!fireworksFinished) {
      fireworkTotalTime += dt;
      if (fireworkTotalTime >= MAX_FIREWORK_SECONDS) {
        fireworksFinished = true;
        ui.showToast('🎆 Праздничный салют завершился! (2 минуты)');
      } else {
        fireworkClock += dt;
        if (fireworkClock >= 0.55) {
          fireworkClock = 0;
          shootRocketFromBox();
        }
      }
    }
  }

  // Animate gently falling 3D winter snowflakes
  const sArr = snowGeo.attributes.position.array;
  for (let i = 0; i < snowCount; i++) {
    sArr[i * 3 + 1] -= (1.35 + (i % 5) * 0.2) * dt;
    sArr[i * 3] += Math.sin(now * 0.001 + i) * 0.28 * dt;
    if (sArr[i * 3 + 1] < 0) {
      sArr[i * 3 + 1] = 20 + Math.random() * 4;
      sArr[i * 3] = (Math.random() - 0.5) * 46;
      sArr[i * 3 + 2] = (Math.random() - 0.5) * 46;
    }
  }
  snowGeo.attributes.position.needsUpdate = true;

  // Update fireworks particles
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const f = fireworks[i];
    f.age += dt;
    f.vy -= 7.5 * dt;
    f.mesh.position.x += f.vx * dt;
    f.mesh.position.y += f.vy * dt;
    f.mesh.position.z += f.vz * dt;
    f.mesh.scale.setScalar(Math.max(0.01, 1 - f.age / f.maxAge));
    if (f.age >= f.maxAge) {
      scene.remove(f.mesh);
      f.mesh.material.dispose();
      fireworks.splice(i, 1);
    }
  }

  // Check if player stepped into the Sell & Shop Zone
  const distToShop = Math.hypot(ps.x - city.shopZone.x, ps.z - city.shopZone.z);
  const nowInShop = distToShop <= city.shopZone.radius;
  if (nowInShop !== inShopZone) {
    inShopZone = nowInShop;
    syncUI();
  }
  if (inShopZone && bag > 0) {
    const earned = bag;
    coins += earned;
    bag = 0;
    visuals.playSellSound();
    ui.showToast(`Продано в лавке! +${earned} 💰 (открой 🛒 Магазин)`);
    syncUI();
  }

  if (!paused) {
    updateAim();
    if (controls.isEating() && eatCooldown <= 0) {
      performBite();
    }
  }

  const isMoving = Math.hypot(moveInput.x, moveInput.z) > 0.08;
  visuals.update(dt, isMoving, ps.grounded);

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
