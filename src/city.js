import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const MAX_OBJ_BITES = 24;

function applyCakeCarveMaterial(baseMat, bitesUniform, meshToGroupMatrix) {
  const mat = baseMat.clone();
  mat.side = THREE.DoubleSide;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBites = bitesUniform;
    shader.uniforms.uMeshToGroup = { value: meshToGroupMatrix };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform mat4 uMeshToGroup;
        varying vec3 vObjLocalPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vObjLocalPos = (uMeshToGroup * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec4 uBites[${MAX_OBJ_BITES}];
        varying vec3 vObjLocalPos;

        float objHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float objNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(objHash(i), objHash(i + vec2(1.0, 0.0)), f.x),
            mix(objHash(i + vec2(0.0, 1.0)), objHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float minBiteDist = 99.0;
        for (int i = 0; i < ${MAX_OBJ_BITES}; i++) {
          vec4 b = uBites[i];
          if (b.w > 0.001) {
            float wobble =
              sin(vObjLocalPos.x * 18.0) * 0.045 +
              cos(vObjLocalPos.z * 18.0) * 0.045 +
              sin(vObjLocalPos.y * 21.0) * 0.035;
            float d = length(vObjLocalPos - b.xyz) / b.w + wobble;
            if (d < 1.0) discard;
            minBiteDist = min(minBiteDist, d);
          }
        }

        // Reveal realistic multi-layered cake on interior faces & carved rim
        if (!gl_FrontFacing || minBiteDist < 1.14) {
          float wave = sin(vObjLocalPos.x * 5.0) * 0.02 + cos(vObjLocalPos.z * 5.0) * 0.02;
          float ly = fract((vObjLocalPos.y + wave) * 1.15);
          float pores = smoothstep(0.62, 0.82, objNoise(vObjLocalPos.xz * 18.0 + vObjLocalPos.y * 22.0));
          vec3 cakeSrgb;
          if (ly < 0.22) {
            cakeSrgb = vec3(0.42, 0.22, 0.12) - pores * 0.12; // chocolate sponge
          } else if (ly < 0.34) {
            cakeSrgb = vec3(0.99, 0.94, 0.83); // vanilla buttercream
          } else if (ly < 0.46) {
            cakeSrgb = vec3(0.80, 0.14, 0.28); // berry jam
          } else if (ly < 0.78) {
            cakeSrgb = vec3(0.90, 0.68, 0.36) - pores * 0.14; // golden vanilla sponge
          } else if (ly < 0.90) {
            cakeSrgb = vec3(0.98, 0.92, 0.80); // whipped cream
          } else {
            cakeSrgb = vec3(0.32, 0.16, 0.09); // chocolate ganache
          }
          // Thin chocolate glaze right at the bitten rim transition
          float isRim = (!gl_FrontFacing) ? 0.0 : smoothstep(1.06, 1.14, minBiteDist);
          cakeSrgb = mix(cakeSrgb, vec3(0.35, 0.18, 0.10), isRim * 0.45);
          diffuseColor.rgb = pow(max(cakeSrgb, vec3(0.0)), vec3(2.2));
        }`
      );
  };
  return mat;
}

export function createCity(scene, terrain, textures) {
  const objects = [];
  const edibleMeshes = [];

  const cakeInsideMat = new THREE.MeshStandardMaterial({
    map: textures.cakeInside,
    roughness: 0.78,
  });

  const std = (color, roughness = 0.75, metalness = 0.05) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const mats = {
    wood: std(0x7a5035, 0.88),
    darkWood: std(0x543726, 0.88),
    leafA: std(0x1f6e43, 0.84),
    leafB: std(0x2b8552, 0.84),
    snow: std(0xf2f8ff, 0.82),
    roof: new THREE.MeshStandardMaterial({ color: 0xeaf4ff, map: textures.shingles, roughness: 0.78 }),
    window: std(0x9be2f5, 0.18, 0.2),
    frame: std(0xf4f2eb, 0.65),
    hydrant: std(0xf5b81d, 0.28, 0.15),
    hydrantCap: std(0xe09b0e, 0.3, 0.2),
    mailbox: std(0xd8dde3, 0.35, 0.4),
    mailboxFlag: std(0xe33935, 0.35, 0.1),
    lampPole: std(0x343d46, 0.45, 0.55),
    lampBulb: new THREE.MeshStandardMaterial({
      color: 0xfff5cc,
      emissive: 0xffe49e,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    }),
    tire: std(0x232629, 0.92),
    rim: std(0xd8dfe6, 0.25, 0.7),
    glass: std(0x3d5b73, 0.12, 0.35),
    headlight: new THREE.MeshStandardMaterial({
      color: 0xfff8db,
      emissive: 0xfff0b3,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    }),
    taillight: new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xd92118,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    }),
    towerMetal: std(0xc9d4dc, 0.4, 0.45),
    towerTank: std(0xdfe8ee, 0.35, 0.25),
    towerStripe: std(0x3c89c9, 0.45, 0.1),
  };

  function registerObject(config) {
    const {
      group,
      name,
      x,
      z,
      rotationY = 0,
      radius,
      height,
      supportPoints,
      maxHp,
      crumbReward,
      collider,
      biteScale = 0.28,
    } = config;

    const y = terrain.getHeightAt(x, z);
    group.position.set(x, y, z);
    group.rotation.y = rotationY;
    scene.add(group);

    const bitesArray = Array.from({ length: MAX_OBJ_BITES }, () => new THREE.Vector4(0, 0, 0, 0));
    const bitesUniform = { value: bitesArray };

    const obj = {
      id: objects.length,
      name,
      group,
      initX: x,
      initZ: z,
      initRotY: rotationY,
      radius,
      height,
      supportPoints,
      maxHp,
      hp: maxHp,
      crumbReward,
      collider,
      biteScale,
      alive: true,
      // Physics state
      vx: 0,
      vy: 0,
      vz: 0,
      tiltX: 0,
      tiltZ: 0,
      rotVelX: 0,
      rotVelZ: 0,
      falling: false,
      baseYOffset: 0,
      eatenBites: 0,
      bites: bitesArray,
      biteCursor: 0,
      origParts: [],
    };

    group.updateMatrixWorld(true);
    group.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.updateMatrix();
        child.material = applyCakeCarveMaterial(child.material, bitesUniform, child.matrix.clone());
        child.userData.cityObject = obj;
        // Each sub-part has its own bite health so you eat every part without shrinking!
        child.geometry.computeBoundingBox();
        const sz = new THREE.Vector3();
        child.geometry.boundingBox.getSize(sz);
        const vol = Math.max(0.08, sz.x * sz.y * sz.z);
        const initHp = Math.max(1.2, Math.min(8, Math.pow(vol, 0.55) * 2.2));
        child.userData.initPartHp = initHp;
        child.userData.partHp = initHp;
        child.userData.partAlive = true;
        obj.origParts.push(child);
        edibleMeshes.push(child);
      }
    });

    objects.push(obj);
    return obj;
  }

  // --- 1. Cozy Suburban Houses ---
  function addHouse(x, z, wallHex, rotationY = 0) {
    const g = new THREE.Group();
    const w = 3.2;
    const d = 2.8;
    const h = 2.25;

    const wallMat = new THREE.MeshStandardMaterial({
      color: wallHex,
      map: textures.siding,
      roughness: 0.78,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = h / 2;
    g.add(body);

    // Pitched roof (4-sided pyramid + ridge)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.35, 4), mats.roof);
    roof.position.y = h + 0.65;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);

    // Chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.9, 0.42), std(0x9e5347, 0.85));
    chimney.position.set(0.85, h + 0.8, -0.5);
    g.add(chimney);

    // Front door & step
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.18, 0.08), mats.darkWood);
    door.position.set(-0.68, 0.59, d / 2 + 0.03);
    g.add(door);

    const porch = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.52), mats.frame);
    porch.position.set(-0.68, 0.08, d / 2 + 0.22);
    g.add(porch);

    // Windows with frames
    for (const sx of [-1, 1]) {
      const fWin = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.07), mats.frame);
      fWin.position.set(sx === -1 ? 0.65 : -0.65, 1.48, d / 2 + 0.02);
      g.add(fWin);
      const fGlass = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.09), mats.window);
      fGlass.position.copy(fWin.position);
      g.add(fGlass);

      const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.66, 0.66), mats.frame);
      sWin.position.set(w / 2 + 0.02, 1.25, sx * 0.68);
      g.add(sWin);
      const sGlass = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.54, 0.54), mats.window);
      sGlass.position.copy(sWin.position);
      g.add(sGlass);
    }

    return registerObject({
      group: g,
      name: 'Жилой дом',
      x,
      z,
      rotationY,
      radius: 2.05,
      height: 3.6,
      maxHp: 14,
      crumbReward: 10,
      biteScale: 0.42,
      collider: { type: 'circle', radius: 1.75 },
      supportPoints: [
        [-1.3, -1.1],
        [1.3, -1.1],
        [-1.3, 1.1],
        [1.3, 1.1],
        [0, 0],
      ],
    });
  }

  // --- 2. Glossy Cars (Red car from reference + blue & yellow cars) ---
  function addCar(x, z, colorHex, label, rotationY = 0) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.18,
      metalness: 0.35,
    });

    // Lower chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.52, 2.85), paint);
    chassis.position.y = 0.48;
    g.add(chassis);

    // Rounded cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.48, 1.45), paint);
    cabin.position.set(0, 0.94, -0.1);
    g.add(cabin);

    // Windshield & side windows
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.36, 1.32), mats.glass);
    glass.position.set(0, 0.93, -0.1);
    g.add(glass);

    // Wheels
    for (const sx of [-0.72, 0.72]) {
      for (const sz of [-0.88, 0.88]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14), mats.tire);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, 0.28, sz);
        g.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 10), mats.rim);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(sx, 0.28, sz);
        g.add(hub);
      }
    }

    // Headlights & taillights
    for (const sx of [-0.46, 0.46]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), mats.headlight);
      hl.position.set(sx, 0.52, 1.43);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.08), mats.taillight);
      tl.position.set(sx, 0.52, -1.43);
      g.add(tl);
    }

    return registerObject({
      group: g,
      name: label,
      x,
      z,
      rotationY,
      radius: 1.45,
      height: 1.25,
      maxHp: 7,
      crumbReward: 6,
      biteScale: 0.34,
      collider: { type: 'circle', radius: 1.15 },
      supportPoints: [
        [-0.65, -0.9],
        [0.65, -0.9],
        [-0.65, 0.9],
        [0.65, 0.9],
      ],
    });
  }

  // --- 3. Yellow Fire Hydrant (from reference 4s-6s) ---
  function addHydrant(x, z) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 12), mats.hydrantCap);
    base.position.y = 0.07;
    g.add(base);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.62, 12), mats.hydrant);
    body.position.y = 0.44;
    g.add(body);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8), mats.hydrantCap);
    dome.position.y = 0.76;
    g.add(dome);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.54, 10), mats.hydrantCap);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.y = 0.55;
    g.add(nozzle);

    const frontCap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10), mats.hydrantCap);
    frontCap.rotation.x = Math.PI / 2;
    frontCap.position.set(0, 0.55, 0.2);
    g.add(frontCap);

    return registerObject({
      group: g,
      name: 'Пожарный гидрант',
      x,
      z,
      radius: 0.32,
      height: 0.96,
      maxHp: 3,
      crumbReward: 4,
      biteScale: 0.2,
      collider: { type: 'circle', radius: 0.32 },
      supportPoints: [
        [-0.22, 0],
        [0.22, 0],
        [0, -0.22],
        [0, 0.22],
      ],
    });
  }

  // --- 4. Suburban Mailbox (from reference 12s-14s) ---
  function addMailbox(x, z, rotationY = 0) {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.14), mats.wood);
    post.position.y = 0.52;
    g.add(post);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.58), mats.mailbox);
    box.position.set(0, 1.12, 0.06);
    g.add(box);

    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.58, 12), mats.mailbox);
    top.rotation.x = Math.PI / 2;
    top.position.set(0, 1.24, 0.06);
    g.add(top);

    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.1), mats.mailboxFlag);
    flag.position.set(0.19, 1.22, 0.1);
    g.add(flag);

    return registerObject({
      group: g,
      name: 'Почтовый ящик',
      x,
      z,
      rotationY,
      radius: 0.32,
      height: 1.4,
      maxHp: 2.5,
      crumbReward: 3,
      biteScale: 0.18,
      collider: { type: 'circle', radius: 0.28 },
      supportPoints: [
        [-0.18, 0],
        [0.18, 0],
        [0, -0.18],
        [0, 0.18],
      ],
    });
  }

  // --- 5. Streetlamp ---
  function addStreetlamp(x, z, rotationY = 0) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.25, 10), mats.lampPole);
    base.position.y = 0.125;
    g.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.3, 10), mats.lampPole);
    pole.position.y = 1.75;
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.78), mats.lampPole);
    arm.position.set(0, 3.32, 0.34);
    g.add(arm);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.lampBulb);
    bulb.position.set(0, 3.2, 0.68);
    g.add(bulb);

    return registerObject({
      group: g,
      name: 'Уличный фонарь',
      x,
      z,
      rotationY,
      radius: 0.35,
      height: 3.45,
      maxHp: 3.5,
      crumbReward: 4,
      biteScale: 0.22,
      collider: { type: 'circle', radius: 0.24 },
      supportPoints: [
        [-0.22, 0],
        [0.22, 0],
        [0, -0.22],
        [0, 0.22],
      ],
    });
  }

  // --- 6. Snowy Festive Christmas Pine Tree ---
  function addTree(x, z, scale = 1) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15 * scale, 0.24 * scale, 1.15 * scale, 9),
      mats.wood
    );
    trunk.position.y = 0.58 * scale;
    g.add(trunk);

    // 3 tiered pine cones with snowy caps!
    const tiers = [
      { y: 1.45, r: 1.15, h: 1.25 },
      { y: 2.25, r: 0.88, h: 1.1 },
      { y: 2.95, r: 0.58, h: 0.9 },
    ];
    for (const t of tiers) {
      const pine = new THREE.Mesh(
        new THREE.ConeGeometry(t.r * scale, t.h * scale, 8),
        Math.random() < 0.5 ? mats.leafA : mats.leafB
      );
      pine.position.y = t.y * scale;
      g.add(pine);

      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(t.r * 0.72 * scale, t.h * 0.42 * scale, 8),
        mats.snow
      );
      snowCap.position.y = (t.y + t.h * 0.3) * scale;
      g.add(snowCap);
    }

    // Glowing festive ornaments + golden star on top!
    const orbColors = [0xff3b5c, 0xffd447, 0x38d9ff];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11 * scale, 8, 6),
        new THREE.MeshStandardMaterial({
          color: orbColors[i % orbColors.length],
          emissive: orbColors[i % orbColors.length],
          emissiveIntensity: 0.55,
          roughness: 0.25,
        })
      );
      orb.position.set(Math.cos(a) * 0.78 * scale, 1.55 * scale, Math.sin(a) * 0.78 * scale);
      g.add(orb);
    }

    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18 * scale, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffe44d,
        emissive: 0xffb800,
        emissiveIntensity: 0.7,
        roughness: 0.2,
      })
    );
    star.position.y = 3.5 * scale;
    g.add(star);

    return registerObject({
      group: g,
      name: 'Новогодняя ёлка',
      x,
      z,
      radius: 0.95 * scale,
      height: 3.5 * scale,
      maxHp: 5,
      crumbReward: 5,
      biteScale: 0.3,
      collider: { type: 'circle', radius: 0.42 * scale },
      supportPoints: [
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ],
    });
  }

  // --- 7. Park Bench ---
  function addBench(x, z, rotationY = 0) {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.45), mats.wood);
    seat.position.y = 0.46;
    g.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.38, 0.08), mats.wood);
    back.position.set(0, 0.72, -0.2);
    back.rotation.x = -0.15;
    g.add(back);

    for (const sx of [-0.54, 0.54]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.42), mats.lampPole);
      leg.position.set(sx, 0.23, 0);
      g.add(leg);
    }

    return registerObject({
      group: g,
      name: 'Скамейка',
      x,
      z,
      rotationY,
      radius: 0.72,
      height: 0.92,
      maxHp: 3,
      crumbReward: 3,
      biteScale: 0.22,
      collider: { type: 'circle', radius: 0.55 },
      supportPoints: [
        [-0.55, -0.2],
        [0.55, -0.2],
        [-0.55, 0.2],
        [0.55, 0.2],
      ],
    });
  }

  // --- 8. Neighborhood Water Tower (from reference 8s) ---
  function addWaterTower(x, z) {
    const g = new THREE.Group();
    for (const [lx, lz] of [
      [-0.7, -0.7],
      [0.7, -0.7],
      [-0.7, 0.7],
      [0.7, 0.7],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.8, 8), mats.towerMetal);
      leg.position.set(lx, 1.9, lz);
      g.add(leg);
    }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.24, 1.65, 20), mats.towerTank);
    tank.position.y = 4.4;
    g.add(tank);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.33, 0.36, 20), mats.towerStripe);
    stripe.position.y = 4.42;
    g.add(stripe);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.38, 0.75, 20), mats.towerTank);
    cap.position.y = 5.58;
    g.add(cap);

    return registerObject({
      group: g,
      name: 'Водонапорная башня',
      x,
      z,
      radius: 1.4,
      height: 6.0,
      maxHp: 12,
      crumbReward: 10,
      biteScale: 0.38,
      collider: { type: 'circle', radius: 1.05 },
      supportPoints: [
        [-0.75, -0.75],
        [0.75, -0.75],
        [-0.75, 0.75],
        [0.75, 0.75],
      ],
    });
  }

  // --- Place Town Layout ---
  // 4 cozy houses in the 4 quadrants facing the roads
  addHouse(-7.6, -7.2, 0xf2cfa0, 0);
  addHouse(7.6, -7.2, 0xe29a85, -Math.PI / 2);
  addHouse(-7.6, 7.2, 0xebdda8, Math.PI / 2);
  addHouse(7.6, 7.2, 0xb8d7c6, Math.PI);
  // 2 extra houses further out
  addHouse(-12.5, -5.2, 0xd4c3e8, 0);
  addHouse(12.2, 5.4, 0xf2b8a2, Math.PI);

  // Cars parked cleanly along the roads (including iconic red car right near spawn!)
  addCar(1.05, 5.8, 0xe3242b, 'Красная машина', 0);
  addCar(-6.2, -1.05, 0x2e7dd1, 'Синяя машина', Math.PI / 2);
  addCar(7.4, 1.05, 0xf2c12e, 'Жёлтая машина', -Math.PI / 2);

  // Iconic Yellow Fire Hydrants right by the sidewalk corners!
  addHydrant(3.35, 3.6);
  addHydrant(-3.35, -3.7);
  addHydrant(3.35, -9.8);
  addHydrant(-9.6, 3.35);

  // Suburban Mailboxes in front of houses
  addMailbox(-4.2, -5.6, Math.PI / 2);
  addMailbox(4.2, -5.6, -Math.PI / 2);
  addMailbox(-4.2, 5.6, Math.PI / 2);
  addMailbox(4.2, 5.6, -Math.PI / 2);

  // Streetlamps lining the main avenues
  addStreetlamp(3.15, -3.4, -Math.PI / 2);
  addStreetlamp(-3.15, 3.4, Math.PI / 2);
  addStreetlamp(3.15, 10.6, -Math.PI / 2);
  addStreetlamp(-3.15, -10.6, Math.PI / 2);
  addStreetlamp(10.6, -3.15, Math.PI);
  addStreetlamp(-10.6, 3.15, 0);

  // Park benches
  addBench(-3.6, 8.8, Math.PI / 2);
  addBench(8.8, -3.6, Math.PI);

  // Water tower in the back-left skyline
  addWaterTower(-11.2, -11.4);

  // Trees around lawns and outer park ring (avoiding roads, houses, and spawn)
  const treeSpots = [
    [-5.4, -11.8, 1.05],
    [5.6, -12.0, 0.95],
    [11.8, -10.5, 1.1],
    [13.4, -5.4, 0.92],
    [-13.5, 5.8, 1.05],
    [-11.2, 11.4, 1.15],
    [5.4, 12.2, 1.0],
    [11.6, 11.0, 1.08],
    [-4.8, 13.8, 0.9],
    [14.2, 9.2, 0.92],
    [-14.5, -9.2, 0.95],
    [9.4, -13.6, 0.88],
    [-9.2, -13.8, 0.9],
    [14.6, -2.0, 0.85],
    [-14.8, 1.8, 0.85],
    [-6.2, -3.9, 0.78],
    [6.4, 4.1, 0.82],
  ];
  for (const [tx, tz, sc] of treeSpots) {
    addTree(tx, tz, sc);
  }

  // Decorative bright sky clouds
  for (let i = 0; i < 14; i++) {
    const cloud = new THREE.Group();
    const cx = (Math.random() - 0.5) * 76;
    const cz = (Math.random() - 0.5) * 76;
    const cy = 15 + Math.random() * 10;
    const puffMat = std(0xffffff, 0.98, 0);
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1.25, 9, 7), puffMat);
      puff.position.set(j * 0.9, Math.random() * 0.45, (Math.random() - 0.5) * 0.5);
      puff.scale.set(1.25, 0.65, 0.85);
      cloud.add(puff);
    }
    cloud.position.set(cx, cy, cz);
    scene.add(cloud);
  }

  // Helper: check if a world point is already inside a carved-out bite hole of this object
  function isPointCarvedInObject(obj, worldPoint) {
    if (!obj || !obj.bites) return false;
    const localPt = obj.group.worldToLocal(worldPoint.clone());
    for (let i = 0; i < MAX_OBJ_BITES; i++) {
      const b = obj.bites[i];
      if (b.w > 0.001) {
        const dx = localPt.x - b.x;
        const dy = localPt.y - b.y;
        const dz = localPt.z - b.z;
        if (dx * dx + dy * dy + dz * dz < (b.w * 0.92) * (b.w * 0.92)) {
          return true;
        }
      }
    }
    return false;
  }

  // Carve a REAL 3D bite hole OUT of the object (no floating spheres, no shrinking!)
  function biteObject(obj, hitMesh, worldHitPoint, damage, toolBiteRadius = 0.55) {
    if (!obj || !obj.alive || !hitMesh) return { eatenCompletely: false, partEaten: false };

    const localHit = obj.group.worldToLocal(worldHitPoint.clone());
    const carveR = Math.max(obj.biteScale * 0.85, Math.min(1.45, toolBiteRadius * 0.58));

    // Record carved bite sphere in object-local space -> shader cuts it out & reveals cake inside!
    obj.bites[obj.biteCursor % MAX_OBJ_BITES].set(localHit.x, localHit.y, localHit.z, carveR);
    obj.biteCursor++;
    obj.eatenBites++;

    hitMesh.userData.partHp = (hitMesh.userData.partHp ?? 2) - damage;

    let partEaten = false;
    if (hitMesh.userData.partHp <= 0 && hitMesh.userData.partAlive) {
      hitMesh.userData.partAlive = false;
      partEaten = true;
      obj.group.remove(hitMesh);
      const idx = edibleMeshes.indexOf(hitMesh);
      if (idx !== -1) edibleMeshes.splice(idx, 1);
    }

    // Object is only completely eaten when ALL its parts have been eaten!
    const hasRemainingParts = obj.group.children.some(
      (c) => c.isMesh && c.userData.partAlive
    );

    if (!hasRemainingParts) {
      obj.alive = false;
      scene.remove(obj.group);
      for (let i = edibleMeshes.length - 1; i >= 0; i--) {
        if (edibleMeshes[i].userData.cityObject === obj) {
          edibleMeshes.splice(i, 1);
        }
      }
      return { eatenCompletely: true, partEaten: true };
    }

    return { eatenCompletely: false, partEaten };
  }

  // --- 9. Non-edible Sell & Shop Stand ("Кондитерская лавка") ---
  const shopX = -4.2;
  const shopZ = 7.4;
  const shopY = terrain.getHeightAt(shopX, shopZ);
  const shopGroup = new THREE.Group();
  shopGroup.position.set(shopX, shopY, shopZ);
  shopGroup.rotation.y = Math.PI / 2;

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 1.05), std(0xfff4e0, 0.65));
  counter.position.y = 0.475;
  counter.castShadow = true;
  counter.receiveShadow = true;
  shopGroup.add(counter);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 1.2), std(0xe86f54, 0.55));
  counterTop.position.y = 1.0;
  counterTop.castShadow = true;
  shopGroup.add(counterTop);

  for (const sx of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.35, 8), mats.frame);
    post.position.set(sx, 1.2, -0.4);
    post.castShadow = true;
    shopGroup.add(post);
  }

  // Striped pink & white awning
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.12, 1.45),
      std(i % 2 === 0 ? 0xf25c78 : 0xffffff, 0.6)
    );
    stripe.position.set(-0.95 + i * 0.38, 2.38, 0.08);
    stripe.rotation.x = 0.18;
    stripe.castShadow = true;
    shopGroup.add(stripe);
  }

  // Golden cake trophy on counter
  const trophy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.32, 0.24, 16),
    new THREE.MeshStandardMaterial({ color: 0xffd15c, roughness: 0.25, metalness: 0.55 })
  );
  trophy.position.set(0, 1.18, 0);
  shopGroup.add(trophy);
  scene.add(shopGroup);

  // Glowing golden Sell Pad right in front of the stand (on the sidewalk)
  const sellPadX = -2.45;
  const sellPadZ = 7.4;
  const sellPadY = terrain.getHeightAt(sellPadX, sellPadZ) + 0.06;
  const sellPadRing = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.38, 36),
    new THREE.MeshBasicMaterial({
      color: 0xffd447,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  sellPadRing.rotation.x = -Math.PI / 2;
  sellPadRing.position.set(sellPadX, sellPadY, sellPadZ);
  scene.add(sellPadRing);

  const sellPadFill = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffe478,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  sellPadFill.rotation.x = -Math.PI / 2;
  sellPadFill.position.set(sellPadX, sellPadY - 0.01, sellPadZ);
  scene.add(sellPadFill);

  const shopZone = {
    x: sellPadX,
    z: sellPadZ,
    radius: 1.55,
    teleportTo(tx, tz) {
      const clampedR = Math.min(16.5, Math.hypot(tx, tz));
      const ang = Math.atan2(tz, tx);
      const px = clampedR > 0.01 ? Math.cos(ang) * clampedR : tx;
      const pz = clampedR > 0.01 ? Math.sin(ang) * clampedR : tz;
      const py = Math.max(0, terrain.getHeightAt(px, pz));

      this.x = px;
      this.z = pz;
      sellPadRing.position.set(px, py + 0.06, pz);
      sellPadFill.position.set(px, py + 0.05, pz);

      // Place striped cart right beside the sell pad
      const cartX = px - 1.75;
      const cartZ = pz;
      const cartY = Math.max(0, terrain.getHeightAt(cartX, cartZ));
      shopGroup.position.set(cartX, cartY, cartZ);
    },
    update(now) {
      const pulse = 1 + Math.sin(now * 0.0045) * 0.06;
      sellPadRing.scale.setScalar(pulse);
      trophy.rotation.y = now * 0.0015;
      // Keep cart & sell pad grounded if terrain beneath them is eaten
      const padY = Math.max(0, terrain.getHeightAt(this.x, this.z));
      sellPadRing.position.y = padY + 0.06;
      sellPadFill.position.y = padY + 0.05;
      shopGroup.position.y = Math.max(0, terrain.getHeightAt(shopGroup.position.x, shopGroup.position.z));
    },
  };

  // Rebuild eaten city objects near (worldX, worldZ) when player uses Reverse-Bite Build Mode!
  function restoreObjectsNear(worldX, worldZ, radius) {
    const restored = [];
    for (const obj of objects) {
      if (obj.alive && obj.eatenBites === 0) continue;
      if (Math.hypot(obj.initX - worldX, obj.initZ - worldZ) > radius + obj.radius * 0.65) {
        continue;
      }
      // Require terrain at object's spot to be mostly rebuilt first
      const groundH = terrain.getHeightAt(obj.initX, obj.initZ);
      const origH = terrain.computeInitialHeight(obj.initX, obj.initZ);
      if (groundH < origH * 0.55) continue;

      // Reset all carved bites & restore all sub-parts!
      for (let i = 0; i < MAX_OBJ_BITES; i++) {
        obj.bites[i].set(0, 0, 0, 0);
      }
      obj.biteCursor = 0;
      obj.eatenBites = 0;
      obj.hp = obj.maxHp;
      obj.vx = 0;
      obj.vy = 0;
      obj.vz = 0;
      obj.tiltX = 0;
      obj.tiltZ = 0;
      obj.rotVelX = 0;
      obj.rotVelZ = 0;
      obj.falling = false;

      obj.group.position.set(obj.initX, groundH, obj.initZ);
      obj.group.rotation.set(0, obj.initRotY, 0);
      obj.group.scale.setScalar(1);

      for (const part of obj.origParts) {
        part.userData.partHp = part.userData.initPartHp;
        part.userData.partAlive = true;
        if (part.parent !== obj.group) {
          obj.group.add(part);
        }
        if (!edibleMeshes.includes(part)) {
          edibleMeshes.push(part);
        }
      }

      if (!obj.alive) {
        obj.alive = true;
        scene.add(obj.group);
      }
      restored.push(obj);
    }
    return restored;
  }

  return {
    objects,
    edibleMeshes,
    biteObject,
    isPointCarvedInObject,
    restoreObjectsNear,
    shopZone,
  };
}
