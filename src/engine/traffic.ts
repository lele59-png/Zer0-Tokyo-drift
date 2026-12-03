import * as THREE from 'three';
import { TougeTrack } from './track';
import { ProceduralTextures } from './textures';

interface TrafficCarSpec {
  style: 'sedan' | 'coupe' | 'kei' | 'van';
  bodyColor: number;
  length: number;
  width: number;
  cabinHeight: number;
}

const TRAFFIC_SPECS: TrafficCarSpec[] = [
  { style: 'sedan', bodyColor: 0xe2e8f0, length: 4.35, width: 1.74, cabinHeight: 0.52 },
  { style: 'coupe', bodyColor: 0x38bdf8, length: 4.2, width: 1.76, cabinHeight: 0.44 },
  { style: 'kei', bodyColor: 0xfef08a, length: 3.45, width: 1.54, cabinHeight: 0.62 },
  { style: 'van', bodyColor: 0x94a3b8, length: 4.55, width: 1.8, cabinHeight: 0.78 },
  { style: 'sedan', bodyColor: 0xf43f5e, length: 4.35, width: 1.74, cabinHeight: 0.52 },
  { style: 'sedan', bodyColor: 0x1e293b, length: 4.4, width: 1.76, cabinHeight: 0.52 },
  { style: 'coupe', bodyColor: 0xf59e0b, length: 4.2, width: 1.76, cabinHeight: 0.44 },
  { style: 'kei', bodyColor: 0x34d399, length: 3.45, width: 1.54, cabinHeight: 0.62 },
  { style: 'van', bodyColor: 0xf8fafc, length: 4.55, width: 1.8, cabinHeight: 0.78 },
  { style: 'sedan', bodyColor: 0x6366f1, length: 4.35, width: 1.74, cabinHeight: 0.52 },
];

const HIGHWAY_LANES = [-10.4, -3.55, 3.55, 10.4] as const;
const LANE_BASE_SPEEDS = [16.5, 22.5, 25.0, 29.5] as const; // m/s (~59 to 106 km/h)

interface TrafficUnit {
  root: THREE.Group;
  tailLightMeshes: THREE.Mesh[];
  isBraking: boolean;
  wheelMeshes: THREE.Mesh[];
  laneIdx: number;
  laneOffset: number;
  targetLaneOffset: number;
  distance: number;
  speed: number;
  baseSpeed: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  halfLen: number;
  halfWidth: number;
  nearMissCooldown: number;
  laneSwitchCooldown: number;
  wheelSpin: number;
}

export interface TrafficInteractionResult {
  collided: boolean;
  impactSpeed: number;
  nearMissCount: number;
}

// Module-scope scratch variables (Zero GC in frame loop)
const _tFwd = new THREE.Vector3();
const _tRight = new THREE.Vector3();

export class TrafficManager {
  public readonly group = new THREE.Group();
  private readonly units: TrafficUnit[] = [];
  private readonly disposables: Array<{ dispose: () => void }> = [];
  private readonly headlightMat: THREE.MeshBasicMaterial;
  private readonly brakeIdleMat: THREE.MeshBasicMaterial;
  private readonly brakeLitMat: THREE.MeshBasicMaterial;

  constructor(track: TougeTrack, textures: ProceduralTextures) {
    const trackItem = <T extends { dispose: () => void }>(item: T): T => {
      this.disposables.push(item);
      return item;
    };

    const wheelGeo = trackItem(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 8));
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = trackItem(
      new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.82, metalness: 0.1 }),
    );
    const glassMat = trackItem(
      new THREE.MeshStandardMaterial({ color: 0x0f2136, roughness: 0.08, metalness: 0.6, envMapIntensity: 1.2 }),
    );
    const shadowGeo = trackItem(new THREE.PlaneGeometry(2.3, 4.6));
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = trackItem(
      new THREE.MeshBasicMaterial({
        map: textures.shadowMap,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );

    this.brakeIdleMat = trackItem(new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
    this.brakeLitMat = trackItem(new THREE.MeshBasicMaterial({ color: 0xff2d2d }));
    this.headlightMat = trackItem(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));

    const bodyMatByColor = new Map<number, THREE.MeshStandardMaterial>();
    const getBodyMat = (color: number): THREE.MeshStandardMaterial => {
      let mat = bodyMatByColor.get(color);
      if (!mat) {
        mat = trackItem(
          new THREE.MeshStandardMaterial({
            color,
            metalness: 0.42,
            roughness: 0.24,
            envMapIntensity: 1.15,
          }),
        );
        bodyMatByColor.set(color, mat);
      }
      return mat;
    };

    const totalLen = Math.max(100, track.totalLength);
    const startDist = (track.startIndex / Math.max(1, track.samples.length)) * totalLen;
    const count = 26;

    for (let i = 0; i < count; i++) {
      const spec = TRAFFIC_SPECS[i % TRAFFIC_SPECS.length];
      const laneIdx = i % HIGHWAY_LANES.length;
      const laneOffset = HIGHWAY_LANES[laneIdx];
      const baseSpeed = LANE_BASE_SPEEDS[laneIdx] + ((i * 7) % 5) - 2;

      const root = new THREE.Group();
      const bodyMat = getBodyMat(spec.bodyColor);
      const tailLightMeshes: THREE.Mesh[] = [];

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.y = 0.04;
      root.add(shadow);

      // Lower body
      const lowerH = spec.style === 'van' ? 0.62 : 0.52;
      const lowerGeo = trackItem(new THREE.BoxGeometry(spec.width, lowerH, spec.length));
      const lowerMesh = new THREE.Mesh(lowerGeo, bodyMat);
      lowerMesh.position.y = 0.32 + lowerH * 0.5;
      root.add(lowerMesh);

      // Cabin greenhouse
      const cabinLen =
        spec.style === 'van'
          ? spec.length * 0.78
          : spec.style === 'kei'
            ? spec.length * 0.64
            : spec.length * 0.52;
      const cabinZ = spec.style === 'van' ? -0.15 : -0.18;
      const cabinGeo = trackItem(
        new THREE.BoxGeometry(spec.width * 0.86, spec.cabinHeight, cabinLen),
      );
      const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
      cabinMesh.position.set(0, 0.32 + lowerH + spec.cabinHeight * 0.45, cabinZ);
      root.add(cabinMesh);

      // Painted roof cap
      const roofGeo = trackItem(
        new THREE.BoxGeometry(spec.width * 0.84, 0.08, cabinLen * 0.92),
      );
      const roofMesh = new THREE.Mesh(roofGeo, bodyMat);
      roofMesh.position.set(0, 0.32 + lowerH + spec.cabinHeight * 0.92, cabinZ);
      root.add(roofMesh);

      // Front headlights (+Z) & Rear tail lights (-Z)
      const lightGeo = trackItem(new THREE.BoxGeometry(0.32, 0.14, 0.06));
      for (const side of [-1, 1]) {
        const hl = new THREE.Mesh(lightGeo, this.headlightMat);
        hl.position.set(side * (spec.width * 0.33), 0.56, spec.length * 0.5 + 0.01);
        root.add(hl);

        const tl = new THREE.Mesh(lightGeo, this.brakeIdleMat);
        tl.position.set(side * (spec.width * 0.33), 0.6, -spec.length * 0.5 - 0.01);
        root.add(tl);
        tailLightMeshes.push(tl);
      }

      // 4 Wheels
      const wheelMeshes: THREE.Mesh[] = [];
      const axleZ = spec.length * 0.31;
      const axleX = spec.width * 0.46;
      for (const wz of [axleZ, -axleZ]) {
        for (const wx of [-axleX, axleX]) {
          const wheel = new THREE.Mesh(wheelGeo, wheelMat);
          wheel.position.set(wx, 0.32, wz);
          root.add(wheel);
          wheelMeshes.push(wheel);
        }
      }

      // Distribute cleanly ahead/around loop while keeping starting grid clear (>= 32m clear around start)
      let dist = (startDist + 42 + (i / count) * (totalLen - 75)) % totalLen;
      if (Math.abs(dist - startDist) < 28) {
        dist = (startDist + 45) % totalLen;
      }

      this.group.add(root);
      const unit: TrafficUnit = {
        root,
        tailLightMeshes,
        isBraking: false,
        wheelMeshes,
        laneIdx,
        laneOffset,
        targetLaneOffset: laneOffset,
        distance: dist,
        speed: baseSpeed,
        baseSpeed,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        halfLen: spec.length * 0.5,
        halfWidth: spec.width * 0.5,
        nearMissCooldown: 0,
        laneSwitchCooldown: (i % 5) * 0.9,
        wheelSpin: 0,
      };
      this.placeUnitOnTrack(unit, track);
      this.units.push(unit);
    }
  }

  public setVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  public setAtmosphere(mode: 'night' | 'sakura'): void {
    this.headlightMat.color.setHex(mode === 'night' ? 0xfef3c7 : 0xe2e8f0);
  }

  private sampleAtDistance(track: TougeTrack, dist: number) {
    const totalLen = Math.max(1, track.totalLength);
    const wrapped = ((dist % totalLen) + totalLen) % totalLen;
    const norm = wrapped / totalLen;
    const count = track.samples.length;
    const fIdx = norm * (track.isClosed ? count : count - 1);
    const i0 = Math.floor(fIdx) % count;
    const i1 = track.isClosed ? (i0 + 1) % count : Math.min(count - 1, i0 + 1);
    const frac = fIdx - Math.floor(fIdx);
    const s0 = track.samples[i0];
    const s1 = track.samples[i1];
    return { s0, s1, frac };
  }

  private placeUnitOnTrack(unit: TrafficUnit, track: TougeTrack): void {
    const { s0, s1, frac } = this.sampleAtDistance(track, unit.distance);
    const px = s0.point.x + (s1.point.x - s0.point.x) * frac;
    const py = s0.point.y + (s1.point.y - s0.point.y) * frac;
    const pz = s0.point.z + (s1.point.z - s0.point.z) * frac;
    const rx = s0.right.x + (s1.right.x - s0.right.x) * frac;
    const rz = s0.right.z + (s1.right.z - s0.right.z) * frac;
    const tx = s0.flatTangent.x + (s1.flatTangent.x - s0.flatTangent.x) * frac;
    const tz = s0.flatTangent.z + (s1.flatTangent.z - s0.flatTangent.z) * frac;

    unit.x = px + rx * unit.laneOffset;
    unit.y = py;
    unit.z = pz + rz * unit.laneOffset;
    unit.yaw = Math.atan2(tx, tz);

    unit.root.position.set(unit.x, unit.y, unit.z);
    unit.root.rotation.order = 'YXZ';
    unit.root.rotation.set(s0.slopePitch, unit.yaw, 0);
  }

  public update(
    dt: number,
    track: TougeTrack,
    isPlaying: boolean,
    playerPos?: THREE.Vector3,
  ): void {
    if (!this.group.visible || dt <= 0) return;

    const totalLen = Math.max(1, track.totalLength);
    const speedScale = isPlaying ? 1.0 : 0.45;
    const count = this.units.length;

    for (let i = 0; i < count; i++) {
      const u = this.units[i];
      if (u.nearMissCooldown > 0) u.nearMissCooldown = Math.max(0, u.nearMissCooldown - dt);
      if (u.laneSwitchCooldown > 0) {
        u.laneSwitchCooldown = Math.max(0, u.laneSwitchCooldown - dt);
      }

      // Scan cars ahead in the same lane to maintain safe spacing
      let closestGap = 999;
      let leadSpeed = u.baseSpeed;
      for (let j = 0; j < count; j++) {
        if (i === j) continue;
        const other = this.units[j];
        if (Math.abs(other.laneOffset - u.targetLaneOffset) > 2.3) continue;
        let gap = other.distance - u.distance;
        if (gap < 0) gap += totalLen;
        if (gap > 0.1 && gap < closestGap) {
          closestGap = gap;
          leadSpeed = other.speed;
        }
      }

      let targetSpeed = u.baseSpeed * speedScale;
      let braking = false;

      if (closestGap < 24) {
        // Try smooth lane change if cooldown allows and adjacent lane is clear
        if (closestGap < 18 && u.laneSwitchCooldown <= 0) {
          const candidates: number[] = [];
          if (u.laneIdx > 0) candidates.push(u.laneIdx - 1);
          if (u.laneIdx < HIGHWAY_LANES.length - 1) candidates.push(u.laneIdx + 1);
          for (const nextLaneIdx of candidates) {
            const nextOffset = HIGHWAY_LANES[nextLaneIdx];
            let laneClear = true;
            for (let j = 0; j < count; j++) {
              if (i === j) continue;
              const other = this.units[j];
              if (Math.abs(other.targetLaneOffset - nextOffset) > 2.2) continue;
              let dDiff = Math.abs(other.distance - u.distance);
              if (dDiff > totalLen * 0.5) dDiff = totalLen - dDiff;
              if (dDiff < 17) {
                laneClear = false;
                break;
              }
            }
            if (laneClear) {
              u.laneIdx = nextLaneIdx;
              u.targetLaneOffset = nextOffset;
              u.laneSwitchCooldown = 5.5;
              break;
            }
          }
        }

        if (closestGap < 11) {
          targetSpeed = Math.max(8, leadSpeed * 0.85);
          braking = true;
        } else {
          targetSpeed = Math.min(targetSpeed, leadSpeed);
          braking = targetSpeed < u.speed - 0.6;
        }
      }

      u.speed = THREE.MathUtils.damp(u.speed, targetSpeed, braking ? 6.5 : 2.8, dt);
      u.laneOffset = THREE.MathUtils.damp(u.laneOffset, u.targetLaneOffset, 3.6, dt);
      u.distance = (u.distance + u.speed * dt) % totalLen;

      if (braking !== u.isBraking) {
        u.isBraking = braking;
        const mat = braking ? this.brakeLitMat : this.brakeIdleMat;
        for (const tl of u.tailLightMeshes) {
          tl.material = mat;
        }
      }

      this.placeUnitOnTrack(u, track);

      if (playerPos) {
        const dx = u.x - playerPos.x;
        const dz = u.z - playerPos.z;
        if (dx * dx + dz * dz < 10000) {
          u.wheelSpin += (u.speed / 0.32) * dt;
          for (const w of u.wheelMeshes) {
            w.rotation.x = u.wheelSpin;
          }
        }
      } else {
        u.wheelSpin += (u.speed / 0.32) * dt;
        for (const w of u.wheelMeshes) {
          w.rotation.x = u.wheelSpin;
        }
      }
    }
  }

  public checkCollisionsAndNearMiss(
    playerPos: THREE.Vector3,
    playerVel: THREE.Vector3,
    playerYaw: number,
    isPlaying: boolean,
    isParked: boolean,
    botPos?: THREE.Vector3,
  ): TrafficInteractionResult {
    let collided = false;
    let impactSpeed = 0;
    let nearMissCount = 0;

    if (!this.group.visible) {
      return { collided: false, impactSpeed: 0, nearMissCount: 0 };
    }

    const playerSpeedKmh = playerVel.length() * 3.6;

    for (const u of this.units) {
      if (Math.abs(playerPos.y - u.y) > 2.8) continue;

      const dx = playerPos.x - u.x;
      const dz = playerPos.z - u.z;
      const distSq = dx * dx + dz * dz;

      // Project offset onto traffic car local axes for tight rectangular hull check
      _tFwd.set(Math.sin(u.yaw), 0, Math.cos(u.yaw));
      _tRight.set(Math.cos(u.yaw), 0, -Math.sin(u.yaw));
      const localFwd = dx * _tFwd.x + dz * _tFwd.z;
      const localRight = dx * _tRight.x + dz * _tRight.z;

      const playerFwdX = Math.sin(playerYaw);
      const playerFwdZ = Math.cos(playerYaw);
      const playerDotFwd = Math.abs(playerFwdX * _tFwd.x + playerFwdZ * _tFwd.z);
      const playerHalfExtentAlongTrafficFwd = playerDotFwd * 2.1 + (1 - playerDotFwd) * 0.9;
      const playerHalfExtentAlongTrafficRight = (1 - playerDotFwd) * 2.1 + playerDotFwd * 0.9;

      const limFwd = u.halfLen + playerHalfExtentAlongTrafficFwd * 0.92;
      const limRight = u.halfWidth + playerHalfExtentAlongTrafficRight * 0.92;

      const penFwd = limFwd - Math.abs(localFwd);
      const penRight = limRight - Math.abs(localRight);

      if (penFwd > 0 && penRight > 0) {
        collided = true;
        // Push out along minimum penetration axis
        let nx = 0;
        let nz = 0;
        let pen = 0;
        if (penRight < penFwd) {
          const signR = localRight >= 0 ? 1 : -1;
          nx = _tRight.x * signR;
          nz = _tRight.z * signR;
          pen = penRight;
        } else {
          const signF = localFwd >= 0 ? 1 : -1;
          nx = _tFwd.x * signF;
          nz = _tFwd.z * signF;
          pen = penFwd;
        }

        playerPos.x += nx * (pen + 0.04);
        playerPos.z += nz * (pen + 0.04);

        const trafficVx = _tFwd.x * u.speed;
        const trafficVz = _tFwd.z * u.speed;
        const relVx = playerVel.x - trafficVx;
        const relVz = playerVel.z - trafficVz;
        const relVn = relVx * nx + relVz * nz;

        if (relVn < 0) {
          impactSpeed = Math.max(impactSpeed, Math.abs(relVn));
          playerVel.x -= nx * relVn * 1.25;
          playerVel.z -= nz * relVn * 1.25;
          playerVel.multiplyScalar(0.84);
        }
        u.nearMissCooldown = 2.5;
      } else if (
        isPlaying &&
        !isParked &&
        u.nearMissCooldown <= 0 &&
        playerSpeedKmh > 58 &&
        distSq < 15.2 // within ~3.9m center distance without colliding
      ) {
        u.nearMissCooldown = 3.5;
        nearMissCount++;
      }

      // Soft separation for race Bot car too
      if (botPos && Math.abs(botPos.y - u.y) < 2.8) {
        const bdx = botPos.x - u.x;
        const bdz = botPos.z - u.z;
        const bDistSq = bdx * bdx + bdz * bdz;
        const minSep = 2.85;
        if (bDistSq > 0.001 && bDistSq < minSep * minSep) {
          const bDist = Math.sqrt(bDistSq);
          const overlap = minSep - bDist;
          botPos.x += (bdx / bDist) * overlap;
          botPos.z += (bdz / bDist) * overlap;
        }
      }
    }

    return { collided, impactSpeed, nearMissCount };
  }

  public getBotAvoidanceOffset(
    botPos: THREE.Vector3,
    botYaw: number,
  ): { steerOffset: number; speedCap: number | null } {
    if (!this.group.visible) return { steerOffset: 0, speedCap: null };
    const fwdX = Math.sin(botYaw);
    const fwdZ = Math.cos(botYaw);
    const rightX = Math.cos(botYaw);
    const rightZ = -Math.sin(botYaw);

    let closestAhead = 999;
    let avoidSteer = 0;
    let slowCap: number | null = null;

    for (const u of this.units) {
      const dx = u.x - botPos.x;
      const dz = u.z - botPos.z;
      const fwd = dx * fwdX + dz * fwdZ;
      if (fwd < -1 || fwd > 26) continue;
      const lat = dx * rightX + dz * rightZ;
      if (Math.abs(lat) < 2.8 && fwd < closestAhead) {
        closestAhead = fwd;
        // Steer left or right away from traffic car center
        avoidSteer = lat >= 0 ? -4.2 : 4.2;
        if (fwd < 10) {
          slowCap = Math.max(10, u.speed * 0.92);
        }
      }
    }
    return { steerOffset: avoidSteer, speedCap: slowCap };
  }

  public dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables.length = 0;
    this.units.length = 0;
  }
}
