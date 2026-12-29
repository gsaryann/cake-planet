import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { WORLD, PLAYER_CONFIG } from './config.js';

export function createPhysics(terrain, city, onObjectImpact) {
  const playerState = {
    x: 0,
    y: terrain.getHeightAt(0, 9.4),
    z: 9.4,
    vy: 0,
    grounded: true,
    speedMult: 1,
    jumpMult: 1,
  };

  function jump() {
    if (playerState.grounded) {
      playerState.vy = PLAYER_CONFIG.JUMP_SPEED * playerState.jumpMult;
      playerState.grounded = false;
      return true;
    }
    return false;
  }

  function resolveObjectCollisions(nx, nz, py) {
    let rx = nx;
    let rz = nz;
    for (const obj of city.objects) {
      if (!obj.alive) continue;
      // Allow standing/jumping over low objects if feet are above them
      const objTop = obj.group.position.y + obj.height * obj.group.scale.y;
      if (py >= objTop - 0.12) continue;

      const ox = obj.group.position.x;
      const oz = obj.group.position.z;
      const minDist = obj.collider.radius * obj.group.scale.x + PLAYER_CONFIG.RADIUS;
      const dx = rx - ox;
      const dz = rz - oz;
      const dist = Math.hypot(dx, dz);

      if (dist < minDist && dist > 0.0001) {
        const push = minDist - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      }
    }
    return { x: rx, z: rz };
  }

  function getSupportSurfaceY(x, z, currentY) {
    let floorY = Math.max(WORLD.BASE_Y, terrain.getHeightAt(x, z));

    // Also allow standing on top of objects (e.g., jumping onto a car or bench)
    for (const obj of city.objects) {
      if (!obj.alive) continue;
      const ox = obj.group.position.x;
      const oz = obj.group.position.z;
      const r = obj.collider.radius * obj.group.scale.x;
      if (Math.hypot(x - ox, z - oz) < r + PLAYER_CONFIG.RADIUS * 0.5) {
        const topY = obj.group.position.y + obj.height * obj.group.scale.y;
        if (currentY >= topY - 0.35 && topY > floorY) {
          floorY = topY;
        }
      }
    }
    return floorY;
  }

  function updatePlayer(dt, inputX, inputZ, yaw) {
    const len = Math.hypot(inputX, inputZ);
    if (len > 0.05) {
      const mx = inputX / Math.max(1, len);
      const mz = inputZ / Math.max(1, len);

      const forwardX = Math.sin(yaw);
      const forwardZ = Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      const stepX = (rightX * mx + forwardX * mz) * PLAYER_CONFIG.MOVE_SPEED * playerState.speedMult * dt;
      const stepZ = (rightZ * mx + forwardZ * mz) * PLAYER_CONFIG.MOVE_SPEED * playerState.speedMult * dt;

      let nx = playerState.x + stepX;
      let nz = playerState.z + stepZ;

      // Clamp to island platter radius
      const distFromCenter = Math.hypot(nx, nz);
      const maxR = WORLD.ISLAND_RADIUS - 0.45;
      if (distFromCenter > maxR) {
        nx = (nx / distFromCenter) * maxR;
        nz = (nz / distFromCenter) * maxR;
      }

      // Resolve collisions with houses, cars, trees, hydrants, etc.
      const resolved = resolveObjectCollisions(nx, nz, playerState.y);
      nx = resolved.x;
      nz = resolved.z;

      // Prevent walking straight up sheer cliffs taller than MAX_STEP_HEIGHT unless jumping
      const nextFloor = getSupportSurfaceY(nx, nz, playerState.y);
      if (nextFloor <= playerState.y + PLAYER_CONFIG.MAX_STEP_HEIGHT) {
        playerState.x = nx;
        playerState.z = nz;
      } else {
        // Try sliding along X or Z individually
        const tryXFloor = getSupportSurfaceY(nx, playerState.z, playerState.y);
        if (tryXFloor <= playerState.y + PLAYER_CONFIG.MAX_STEP_HEIGHT) {
          playerState.x = nx;
        } else {
          const tryZFloor = getSupportSurfaceY(playerState.x, nz, playerState.y);
          if (tryZFloor <= playerState.y + PLAYER_CONFIG.MAX_STEP_HEIGHT) {
            playerState.z = nz;
          }
        }
      }
    }

    // Vertical gravity, jumping, and non-edible foundation clamping
    const floorY = getSupportSurfaceY(playerState.x, playerState.z, playerState.y);

    if (playerState.grounded) {
      if (playerState.y > floorY + 0.14) {
        // Walked off a ledge or ground was eaten beneath feet
        playerState.grounded = false;
      } else {
        playerState.y = Math.max(WORLD.BASE_Y, floorY);
        playerState.vy = 0;
      }
    }

    if (!playerState.grounded) {
      playerState.vy -= PLAYER_CONFIG.GRAVITY * dt;
      playerState.y += playerState.vy * dt;

      if (playerState.vy <= 0 && playerState.y <= floorY + 0.04) {
        playerState.y = Math.max(WORLD.BASE_Y, floorY);
        playerState.vy = 0;
        playerState.grounded = true;
      }
    }

    // Absolute safety clamp so player NEVER falls through the non-edible base
    if (playerState.y < WORLD.BASE_Y) {
      playerState.y = WORLD.BASE_Y;
      playerState.vy = 0;
      playerState.grounded = true;
    }
  }

  // Evaluate terrain support under city objects and simulate falling / tilting
  function updateCityObjects(dt) {
    for (const obj of city.objects) {
      if (!obj.alive) continue;

      const gx = obj.group.position.x;
      const gy = obj.group.position.y;
      const gz = obj.group.position.z;
      const cosY = Math.cos(obj.group.rotation.y);
      const sinY = Math.sin(obj.group.rotation.y);
      const sc = obj.group.scale.x;

      let sumY = 0;
      let minY = Infinity;
      let maxY = -Infinity;
      let tiltDirX = 0;
      let tiltDirZ = 0;

      for (const [lx, lz] of obj.supportPoints) {
        const wx = gx + (lx * cosY + lz * sinY) * sc;
        const wz = gz + (-lx * sinY + lz * cosY) * sc;
        const h = terrain.getHeightAt(wx, wz);
        sumY += h;
        if (h < minY) minY = h;
        if (h > maxY) maxY = h;
        // Points with lower terrain pull tilt toward them
        tiltDirX += (wx - gx) * (gy - h);
        tiltDirZ += (wz - gz) * (gy - h);
      }

      const avgSupportY = sumY / obj.supportPoints.length;
      const slopeDiff = maxY - minY;
      const targetFloorY = Math.max(WORLD.BASE_Y, avgSupportY - Math.min(0.18, slopeDiff * 0.25));

      // Trigger falling when support underneath is eaten away
      if (gy > targetFloorY + 0.08 || (slopeDiff > 0.42 && Math.abs(obj.tiltX) + Math.abs(obj.tiltZ) < 0.35)) {
        obj.falling = true;
      }

      if (obj.falling) {
        obj.vy -= 14.5 * dt;

        // Apply tilting torque toward the eaten void
        const tiltStrength = Math.min(2.8, slopeDiff * 1.4 + Math.max(0, gy - targetFloorY) * 0.9);
        const dirLen = Math.hypot(tiltDirX, tiltDirZ);
        if (dirLen > 0.01) {
          const nx = tiltDirX / dirLen;
          const nz = tiltDirZ / dirLen;
          obj.rotVelX += nz * tiltStrength * dt * 2.2;
          obj.rotVelZ -= nx * tiltStrength * dt * 2.2;
          obj.vx += nx * tiltStrength * dt * 0.9;
          obj.vz += nz * tiltStrength * dt * 0.9;
        }

        // Integrate position & tilt
        obj.group.position.x += obj.vx * dt;
        obj.group.position.y += obj.vy * dt;
        obj.group.position.z += obj.vz * dt;

        // Keep falling objects on the platter
        const r = Math.hypot(obj.group.position.x, obj.group.position.z);
        if (r > WORLD.ISLAND_RADIUS - 0.6) {
          obj.group.position.x = (obj.group.position.x / r) * (WORLD.ISLAND_RADIUS - 0.6);
          obj.group.position.z = (obj.group.position.z / r) * (WORLD.ISLAND_RADIUS - 0.6);
          obj.vx *= -0.3;
          obj.vz *= -0.3;
        }

        obj.tiltX = THREE.MathUtils.clamp(obj.tiltX + obj.rotVelX * dt, -1.15, 1.15);
        obj.tiltZ = THREE.MathUtils.clamp(obj.tiltZ + obj.rotVelZ * dt, -1.15, 1.15);
        obj.group.rotation.x = obj.tiltX;
        obj.group.rotation.z = obj.tiltZ;

        // Damping
        obj.vx *= Math.pow(0.25, dt);
        obj.vz *= Math.pow(0.25, dt);
        obj.rotVelX *= Math.pow(0.2, dt);
        obj.rotVelZ *= Math.pow(0.2, dt);

        // Landing on new terrain or non-edible foundation
        if (obj.group.position.y <= targetFloorY) {
          const impactSpeed = Math.abs(obj.vy);
          obj.group.position.y = Math.max(WORLD.BASE_Y, targetFloorY);

          if (impactSpeed > 1.8 && onObjectImpact) {
            onObjectImpact(obj, impactSpeed);
          }

          if (impactSpeed > 2.2) {
            obj.vy = impactSpeed * 0.16; // small cushioned cake bounce
          } else {
            obj.vy = 0;
            if (Math.abs(obj.rotVelX) < 0.08 && Math.abs(obj.rotVelZ) < 0.08 && Math.abs(obj.vx) < 0.08 && Math.abs(obj.vz) < 0.08) {
              obj.falling = false;
            }
          }
        }
      }
    }
  }

  return {
    playerState,
    jump,
    updatePlayer,
    updateCityObjects,
  };
}
