import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { WORLD, getCakeColorAtY } from './config.js';

export function createTerrain(scene, textures) {
  const N = WORLD.GRID_RES;
  const rows = N + 1;
  const extent = WORLD.GRID_EXTENT;
  const half = extent / 2;
  const step = extent / N;
  const R = WORLD.ISLAND_RADIUS;

  // Non-edible ceramic cake platter directly under BASE_Y
  const foundationGeo = new THREE.CylinderGeometry(
    WORLD.FOUNDATION_RADIUS,
    WORLD.FOUNDATION_RADIUS + 0.45,
    WORLD.FOUNDATION_HEIGHT,
    72
  );
  const platterTopMat = new THREE.MeshStandardMaterial({
    map: textures.platter,
    roughness: 0.35,
    metalness: 0.08,
  });
  const platterRimMat = new THREE.MeshStandardMaterial({
    color: 0xd4b279,
    roughness: 0.3,
    metalness: 0.25,
  });
  const foundation = new THREE.Mesh(foundationGeo, [platterRimMat, platterTopMat, platterRimMat]);
  foundation.position.y = WORLD.BASE_Y - WORLD.FOUNDATION_HEIGHT / 2 - 0.02;
  foundation.receiveShadow = true;
  foundation.castShadow = true;
  foundation.name = 'foundation';
  scene.add(foundation);

  // Decorative ocean/sky-floor far beneath the cake stand
  const floorMesh = new THREE.Mesh(
    new THREE.CircleGeometry(110, 64),
    new THREE.MeshStandardMaterial({ color: 0x6ec3d9, roughness: 0.75 })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -3.8;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Base height function for the stylized suburban town
  function computeInitialHeight(x, z) {
    const r = Math.hypot(x, z);
    if (r >= R) return WORLD.BASE_Y;

    // Gentle rolling suburban hills
    const dome = Math.max(0, 1 - Math.pow(r / R, 2.6)) * 0.55;
    let hills =
      Math.sin(x * 0.24) * 0.24 +
      Math.cos(z * 0.22) * 0.22 +
      Math.sin((x + z) * 0.17) * 0.16;

    // Flatten crossroads and sidewalks so roads look clean and natural
    const roadDist = Math.min(Math.abs(x), Math.abs(z));
    const roadFlat = THREE.MathUtils.smoothstep(roadDist, 2.4, 5.2);
    hills *= roadFlat;

    let h = 2.15 + dome + hills;

    // Smoothly taper outer edge of the island down to the cake platter
    const rimStart = R - 1.05;
    if (r > rimStart) {
      const t = (r - rimStart) / (R - rimStart);
      const smooth = 1 - t * t * (3 - 2 * t);
      h = WORLD.BASE_Y + (h - WORLD.BASE_Y) * smooth;
    }

    return Math.max(WORLD.BASE_Y, h);
  }

  const vertCount = rows * rows;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const heights = new Float32Array(vertCount);
  const origHeights = new Float32Array(vertCount);
  const carvedAttrData = new Float32Array(vertCount);
  const insideMask = new Uint8Array(vertCount);
  let totalOrigVolume = 0;
  let remainingVolume = 0;

  for (let iz = 0; iz < rows; iz++) {
    const z = -half + iz * step;
    for (let ix = 0; ix < rows; ix++) {
      const x = -half + ix * step;
      const idx = iz * rows + ix;
      const r = Math.hypot(x, z);
      const y = computeInitialHeight(x, z);
      heights[idx] = y;
      origHeights[idx] = y;
      carvedAttrData[idx] = 0;
      const inside = r <= R + step * 0.55 ? 1 : 0;
      insideMask[idx] = inside;
      if (inside && y > WORLD.BASE_Y + 0.01) {
        totalOrigVolume += y - WORLD.BASE_Y;
      }

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      normals[idx * 3 + 1] = 1;
    }
  }
  remainingVolume = totalOrigVolume;

  const indices = [];
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const a = iz * rows + ix;
      const b = a + 1;
      const c = (iz + 1) * rows + ix;
      const d = c + 1;
      if (insideMask[a] && insideMask[b] && insideMask[c]) {
        indices.push(a, c, b);
      }
      if (insideMask[b] && insideMask[c] && insideMask[d]) {
        indices.push(b, c, d);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  const normAttr = new THREE.BufferAttribute(normals, 3);
  normAttr.setUsage(THREE.DynamicDrawUsage);
  const carvedAttr = new THREE.BufferAttribute(carvedAttrData, 1);
  carvedAttr.setUsage(THREE.DynamicDrawUsage);

  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('normal', normAttr);
  geometry.setAttribute('aCarved', carvedAttr);
  geometry.setIndex(indices);

  function recomputeNormalsRegion(minX, maxX, minZ, maxZ) {
    const ix0 = Math.max(0, minX);
    const ix1 = Math.min(N, maxX);
    const iz0 = Math.max(0, minZ);
    const iz1 = Math.min(N, maxZ);

    for (let iz = iz0; iz <= iz1; iz++) {
      for (let ix = ix0; ix <= ix1; ix++) {
        const idx = iz * rows + ix;
        const hL = heights[iz * rows + Math.max(0, ix - 1)];
        const hR = heights[iz * rows + Math.min(N, ix + 1)];
        const hD = heights[Math.max(0, iz - 1) * rows + ix];
        const hU = heights[Math.min(N, iz + 1) * rows + ix];

        const nx = (hL - hR) / (2 * step);
        const ny = 1.0;
        const nz = (hD - hU) / (2 * step);
        const invLen = 1 / Math.hypot(nx, ny, nz);

        normals[idx * 3] = nx * invLen;
        normals[idx * 3 + 1] = ny * invLen;
        normals[idx * 3 + 2] = nz * invLen;
      }
    }
  }

  recomputeNormalsRegion(0, N, 0, N);
  normAttr.needsUpdate = true;
  geometry.computeBoundingSphere();

  // Custom MeshStandardMaterial with procedural city surface + multi-layer cake interior
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.02,
  });

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aCarved;
        varying vec3 vCakeWorldPos;
        varying float vCakeCarved;
        varying vec3 vCakeNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vCakeWorldPos = transformed;
        vCakeCarved = aCarved;
        vCakeNormal = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vCakeWorldPos;
        varying float vCakeCarved;
        varying vec3 vCakeNormal;

        float cpHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float cpNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = cpHash(i);
          float b = cpHash(i + vec2(1.0, 0.0));
          float c = cpHash(i + vec2(0.0, 1.0));
          float d = cpHash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float cpPores(vec3 p) {
          float n1 = cpNoise(p.xz * 10.0 + p.y * 14.0);
          float n2 = cpNoise(p.xy * 18.0 + p.z * 11.0);
          float pore = smoothstep(0.66, 0.84, n1 * 0.55 + n2 * 0.45);
          return pore;
        }

        vec3 cpLinear(vec3 srgb) {
          return pow(max(srgb, vec3(0.0)), vec3(2.2));
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 wp = vCakeWorldPos;
        float ax = abs(wp.x);
        float az = abs(wp.z);
        float distR = length(wp.xz);

        // --- 1. Stylized WINTER city exterior surface ---
        float snowN = cpNoise(wp.xz * 1.5) * 0.55 + cpNoise(wp.xz * 5.8) * 0.45;
        float sparkle = smoothstep(0.84, 0.96, cpNoise(wp.xz * 26.0));
        vec3 turfCol = mix(vec3(0.84, 0.92, 0.98), vec3(0.97, 0.99, 1.0), snowN) + sparkle * 0.08;

        // Frosty snowy concrete sidewalks
        bool onRoad = (ax < 2.05 || az < 2.05) && distR < 17.8;
        bool onSidewalk = !onRoad && (ax < 2.95 || az < 2.95) && distR < 18.1;
        vec3 surfCol = turfCol;
        float surfRough = 0.85;

        if (onSidewalk) {
          float tileX = abs(fract(wp.x * 0.85) - 0.5);
          float tileZ = abs(fract(wp.z * 0.85) - 0.5);
          float grout = smoothstep(0.45, 0.49, max(tileX, tileZ));
          float frost = cpNoise(wp.xz * 6.0) * 0.14;
          surfCol = vec3(0.76, 0.83, 0.90) - grout * 0.12 + frost;
          float curb = smoothstep(2.14, 2.05, min(ax, az));
          surfCol = mix(surfCol, vec3(0.62, 0.70, 0.78), curb * 0.5);
          surfRough = 0.78;
        } else if (onRoad) {
          float aspGrain = cpNoise(wp.xz * 14.0) * 0.08;
          float roadSnow = smoothstep(0.62, 0.88, cpNoise(wp.xz * 1.8)) * 0.28;
          surfCol = mix(vec3(0.26, 0.30, 0.36) + aspGrain, vec3(0.86, 0.92, 0.98), roadSnow);
          surfRough = 0.72;

          // Yellow dashed centerlines
          bool dashX = (az < 0.075 && ax > 3.15 && fract(wp.x * 0.42) < 0.55);
          bool dashZ = (ax < 0.075 && az > 3.15 && fract(wp.z * 0.42) < 0.55);
          if (dashX || dashZ) {
            surfCol = vec3(0.95, 0.84, 0.42);
          }

          // White crosswalk stripes around intersection
          bool crossX = (ax > 2.25 && ax < 3.0 && az < 1.85 && fract(wp.z * 2.1) < 0.52);
          bool crossZ = (az > 2.25 && az < 3.0 && ax < 1.85 && fract(wp.x * 2.1) < 0.52);
          if (crossX || crossZ) {
            surfCol = vec3(0.94, 0.97, 1.0);
          }
        }

        // Snowy icy cliff rim
        float rimDirt = smoothstep(18.3, 19.3, distR);
        surfCol = mix(surfCol, vec3(0.75, 0.86, 0.95), rimDirt * 0.65);

        // --- 2. Multi-layered realistic cake interior ---
        float wave = sin(wp.x * 1.45) * 0.032 + cos(wp.z * 1.55) * 0.032 + sin((wp.x - wp.z) * 2.6) * 0.016;
        float ly = wp.y + wave;
        float pores = cpPores(wp);
        float fineN = cpNoise(wp.xz * 9.0 + wp.y * 6.0);

        vec3 cakeCol = vec3(0.89, 0.67, 0.35);
        float cakeRough = 0.92;

        if (ly < 0.34) {
          // Dense chocolate biscuit base
          cakeCol = vec3(0.28, 0.14, 0.08) * (0.90 + fineN * 0.20) - pores * 0.07;
          cakeRough = 0.93;
        } else if (ly < 0.58) {
          // Salted caramel cream
          cakeCol = vec3(0.85, 0.58, 0.27) * (0.95 + fineN * 0.10);
          cakeRough = 0.45;
        } else if (ly < 1.08) {
          // Moist chocolate sponge
          cakeCol = vec3(0.42, 0.22, 0.12) * (0.92 + fineN * 0.16) - pores * 0.12;
          cakeRough = 0.95;
        } else if (ly < 1.30) {
          // Ruby berry jam
          float seed = smoothstep(0.80, 0.92, cpNoise(wp.xz * 26.0 + wp.y * 22.0));
          cakeCol = vec3(0.78, 0.12, 0.26) * (0.90 + fineN * 0.20) + seed * vec3(0.18, 0.08, 0.02);
          cakeRough = 0.32;
        } else if (ly < 1.60) {
          // Fluffy vanilla buttercream
          cakeCol = vec3(0.99, 0.94, 0.83) * (0.97 + fineN * 0.06);
          cakeRough = 0.62;
        } else if (ly < 2.18) {
          // Golden vanilla sponge
          cakeCol = vec3(0.90, 0.68, 0.36) * (0.92 + fineN * 0.16) - pores * 0.14;
          cakeRough = 0.95;
        } else if (ly < 2.46) {
          // Whipped cream layer
          cakeCol = vec3(0.98, 0.92, 0.80) * (0.96 + fineN * 0.07);
          cakeRough = 0.58;
        } else {
          // Thin chocolate glaze right under the turf/asphalt
          cakeCol = vec3(0.35, 0.18, 0.10) * (0.92 + fineN * 0.14);
          cakeRough = 0.42;
        }

        // Crisp bitten rim transition from exterior city into interior cake
        float expose = smoothstep(0.035, 0.12, vCakeCarved);
        float crustBand = smoothstep(0.02, 0.06, vCakeCarved) * (1.0 - smoothstep(0.07, 0.15, vCakeCarved));
        vec3 finalSrgb = mix(surfCol, cakeCol, expose);
        finalSrgb = mix(finalSrgb, vec3(0.32, 0.17, 0.10), crustBand * 0.55);

        // Open eaten-to-bottom pixels cleanly so the real textured cake platter shows with ZERO z-fighting!
        if (wp.y < 0.012 && vCakeCarved > 0.08) discard;

        diffuseColor.rgb = cpLinear(finalSrgb);
        float cpComputedRoughness = mix(surfRough, cakeRough, expose);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = cpComputedRoughness;`
      );
  };

  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.name = 'cakeTerrain';
  scene.add(mesh);

  // Bilinear height interpolation for exact player & object support
  function getHeightAt(x, z) {
    if (Math.hypot(x, z) > R + 0.35) return WORLD.BASE_Y;
    const fx = (x + half) / step;
    const fz = (z + half) / step;
    const ix = Math.max(0, Math.min(N - 1, Math.floor(fx)));
    const iz = Math.max(0, Math.min(N - 1, Math.floor(fz)));
    const tx = THREE.MathUtils.clamp(fx - ix, 0, 1);
    const tz = THREE.MathUtils.clamp(fz - iz, 0, 1);

    const h00 = heights[iz * rows + ix];
    const h10 = heights[iz * rows + ix + 1];
    const h01 = heights[(iz + 1) * rows + ix];
    const h11 = heights[(iz + 1) * rows + ix + 1];

    const hx0 = h00 + (h10 - h00) * tx;
    const hx1 = h01 + (h11 - h01) * tx;
    return hx0 + (hx1 - hx0) * tz;
  }

  function getCarvedAt(x, z) {
    const fx = (x + half) / step;
    const fz = (z + half) / step;
    const ix = Math.max(0, Math.min(N, Math.round(fx)));
    const iz = Math.max(0, Math.min(N, Math.round(fz)));
    return carvedAttrData[iz * rows + ix];
  }

  // Organic bite carving: scoops an irregular, tooth/spoon-like crater without ever piercing BASE_Y
  function carveBite(worldX, worldZ, radius, depth) {
    const minIx = Math.max(0, Math.floor((worldX - radius * 1.25 + half) / step));
    const maxIx = Math.min(N, Math.ceil((worldX + radius * 1.25 + half) / step));
    const minIz = Math.max(0, Math.floor((worldZ - radius * 1.25 + half) / step));
    const maxIz = Math.min(N, Math.ceil((worldZ + radius * 1.25 + half) / step));

    // Random organic wobble so each bite looks natural and hand-bitten
    const phaseA = Math.random() * Math.PI * 2;
    const phaseB = Math.random() * Math.PI * 2;
    let totalRemoved = 0;
    let weightedY = 0;

    for (let iz = minIz; iz <= maxIz; iz++) {
      const vz = -half + iz * step;
      for (let ix = minIx; ix <= maxIx; ix++) {
        const vx = -half + ix * step;
        const idx = iz * rows + ix;
        if (!insideMask[idx]) continue;

        const dx = vx - worldX;
        const dz = vz - worldZ;
        const dist = Math.hypot(dx, dz);
        const ang = Math.atan2(dz, dx);
        const organicScale =
          1.0 +
          Math.sin(ang * 3 + phaseA) * 0.12 +
          Math.cos(ang * 5 + phaseB) * 0.07;
        const effR = radius * organicScale;

        if (dist >= effR) continue;

        const normD = dist / effR;
        // Smooth bowl profile with slightly crisp rim
        const scoop = Math.pow(Math.max(0, 1 - normD * normD), 0.72) * depth;
        const prevY = heights[idx];
        const nextY = Math.max(WORLD.BASE_Y, prevY - scoop);
        const delta = prevY - nextY;

        if (delta > 0.001) {
          heights[idx] = nextY;
          positions[idx * 3 + 1] = nextY;
          carvedAttrData[idx] = origHeights[idx] - nextY;
          totalRemoved += delta;
          weightedY += ((prevY + nextY) * 0.5) * delta;
        }
      }
    }

    if (totalRemoved > 0.002) {
      remainingVolume = Math.max(0, remainingVolume - totalRemoved);
      recomputeNormalsRegion(minIx - 1, maxIx + 1, minIz - 1, maxIz + 1);
      posAttr.needsUpdate = true;
      normAttr.needsUpdate = true;
      carvedAttr.needsUpdate = true;
    }

    const avgY = totalRemoved > 0 ? weightedY / totalRemoved : getHeightAt(worldX, worldZ);
    return {
      volumeRemoved: totalRemoved,
      centerY: getHeightAt(worldX, worldZ),
      avgLayerY: avgY,
      crumbColor: getCakeColorAtY(avgY),
    };
  }

  // Reverse-bite: organically rebuild the cake terrain, grass & asphalt back toward origHeights!
  function restoreBite(worldX, worldZ, radius, depth) {
    const minIx = Math.max(0, Math.floor((worldX - radius * 1.25 + half) / step));
    const maxIx = Math.min(N, Math.ceil((worldX + radius * 1.25 + half) / step));
    const minIz = Math.max(0, Math.floor((worldZ - radius * 1.25 + half) / step));
    const maxIz = Math.min(N, Math.ceil((worldZ + radius * 1.25 + half) / step));

    let totalRestored = 0;
    for (let iz = minIz; iz <= maxIz; iz++) {
      const vz = -half + iz * step;
      for (let ix = minIx; ix <= maxIx; ix++) {
        const vx = -half + ix * step;
        const idx = iz * rows + ix;
        if (!insideMask[idx]) continue;

        const dist = Math.hypot(vx - worldX, vz - worldZ);
        if (dist >= radius) continue;

        const normD = dist / radius;
        const lift = Math.pow(Math.max(0, 1 - normD * normD), 0.65) * depth;
        const prevY = heights[idx];
        const origY = origHeights[idx];
        const nextY = Math.min(origY, prevY + lift);
        const delta = nextY - prevY;

        if (delta > 0.001) {
          heights[idx] = nextY;
          positions[idx * 3 + 1] = nextY;
          carvedAttrData[idx] = Math.max(0, origY - nextY);
          totalRestored += delta;
        }
      }
    }

    if (totalRestored > 0.002) {
      remainingVolume = Math.min(totalOrigVolume, remainingVolume + totalRestored);
      recomputeNormalsRegion(minIx - 1, maxIx + 1, minIz - 1, maxIz + 1);
      posAttr.needsUpdate = true;
      normAttr.needsUpdate = true;
      carvedAttr.needsUpdate = true;
    }

    return {
      volumeRestored: totalRestored,
      centerY: getHeightAt(worldX, worldZ),
    };
  }

  function getEatenPercent() {
    if (totalOrigVolume <= 0) return 100;
    return Math.min(100, Math.max(0, ((totalOrigVolume - remainingVolume) / totalOrigVolume) * 100));
  }

  // Find the nearest remaining uneaten cake terrain spot (excluding the protected shop counter)
  function findNearestUneatenTerrain(fromX, fromZ) {
    let best = null;
    let bestDist = Infinity;
    for (let iz = 0; iz < rows; iz += 2) {
      const z = -half + iz * step;
      for (let ix = 0; ix < rows; ix += 2) {
        const x = -half + ix * step;
        const idx = iz * rows + ix;
        if (!insideMask[idx]) continue;
        const h = heights[idx];
        if (h <= WORLD.BASE_Y + 0.14) continue;
        // Skip under the non-edible shop counter
        if (Math.hypot(x - (-4.2), z - 7.4) < 1.8) continue;
        const d = Math.hypot(x - fromX, z - fromZ);
        if (d < bestDist) {
          bestDist = d;
          best = { x, y: h, z, dist: d, label: 'Остаток торта (земля)' };
        }
      }
    }
    return best;
  }

  return {
    mesh,
    foundation,
    getHeightAt,
    getCarvedAt,
    carveBite,
    restoreBite,
    computeInitialHeight,
    getEatenPercent,
    findNearestUneatenTerrain,
  };
}
