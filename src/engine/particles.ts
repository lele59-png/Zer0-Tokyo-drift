import * as THREE from 'three';
import { WeatherMode } from '../types/game';
import { ProceduralTextures } from './textures';

interface SmokeParticle {
  active: boolean;
  life: number;
  maxLife: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  scale: number;
}

export class DriftEffectsManager {
  public readonly group = new THREE.Group();

  private readonly smokeCount = 140;
  private readonly smokeParticles: SmokeParticle[] = [];
  private readonly smokeMesh: THREE.InstancedMesh;
  private readonly smokeMat: THREE.MeshBasicMaterial;
  private smokeCursor = 0;

  private readonly skidCount = 340;
  private readonly skidMesh: THREE.InstancedMesh;
  private readonly skidMat: THREE.MeshBasicMaterial;
  private skidCursor = 0;

  private readonly dummy = new THREE.Object3D();
  private readonly hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(textures: ProceduralTextures) {
    // 1. Pooled Billboard Smoke Particles
    const smokeGeo = new THREE.PlaneGeometry(1.15, 1.15);
    const smokeMat = new THREE.MeshBasicMaterial({
      map: textures.smokeMap,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      color: 0xe2e8f0,
    });
    this.smokeMat = smokeMat;
    this.disposables.push(smokeGeo, smokeMat);

    this.smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, this.smokeCount);
    this.smokeMesh.frustumCulled = false;

    for (let i = 0; i < this.smokeCount; i++) {
      this.smokeParticles.push({
        active: false,
        life: 0,
        maxLife: 1,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        scale: 1,
      });
      this.smokeMesh.setMatrixAt(i, this.hiddenMatrix);
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.smokeMesh);

    // 2. Pooled Tire Skid Mark Decals (y = 0.032 safely above asphalt y = 0.02)
    const skidGeo = new THREE.PlaneGeometry(0.30, 1.45);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x090a0e,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.skidMat = skidMat;
    this.disposables.push(skidGeo, skidMat);

    this.skidMesh = new THREE.InstancedMesh(skidGeo, skidMat, this.skidCount);
    this.skidMesh.frustumCulled = false;
    for (let i = 0; i < this.skidCount; i++) {
      this.skidMesh.setMatrixAt(i, this.hiddenMatrix);
    }
    this.skidMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.skidMesh);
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
    // Orient skid mark along actual velocity travelYaw and uphill slope pitch so drifted arcs stay flush
    this.dummy.position.set(x, y + 0.035, z);
    this.dummy.rotation.order = 'YXZ';
    this.dummy.rotation.set(slopePitch, travelYaw, 0);
    this.dummy.scale.set(1, 1, 0.95 + intensity * 0.35);
    this.dummy.updateMatrix();
    this.skidMesh.setMatrixAt(this.skidCursor, this.dummy.matrix);
    this.skidCursor = (this.skidCursor + 1) % this.skidCount;
    this.skidMesh.instanceMatrix.needsUpdate = true;

    if (!spawnSmoke) return;

    const p = this.smokeParticles[this.smokeCursor];
    this.smokeCursor = (this.smokeCursor + 1) % this.smokeCount;

    p.active = true;
    p.life = 0;
    p.maxLife = 0.6 + Math.random() * 0.45;
    p.pos.set(
      x + (Math.random() - 0.5) * 0.25,
      y + 0.24 + Math.random() * 0.12,
      z + (Math.random() - 0.5) * 0.25,
    );
    p.vel.set(
      (Math.random() - 0.5) * 1.2,
      1.05 + Math.random() * 1.15 * intensity,
      (Math.random() - 0.5) * 1.2,
    );
    p.scale = 0.65 + intensity * 0.7;
  }

  public update(dt: number, cameraQuaternion: THREE.Quaternion): void {
    let dirty = false;
    for (let i = 0; i < this.smokeCount; i++) {
      const p = this.smokeParticles[i];
      if (!p.active) continue;

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.smokeMesh.setMatrixAt(i, this.hiddenMatrix);
        dirty = true;
        continue;
      }

      const t = p.life / p.maxLife;
      p.pos.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(Math.max(0, 1 - dt * 1.9));

      // Smooth bell-curve expansion & shrink-out so smoke dissolves without popping
      const envelope = Math.sin(t * Math.PI);
      const s = p.scale * (0.45 + envelope * 1.75);
      this.dummy.position.copy(p.pos);
      this.dummy.quaternion.copy(cameraQuaternion);
      this.dummy.scale.setScalar(Math.max(0.01, s));
      this.dummy.updateMatrix();
      this.smokeMesh.setMatrixAt(i, this.dummy.matrix);
      dirty = true;
    }

    if (dirty) {
      this.smokeMesh.instanceMatrix.needsUpdate = true;
    }
  }

  public setWeather(weather: WeatherMode): void {
    if (weather === 'rain') {
      this.smokeMat.color.setHex(0xcbd5e1);
      this.smokeMat.opacity = 0.46;
      this.skidMat.opacity = 0.28;
    } else if (weather === 'snow') {
      this.smokeMat.color.setHex(0xf8fafc);
      this.smokeMat.opacity = 0.56;
      this.skidMat.color.setHex(0x1e293b);
      this.skidMat.opacity = 0.4;
    } else if (weather === 'fog') {
      this.smokeMat.color.setHex(0xd8e2ed);
      this.smokeMat.opacity = 0.44;
      this.skidMat.color.setHex(0x090a0e);
      this.skidMat.opacity = 0.52;
    } else {
      this.smokeMat.color.setHex(0xe2e8f0);
      this.smokeMat.opacity = 0.42;
      this.skidMat.color.setHex(0x090a0e);
      this.skidMat.opacity = 0.62;
    }
  }

  public clearSkids(): void {
    for (let i = 0; i < this.skidCount; i++) {
      this.skidMesh.setMatrixAt(i, this.hiddenMatrix);
    }
    this.skidMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
