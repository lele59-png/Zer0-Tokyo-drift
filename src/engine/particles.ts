import * as THREE from 'three';
import { AtmosphereMode, WeatherMode } from '../types/game';
import { ProceduralTextures } from './textures';

export interface SmokePuffParams {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  intensity: number; // 0..1
  isSprayOnly?: boolean;
}

export type TireDecalStreamId =
  | 'playerRL'
  | 'playerRR'
  | 'playerFL'
  | 'playerFR'
  | 'botRL'
  | 'botRR';

interface TireDecalStreamState {
  active: boolean;
  prevX: number;
  prevY: number;
  prevZ: number;
  prevRightX: number;
  prevRightZ: number;
  prevHalfWidth: number;
  prevAlpha: number;
  prevV: number;
  prevR: number;
  prevG: number;
  prevB: number;
}

interface SmokeParticle {
  active: boolean;
  life: number;
  maxLife: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  buoyancy: number;
  drag: number;
  startScale: number;
  endScale: number;
  roll: number;
  rollVel: number;
  peakAlpha: number;
}

interface SparkParticle {
  active: boolean;
  life: number;
  maxLife: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
}

// Module-scope reusable math objects (Zero GC in render loop)
const _qRoll = new THREE.Quaternion();
const _zAxis = new THREE.Vector3(0, 0, 1);
const _tmpColor = new THREE.Color(0xf1f5f9);
const _hotCoreColor = new THREE.Color(0xffffff);
const _ambientTintColor = new THREE.Color(0xe2e8f0);
const _decalColor = new THREE.Color(0x0b0c10);
const _sparkDir = new THREE.Vector3();
const _sparkUp = new THREE.Vector3(0, 1, 0);

const TIRE_STREAM_IDS: TireDecalStreamId[] = [
  'playerRL',
  'playerRR',
  'playerFL',
  'playerFR',
  'botRL',
  'botRR',
];

export class DriftEffectsManager {
  public readonly group = new THREE.Group();

  // 1. Pooled Billboard Drift Smoke Particles
  private readonly smokeCount = 320;
  private readonly smokeParticles: SmokeParticle[] = [];
  private readonly smokeMesh: THREE.InstancedMesh;
  private readonly smokeMat: THREE.MeshBasicMaterial;
  private readonly smokeAlphaArray: Float32Array;
  private readonly smokeAlphaAttr: THREE.InstancedBufferAttribute;
  private smokeCursor = 0;
  private activeSmokeCount = 0;
  private smokeColorDirty = false;

  // 1b. Pooled Impact Sparks (for wall / car scrape collisions)
  private readonly sparkCount = 96;
  private readonly sparkParticles: SparkParticle[] = [];
  private readonly sparkMesh: THREE.InstancedMesh;
  private sparkCursor = 0;
  private activeSparkCount = 0;

  // 2. Decal-Based Continuous Road-Conforming Tire Mark System
  private readonly maxDecalSegments = 1400;
  private readonly decalGeo: THREE.BufferGeometry;
  private readonly decalMesh: THREE.Mesh;
  private readonly decalMat: THREE.MeshBasicMaterial;
  private readonly decalPosArray: Float32Array;
  private readonly decalUvArray: Float32Array;
  private readonly decalColorArray: Float32Array;
  private readonly decalAlphaArray: Float32Array;
  private readonly decalPosAttr: THREE.BufferAttribute;
  private readonly decalUvAttr: THREE.BufferAttribute;
  private readonly decalColorAttr: THREE.BufferAttribute;
  private readonly decalAlphaAttr: THREE.BufferAttribute;
  private decalCursor = 0;
  private decalTotalWritten = 0;
  private decalBuffersDirty = false;
  private readonly tireStreams = new Map<TireDecalStreamId, TireDecalStreamState>();

  private weather: WeatherMode = 'clear';
  private atmosphere: AtmosphereMode = 'night';
  private smokeEnabled = true;
  private smokeIntensityScale = 1.0;

  private readonly dummy = new THREE.Object3D();
  private readonly hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(textures: ProceduralTextures) {
    // --- Smoke Particle Pool ---
    const smokeGeo = new THREE.PlaneGeometry(1.0, 1.0);
    this.smokeAlphaArray = new Float32Array(this.smokeCount);
    this.smokeAlphaAttr = new THREE.InstancedBufferAttribute(this.smokeAlphaArray, 1);
    this.smokeAlphaAttr.setUsage(THREE.DynamicDrawUsage);
    smokeGeo.setAttribute('aAlpha', this.smokeAlphaAttr);

    const smokeMat = new THREE.MeshBasicMaterial({
      map: textures.smokeMap,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      color: 0xffffff,
    });
    smokeMat.customProgramCacheKey = () => 'drift-smoke-instanced-alpha-v1';
    smokeMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float aAlpha;\nvarying float vInstanceAlpha;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvInstanceAlpha = aAlpha;',
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying float vInstanceAlpha;',
        )
        .replace(
          '#include <alphamap_fragment>',
          '#include <alphamap_fragment>\ndiffuseColor.a *= vInstanceAlpha;',
        );
    };
    this.smokeMat = smokeMat;
    this.disposables.push(smokeGeo, smokeMat);

    this.smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, this.smokeCount);
    this.smokeMesh.frustumCulled = false;
    this.smokeMesh.renderOrder = 4;

    for (let i = 0; i < this.smokeCount; i++) {
      this.smokeParticles.push({
        active: false,
        life: 0,
        maxLife: 1,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        buoyancy: 0.7,
        drag: 2.2,
        startScale: 0.5,
        endScale: 2.2,
        roll: 0,
        rollVel: 0,
        peakAlpha: 0,
      });
      this.smokeMesh.setMatrixAt(i, this.hiddenMatrix);
      this.smokeMesh.setColorAt(i, _ambientTintColor);
      this.smokeAlphaArray[i] = 0;
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    if (this.smokeMesh.instanceColor) {
      this.smokeMesh.instanceColor.needsUpdate = true;
    }
    this.smokeAlphaAttr.needsUpdate = true;
    this.group.add(this.smokeMesh);

    // --- Decal-Based Tire Mark Ring-Buffer Mesh ---
    const vertCount = this.maxDecalSegments * 4;
    const indexCount = this.maxDecalSegments * 6;
    this.decalPosArray = new Float32Array(vertCount * 3);
    this.decalUvArray = new Float32Array(vertCount * 2);
    this.decalColorArray = new Float32Array(vertCount * 3);
    this.decalAlphaArray = new Float32Array(vertCount);

    const indices = new Uint16Array(indexCount);
    for (let s = 0; s < this.maxDecalSegments; s++) {
      const v = s * 4;
      const i = s * 6;
      indices[i] = v;
      indices[i + 1] = v + 2;
      indices[i + 2] = v + 1;
      indices[i + 3] = v + 1;
      indices[i + 4] = v + 2;
      indices[i + 5] = v + 3;
    }

    this.decalGeo = new THREE.BufferGeometry();
    this.decalPosAttr = new THREE.BufferAttribute(this.decalPosArray, 3);
    this.decalPosAttr.setUsage(THREE.DynamicDrawUsage);
    this.decalUvAttr = new THREE.BufferAttribute(this.decalUvArray, 2);
    this.decalUvAttr.setUsage(THREE.DynamicDrawUsage);
    this.decalColorAttr = new THREE.BufferAttribute(this.decalColorArray, 3);
    this.decalColorAttr.setUsage(THREE.DynamicDrawUsage);
    this.decalAlphaAttr = new THREE.BufferAttribute(this.decalAlphaArray, 1);
    this.decalAlphaAttr.setUsage(THREE.DynamicDrawUsage);

    this.decalGeo.setAttribute('position', this.decalPosAttr);
    this.decalGeo.setAttribute('uv', this.decalUvAttr);
    this.decalGeo.setAttribute('color', this.decalColorAttr);
    this.decalGeo.setAttribute('aAlpha', this.decalAlphaAttr);
    this.decalGeo.setIndex(new THREE.BufferAttribute(indices, 1));

    const decalMat = new THREE.MeshBasicMaterial({
      map: textures.tireMarkMap,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    decalMat.customProgramCacheKey = () => 'tire-mark-decal-alpha-v1';
    decalMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float aAlpha;\nvarying float vDecalAlpha;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvDecalAlpha = aAlpha;',
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying float vDecalAlpha;',
        )
        .replace(
          '#include <alphamap_fragment>',
          '#include <alphamap_fragment>\ndiffuseColor.a *= vDecalAlpha;',
        );
    };
    this.decalMat = decalMat;
    this.disposables.push(this.decalGeo, decalMat);

    this.decalMesh = new THREE.Mesh(this.decalGeo, decalMat);
    this.decalMesh.frustumCulled = false;
    this.decalMesh.renderOrder = 2;
    this.group.add(this.decalMesh);

    for (const id of TIRE_STREAM_IDS) {
      this.tireStreams.set(id, {
        active: false,
        prevX: 0,
        prevY: 0,
        prevZ: 0,
        prevRightX: 1,
        prevRightZ: 0,
        prevHalfWidth: 0.16,
        prevAlpha: 0,
        prevV: 0,
        prevR: 0.04,
        prevG: 0.04,
        prevB: 0.06,
      });
    }

    // --- Impact Spark Particle Pool ---
    const sparkGeo = new THREE.BoxGeometry(0.036, 0.28, 0.036);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.disposables.push(sparkGeo, sparkMat);

    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, this.sparkCount);
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.renderOrder = 5;
    for (let i = 0; i < this.sparkCount; i++) {
      this.sparkParticles.push({
        active: false,
        life: 0,
        maxLife: 0.35,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
      });
      this.sparkMesh.setMatrixAt(i, this.hiddenMatrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.sparkMesh);
  }

  private getDecalStyle(intensity: number): {
    alpha: number;
    r: number;
    g: number;
    b: number;
    halfWidth: number;
  } {
    const clamped = THREE.MathUtils.clamp(intensity, 0.05, 1.0);
    let maxAlpha = 0.78;
    if (this.weather === 'rain') {
      _decalColor.setHex(0x060a12);
      maxAlpha = 0.36;
    } else if (this.weather === 'snow') {
      _decalColor.setHex(0x273549);
      maxAlpha = 0.56;
    } else if (this.weather === 'fog') {
      _decalColor.setHex(0x090c12);
      maxAlpha = 0.64;
    } else {
      _decalColor.setHex(0x090a0e);
      maxAlpha = 0.78;
    }

    return {
      alpha: THREE.MathUtils.clamp(maxAlpha * (0.28 + clamped * 0.72), 0.12, 0.82),
      r: _decalColor.r,
      g: _decalColor.g,
      b: _decalColor.b,
      halfWidth: 0.145 + clamped * 0.055,
    };
  }

  private writeDecalQuad(
    x0: number,
    y0: number,
    z0: number,
    rx0: number,
    rz0: number,
    hw0: number,
    v0: number,
    a0: number,
    r0: number,
    g0: number,
    b0: number,
    x1: number,
    y1: number,
    z1: number,
    rx1: number,
    rz1: number,
    hw1: number,
    v1: number,
    a1: number,
    r1: number,
    g1: number,
    b1: number,
  ): void {
    const seg = this.decalCursor;
    this.decalCursor = (this.decalCursor + 1) % this.maxDecalSegments;
    this.decalTotalWritten++;

    const vBase = seg * 4;
    const pOff = vBase * 3;
    const uvOff = vBase * 2;

    // 0: prev left
    this.decalPosArray[pOff] = x0 - rx0 * hw0;
    this.decalPosArray[pOff + 1] = y0;
    this.decalPosArray[pOff + 2] = z0 - rz0 * hw0;
    // 1: prev right
    this.decalPosArray[pOff + 3] = x0 + rx0 * hw0;
    this.decalPosArray[pOff + 4] = y0;
    this.decalPosArray[pOff + 5] = z0 + rz0 * hw0;
    // 2: curr left
    this.decalPosArray[pOff + 6] = x1 - rx1 * hw1;
    this.decalPosArray[pOff + 7] = y1;
    this.decalPosArray[pOff + 8] = z1 - rz1 * hw1;
    // 3: curr right
    this.decalPosArray[pOff + 9] = x1 + rx1 * hw1;
    this.decalPosArray[pOff + 10] = y1;
    this.decalPosArray[pOff + 11] = z1 + rz1 * hw1;

    this.decalUvArray[uvOff] = 0;
    this.decalUvArray[uvOff + 1] = v0;
    this.decalUvArray[uvOff + 2] = 1;
    this.decalUvArray[uvOff + 3] = v0;
    this.decalUvArray[uvOff + 4] = 0;
    this.decalUvArray[uvOff + 5] = v1;
    this.decalUvArray[uvOff + 6] = 1;
    this.decalUvArray[uvOff + 7] = v1;

    this.decalColorArray[pOff] = r0;
    this.decalColorArray[pOff + 1] = g0;
    this.decalColorArray[pOff + 2] = b0;
    this.decalColorArray[pOff + 3] = r0;
    this.decalColorArray[pOff + 4] = g0;
    this.decalColorArray[pOff + 5] = b0;
    this.decalColorArray[pOff + 6] = r1;
    this.decalColorArray[pOff + 7] = g1;
    this.decalColorArray[pOff + 8] = b1;
    this.decalColorArray[pOff + 9] = r1;
    this.decalColorArray[pOff + 10] = g1;
    this.decalColorArray[pOff + 11] = b1;

    this.decalAlphaArray[vBase] = a0;
    this.decalAlphaArray[vBase + 1] = a0;
    this.decalAlphaArray[vBase + 2] = a1;
    this.decalAlphaArray[vBase + 3] = a1;

    // Gently fade out the oldest ring-buffer tail once capacity wraps
    if (this.decalTotalWritten >= this.maxDecalSegments) {
      const fadeSpan = 36;
      for (let f = 0; f < fadeSpan; f++) {
        const oldSeg = (this.decalCursor + f) % this.maxDecalSegments;
        const oldBase = oldSeg * 4;
        const fadeFactor = f / fadeSpan;
        this.decalAlphaArray[oldBase] *= fadeFactor;
        this.decalAlphaArray[oldBase + 1] *= fadeFactor;
        this.decalAlphaArray[oldBase + 2] *= fadeFactor;
        this.decalAlphaArray[oldBase + 3] *= fadeFactor;
      }
    }

    this.decalBuffersDirty = true;
  }

  public updateTireDecal(
    streamId: TireDecalStreamId,
    x: number,
    surfaceY: number,
    z: number,
    travelYaw: number,
    intensity: number,
    isSlipping: boolean,
    minStepDist = 0.42,
  ): void {
    const stream = this.tireStreams.get(streamId);
    if (!stream) return;

    const decalY = surfaceY + 0.048;
    const rightX = Math.cos(travelYaw);
    const rightZ = -Math.sin(travelYaw);

    if (!isSlipping) {
      if (stream.active) {
        const dx = x - stream.prevX;
        const dz = z - stream.prevZ;
        const dist = Math.hypot(dx, dz);
        if (dist >= 0.1 && dist <= 4.2) {
          const nextV = stream.prevV + dist * 0.62;
          this.writeDecalQuad(
            stream.prevX,
            stream.prevY,
            stream.prevZ,
            stream.prevRightX,
            stream.prevRightZ,
            stream.prevHalfWidth,
            stream.prevV,
            stream.prevAlpha,
            stream.prevR,
            stream.prevG,
            stream.prevB,
            x,
            decalY,
            z,
            rightX,
            rightZ,
            stream.prevHalfWidth,
            nextV,
            0,
            stream.prevR,
            stream.prevG,
            stream.prevB,
          );
        }
        stream.active = false;
      }
      return;
    }

    const style = this.getDecalStyle(intensity);

    if (!stream.active) {
      stream.active = true;
      stream.prevX = x;
      stream.prevY = decalY;
      stream.prevZ = z;
      stream.prevRightX = rightX;
      stream.prevRightZ = rightZ;
      stream.prevHalfWidth = style.halfWidth;
      stream.prevAlpha = 0; // smooth fade-in from zero at contact start
      stream.prevV = 0;
      stream.prevR = style.r;
      stream.prevG = style.g;
      stream.prevB = style.b;
      return;
    }

    const dx = x - stream.prevX;
    const dz = z - stream.prevZ;
    const dist = Math.hypot(dx, dz);

    // Guard against resets/teleports stretching a line across the track
    if (dist > 4.2) {
      stream.prevX = x;
      stream.prevY = decalY;
      stream.prevZ = z;
      stream.prevRightX = rightX;
      stream.prevRightZ = rightZ;
      stream.prevHalfWidth = style.halfWidth;
      stream.prevAlpha = 0;
      stream.prevV = 0;
      stream.prevR = style.r;
      stream.prevG = style.g;
      stream.prevB = style.b;
      return;
    }

    if (dist < minStepDist) return;

    const nextV = stream.prevV + dist * 0.62;
    this.writeDecalQuad(
      stream.prevX,
      stream.prevY,
      stream.prevZ,
      stream.prevRightX,
      stream.prevRightZ,
      stream.prevHalfWidth,
      stream.prevV,
      stream.prevAlpha,
      stream.prevR,
      stream.prevG,
      stream.prevB,
      x,
      decalY,
      z,
      rightX,
      rightZ,
      style.halfWidth,
      nextV,
      style.alpha,
      style.r,
      style.g,
      style.b,
    );

    stream.prevX = x;
    stream.prevY = decalY;
    stream.prevZ = z;
    stream.prevRightX = rightX;
    stream.prevRightZ = rightZ;
    stream.prevHalfWidth = style.halfWidth;
    stream.prevAlpha = style.alpha;
    stream.prevV = nextV;
    stream.prevR = style.r;
    stream.prevG = style.g;
    stream.prevB = style.b;
  }

  public endAllTireStreams(): void {
    for (const stream of this.tireStreams.values()) {
      stream.active = false;
    }
  }

  public spawnSkidMark(
    x: number,
    y: number,
    z: number,
    travelYaw: number,
    slopePitch: number,
    intensity: number,
  ): void {
    const fwdX = Math.sin(travelYaw);
    const fwdZ = Math.cos(travelYaw);
    const rightX = Math.cos(travelYaw);
    const rightZ = -Math.sin(travelYaw);
    const halfLen = 0.55 + intensity * 0.25;
    const dy = Math.sin(-slopePitch) * halfLen;
    const style = this.getDecalStyle(intensity);

    this.writeDecalQuad(
      x - fwdX * halfLen,
      y + 0.034 - dy,
      z - fwdZ * halfLen,
      rightX,
      rightZ,
      style.halfWidth,
      0,
      style.alpha * 0.7,
      style.r,
      style.g,
      style.b,
      x + fwdX * halfLen,
      y + 0.034 + dy,
      z + fwdZ * halfLen,
      rightX,
      rightZ,
      style.halfWidth,
      1,
      style.alpha * 0.7,
      style.r,
      style.g,
      style.b,
    );
  }

  public spawnSmokePuff(params: SmokePuffParams): void {
    if (!this.smokeEnabled || this.smokeIntensityScale <= 0.01) return;
    const idx = this.smokeCursor;
    const p = this.smokeParticles[idx];
    this.smokeCursor = (this.smokeCursor + 1) % this.smokeCount;

    const clampedInt = THREE.MathUtils.clamp(params.intensity, 0.08, 1.0);
    const scaleFactor = 0.5 + this.smokeIntensityScale * 0.5;
    const isRain = this.weather === 'rain';
    const isSnow = this.weather === 'snow';
    const isFog = this.weather === 'fog';
    const isSpray = Boolean(params.isSprayOnly) || isRain;

    if (!p.active) {
      this.activeSmokeCount++;
    }
    p.active = true;
    p.life = 0;
    p.maxLife = isSpray
      ? (0.55 + Math.random() * 0.38) * (0.75 + this.smokeIntensityScale * 0.25)
      : (0.92 + clampedInt * 0.58 + Math.random() * 0.32) * (0.7 + this.smokeIntensityScale * 0.3);

    p.pos.set(
      params.x + (Math.random() - 0.5) * 0.18,
      params.y + 0.08 + Math.random() * 0.08,
      params.z + (Math.random() - 0.5) * 0.18,
    );
    p.vel.set(
      params.vx + (Math.random() - 0.5) * 1.15,
      params.vy + (0.35 + Math.random() * 0.75) * (0.5 + clampedInt * 0.7),
      params.vz + (Math.random() - 0.5) * 1.15,
    );

    p.buoyancy = isRain ? 0.22 : isSnow ? 0.35 : 0.78 + clampedInt * 0.45;
    p.drag = isRain ? 2.6 : 1.95;
    p.startScale = (0.44 + clampedInt * 0.32 + Math.random() * 0.12) * (0.8 + this.smokeIntensityScale * 0.2);
    const fullEndScale = isSpray
      ? p.startScale + 1.15 + clampedInt * 0.9
      : p.startScale + 1.65 + clampedInt * 1.75 + Math.random() * 0.55;
    p.endScale = THREE.MathUtils.lerp(p.startScale + 0.7, fullEndScale, scaleFactor);
    p.roll = Math.random() * Math.PI * 2;
    p.rollVel = (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 1.15);

    const baseAlpha = isRain
      ? 0.34
      : isSnow
        ? 0.52
        : isFog
          ? 0.44
          : 0.58;
    p.peakAlpha =
      THREE.MathUtils.clamp(
        baseAlpha * (0.38 + clampedInt * 0.68) * (0.88 + Math.random() * 0.22),
        0.14,
        0.72,
      ) * scaleFactor;

    if (isRain) {
      _tmpColor.setHex(0xcbd5e1);
    } else if (isSnow) {
      _tmpColor.setHex(0xf8fafc);
    } else if (isFog) {
      _tmpColor.setHex(0xd8e2ed);
    } else if (this.atmosphere === 'sakura') {
      _tmpColor.setHex(0xf5ebe6).lerp(_hotCoreColor, clampedInt * 0.45);
    } else {
      _tmpColor.setHex(0xdbe6f2).lerp(_hotCoreColor, clampedInt * 0.5);
    }
    this.smokeMesh.setColorAt(idx, _tmpColor);
    this.smokeColorDirty = true;
  }

  public spawnDriftTrail(
    x: number,
    y: number,
    z: number,
    travelYaw: number,
    slopePitch: number,
    intensity: number,
    spawnSmoke = true,
  ): void {
    this.spawnSkidMark(x, y, z, travelYaw, slopePitch, intensity);
    if (!spawnSmoke) return;

    this.spawnSmokePuff({
      x,
      y: y + 0.14,
      z,
      vx: -Math.sin(travelYaw) * (1.2 + intensity * 1.8),
      vy: 0.9 + intensity * 1.0,
      vz: -Math.cos(travelYaw) * (1.2 + intensity * 1.8),
      intensity,
    });
  }

  public spawnSparks(
    x: number,
    y: number,
    z: number,
    nx: number,
    nz: number,
    count = 14,
  ): void {
    const n = Math.min(24, Math.max(1, count));
    for (let i = 0; i < n; i++) {
      const idx = this.sparkCursor;
      this.sparkCursor = (this.sparkCursor + 1) % this.sparkCount;
      const sp = this.sparkParticles[idx];
      if (!sp.active) {
        this.activeSparkCount++;
      }
      sp.active = true;
      sp.life = 0;
      sp.maxLife = 0.22 + Math.random() * 0.28;
      sp.pos.set(
        x + (Math.random() - 0.5) * 0.35,
        y + 0.35 + Math.random() * 0.35,
        z + (Math.random() - 0.5) * 0.35,
      );
      const spread = (Math.random() - 0.5) * 7.5;
      const spd = 4.5 + Math.random() * 9.5;
      sp.vel.set(
        nx * spd - nz * spread,
        2.2 + Math.random() * 5.2,
        nz * spd + nx * spread,
      );
    }
  }

  public update(dt: number, cameraQuaternion: THREE.Quaternion): void {
    if (this.decalBuffersDirty) {
      this.decalPosAttr.needsUpdate = true;
      this.decalUvAttr.needsUpdate = true;
      this.decalColorAttr.needsUpdate = true;
      this.decalAlphaAttr.needsUpdate = true;
      this.decalBuffersDirty = false;
    }

    if (this.smokeColorDirty && this.smokeMesh.instanceColor) {
      this.smokeMesh.instanceColor.needsUpdate = true;
      this.smokeColorDirty = false;
    }

    if (this.activeSmokeCount > 0) {
      let matrixDirty = false;
      let alphaDirty = false;

      for (let i = 0; i < this.smokeCount; i++) {
        const p = this.smokeParticles[i];
        if (!p.active) continue;

        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          this.activeSmokeCount = Math.max(0, this.activeSmokeCount - 1);
          this.smokeMesh.setMatrixAt(i, this.hiddenMatrix);
          this.smokeAlphaArray[i] = 0;
          matrixDirty = true;
          alphaDirty = true;
          continue;
        }

        const t = p.life / p.maxLife;
        p.vel.y += p.buoyancy * dt;
        const damp = Math.max(0, 1 - p.drag * dt);
        p.vel.x *= damp;
        p.vel.z *= damp;
        p.vel.y *= Math.max(0, 1 - p.drag * 0.55 * dt);

        p.pos.addScaledVector(p.vel, dt);
        p.roll += p.rollVel * dt;

        const fadeIn = Math.min(1, t / 0.12);
        const fadeOutT = Math.max(0, (t - 0.12) / 0.88);
        const fadeOut = Math.pow(1 - fadeOutT, 1.55);
        const alpha = p.peakAlpha * fadeIn * fadeOut;

        const grow = 1 - (1 - t) * (1 - t);
        const scale = THREE.MathUtils.lerp(p.startScale, p.endScale, grow);

        _qRoll.setFromAxisAngle(_zAxis, p.roll);
        this.dummy.position.copy(p.pos);
        this.dummy.quaternion.copy(cameraQuaternion).multiply(_qRoll);
        this.dummy.scale.setScalar(Math.max(0.02, scale));
        this.dummy.updateMatrix();

        this.smokeMesh.setMatrixAt(i, this.dummy.matrix);
        this.smokeAlphaArray[i] = alpha;
        matrixDirty = true;
        alphaDirty = true;
      }

      if (matrixDirty) {
        this.smokeMesh.instanceMatrix.needsUpdate = true;
      }
      if (alphaDirty) {
        this.smokeAlphaAttr.needsUpdate = true;
      }
    }

    if (this.activeSparkCount > 0) {
      let sparkDirty = false;
      for (let i = 0; i < this.sparkCount; i++) {
        const sp = this.sparkParticles[i];
        if (!sp.active) continue;
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sp.active = false;
          this.activeSparkCount = Math.max(0, this.activeSparkCount - 1);
          this.sparkMesh.setMatrixAt(i, this.hiddenMatrix);
          sparkDirty = true;
          continue;
        }
        sp.vel.y -= 15.5 * dt;
        sp.pos.addScaledVector(sp.vel, dt);
        const remain = 1 - sp.life / sp.maxLife;
        const lenSq = sp.vel.lengthSq();
        if (lenSq > 0.001) {
          _sparkDir.copy(sp.vel).normalize();
          this.dummy.quaternion.setFromUnitVectors(_sparkUp, _sparkDir);
        } else {
          this.dummy.quaternion.identity();
        }
        this.dummy.position.copy(sp.pos);
        this.dummy.scale.set(remain, Math.max(0.25, remain * 1.35), remain);
        this.dummy.updateMatrix();
        this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
        sparkDirty = true;
      }
      if (sparkDirty) {
        this.sparkMesh.instanceMatrix.needsUpdate = true;
      }
    }
  }

  public setAtmosphere(atmosphere: AtmosphereMode): void {
    this.atmosphere = atmosphere;
  }

  public setWeather(weather: WeatherMode): void {
    this.weather = weather;
  }

  public setSmokeEnabled(enabled: boolean): void {
    if (this.smokeEnabled === enabled) return;
    this.smokeEnabled = enabled;
    this.smokeMesh.visible = enabled && this.smokeIntensityScale > 0.01;
    if (!this.smokeMesh.visible) {
      this.clearSmoke();
    }
  }

  public setSmokeIntensity(intensity: number): void {
    const clamped = THREE.MathUtils.clamp(intensity, 0, 1);
    this.smokeIntensityScale = clamped;
    const shouldShow = this.smokeEnabled && clamped > 0.01;
    this.smokeMesh.visible = shouldShow;
    if (!shouldShow) {
      this.clearSmoke();
    }
  }

  public clearSmoke(): void {
    this.activeSmokeCount = 0;
    this.activeSparkCount = 0;
    this.smokeColorDirty = false;
    for (let i = 0; i < this.smokeCount; i++) {
      this.smokeParticles[i].active = false;
      this.smokeMesh.setMatrixAt(i, this.hiddenMatrix);
      this.smokeAlphaArray[i] = 0;
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    this.smokeAlphaAttr.needsUpdate = true;
    for (let i = 0; i < this.sparkCount; i++) {
      this.sparkParticles[i].active = false;
      this.sparkMesh.setMatrixAt(i, this.hiddenMatrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
  }

  public clearSkids(): void {
    this.decalAlphaArray.fill(0);
    this.decalAlphaAttr.needsUpdate = true;
    this.decalCursor = 0;
    this.decalTotalWritten = 0;
    this.decalBuffersDirty = false;
    this.endAllTireStreams();
  }

  public dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
