import * as THREE from 'three';
import { AtmosphereMode, GraphicsQuality, WeatherMode } from '../types/game';

function createSoftParticleTexture(size: number, softness: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(softness, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class WeatherEffectsManager {
  public readonly group = new THREE.Group();

  private weather: WeatherMode = 'clear';
  private atmosphere: AtmosphereMode = 'night';
  private quality: GraphicsQuality = 'medium';
  private elapsed = 0;

  // Rain streaks (LineSegments in 1 draw call)
  private readonly maxRainDrops = 850;
  private readonly rainBoxW = 72;
  private readonly rainBoxH = 32;
  private readonly rainPositions: Float32Array;
  private readonly rainSpeeds: Float32Array;
  private readonly rainGeo: THREE.BufferGeometry;
  private readonly rainMat: THREE.LineBasicMaterial;
  private readonly rainLines: THREE.LineSegments;

  // Snowflakes (Points in 1 draw call)
  private readonly maxSnowFlakes = 700;
  private readonly snowBoxW = 76;
  private readonly snowBoxH = 30;
  private readonly snowPositions: Float32Array;
  private readonly snowPhase: Float32Array;
  private readonly snowFallSpeed: Float32Array;
  private readonly snowGeo: THREE.BufferGeometry;
  private readonly snowMat: THREE.PointsMaterial;
  private readonly snowPoints: THREE.Points;

  // Low-lying mountain fog mist puffs (Points in 1 draw call)
  private readonly maxMistPuffs = 85;
  private readonly mistBoxW = 92;
  private readonly mistPositions: Float32Array;
  private readonly mistPhase: Float32Array;
  private readonly mistGeo: THREE.BufferGeometry;
  private readonly mistMat: THREE.PointsMaterial;
  private readonly mistPoints: THREE.Points;

  private readonly snowTexture: THREE.CanvasTexture;
  private readonly mistTexture: THREE.CanvasTexture;

  constructor() {
    this.snowTexture = createSoftParticleTexture(64, 0.4);
    this.mistTexture = createSoftParticleTexture(128, 0.18);

    // 1. Rain Streak Geometry
    this.rainPositions = new Float32Array(this.maxRainDrops * 6);
    this.rainSpeeds = new Float32Array(this.maxRainDrops);
    for (let i = 0; i < this.maxRainDrops; i++) {
      const rx = (Math.random() - 0.5) * this.rainBoxW;
      const ry = Math.random() * this.rainBoxH;
      const rz = (Math.random() - 0.5) * this.rainBoxW;
      const len = 1.45 + Math.random() * 1.1;
      const i6 = i * 6;
      this.rainPositions[i6] = rx;
      this.rainPositions[i6 + 1] = ry;
      this.rainPositions[i6 + 2] = rz;
      this.rainPositions[i6 + 3] = rx - 0.16;
      this.rainPositions[i6 + 4] = ry - len;
      this.rainPositions[i6 + 5] = rz - 0.12;
      this.rainSpeeds[i] = 30 + Math.random() * 14;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.rainPositions, 3),
    );
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.group.add(this.rainLines);

    // 2. Snow Geometry
    this.snowPositions = new Float32Array(this.maxSnowFlakes * 3);
    this.snowPhase = new Float32Array(this.maxSnowFlakes);
    this.snowFallSpeed = new Float32Array(this.maxSnowFlakes);
    for (let i = 0; i < this.maxSnowFlakes; i++) {
      const i3 = i * 3;
      this.snowPositions[i3] = (Math.random() - 0.5) * this.snowBoxW;
      this.snowPositions[i3 + 1] = Math.random() * this.snowBoxH;
      this.snowPositions[i3 + 2] = (Math.random() - 0.5) * this.snowBoxW;
      this.snowPhase[i] = Math.random() * Math.PI * 2;
      this.snowFallSpeed[i] = 3.2 + Math.random() * 2.8;
    }
    this.snowGeo = new THREE.BufferGeometry();
    this.snowGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.snowPositions, 3),
    );
    this.snowMat = new THREE.PointsMaterial({
      color: 0xf8fafc,
      map: this.snowTexture,
      size: 0.42,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.snowPoints = new THREE.Points(this.snowGeo, this.snowMat);
    this.snowPoints.frustumCulled = false;
    this.snowPoints.visible = false;
    this.group.add(this.snowPoints);

    // 3. Drifting Mountain Mist Puffs for Heavy Fog
    this.mistPositions = new Float32Array(this.maxMistPuffs * 3);
    this.mistPhase = new Float32Array(this.maxMistPuffs);
    for (let i = 0; i < this.maxMistPuffs; i++) {
      const i3 = i * 3;
      this.mistPositions[i3] = (Math.random() - 0.5) * this.mistBoxW;
      this.mistPositions[i3 + 1] = 1.2 + Math.random() * 6.5;
      this.mistPositions[i3 + 2] = (Math.random() - 0.5) * this.mistBoxW;
      this.mistPhase[i] = Math.random() * Math.PI * 2;
    }
    this.mistGeo = new THREE.BufferGeometry();
    this.mistGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.mistPositions, 3),
    );
    this.mistMat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      map: this.mistTexture,
      size: 16,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.mistPoints = new THREE.Points(this.mistGeo, this.mistMat);
    this.mistPoints.frustumCulled = false;
    this.mistPoints.visible = false;
    this.group.add(this.mistPoints);
  }

  public setWeather(
    weather: WeatherMode,
    atmosphere: AtmosphereMode,
    quality: GraphicsQuality,
  ): void {
    this.weather = weather;
    this.atmosphere = atmosphere;
    this.quality = quality;

    const scaleFactor = quality === 'low' ? 0.5 : quality === 'medium' ? 0.78 : 1.0;

    this.rainLines.visible = weather === 'rain';
    this.snowPoints.visible = weather === 'snow';
    this.mistPoints.visible = weather === 'fog';

    if (weather === 'rain') {
      const count = Math.floor(this.maxRainDrops * scaleFactor);
      this.rainGeo.setDrawRange(0, count * 2);
      this.rainMat.color.setHex(atmosphere === 'night' ? 0xbae6fd : 0xe2e8f0);
      this.rainMat.opacity = atmosphere === 'night' ? 0.56 : 0.46;
    } else if (weather === 'snow') {
      const count = Math.floor(this.maxSnowFlakes * scaleFactor);
      this.snowGeo.setDrawRange(0, count);
      this.snowMat.color.setHex(atmosphere === 'night' ? 0xe0f2fe : 0xfff1f2);
    } else if (weather === 'fog') {
      const count = Math.floor(this.maxMistPuffs * scaleFactor);
      this.mistGeo.setDrawRange(0, count);
      this.mistMat.color.setHex(atmosphere === 'night' ? 0x94a3b8 : 0xfbcfe8);
      this.mistMat.opacity = atmosphere === 'night' ? 0.2 : 0.18;
    }
  }

  public update(
    dt: number,
    carPos: THREE.Vector3,
    fwdX: number,
    fwdZ: number,
    carSpeed: number,
  ): void {
    if (this.weather === 'clear' || dt <= 0) return;
    this.elapsed += dt;

    // Anchor local particle box cleanly around car + forward lead
    const anchorX = carPos.x + fwdX * 14;
    const anchorY = carPos.y - 1.5;
    const anchorZ = carPos.z + fwdZ * 14;

    if (this.weather === 'rain') {
      const halfW = this.rainBoxW * 0.5;
      const slantX = -0.22 - fwdX * Math.min(0.65, carSpeed * 0.015);
      const slantZ = -0.18 - fwdZ * Math.min(0.65, carSpeed * 0.015);
      const activeCount = Math.floor(
        this.maxRainDrops *
          (this.quality === 'low' ? 0.5 : this.quality === 'medium' ? 0.78 : 1.0),
      );

      for (let i = 0; i < activeCount; i++) {
        const i6 = i * 6;
        const speed = this.rainSpeeds[i];
        let x = this.rainPositions[i6] - 3.6 * dt;
        let y = this.rainPositions[i6 + 1] - speed * dt;
        let z = this.rainPositions[i6 + 2] - 2.2 * dt;

        // Wrap around car anchor
        if (y < anchorY) {
          y = anchorY + this.rainBoxH - Math.random() * 2.5;
          x = anchorX + (Math.random() - 0.5) * this.rainBoxW;
          z = anchorZ + (Math.random() - 0.5) * this.rainBoxW;
        } else {
          if (x < anchorX - halfW) x += this.rainBoxW;
          else if (x > anchorX + halfW) x -= this.rainBoxW;
          if (z < anchorZ - halfW) z += this.rainBoxW;
          else if (z > anchorZ + halfW) z -= this.rainBoxW;
        }

        const len = 1.65 + (i % 5) * 0.22;
        this.rainPositions[i6] = x;
        this.rainPositions[i6 + 1] = y;
        this.rainPositions[i6 + 2] = z;
        this.rainPositions[i6 + 3] = x + slantX;
        this.rainPositions[i6 + 4] = y - len;
        this.rainPositions[i6 + 5] = z + slantZ;
      }
      this.rainGeo.attributes.position.needsUpdate = true;
    } else if (this.weather === 'snow') {
      const halfW = this.snowBoxW * 0.5;
      const activeCount = Math.floor(
        this.maxSnowFlakes *
          (this.quality === 'low' ? 0.5 : this.quality === 'medium' ? 0.78 : 1.0),
      );

      for (let i = 0; i < activeCount; i++) {
        const i3 = i * 3;
        const phase = this.snowPhase[i];
        let x =
          this.snowPositions[i3] +
          Math.sin(this.elapsed * 1.6 + phase) * 2.1 * dt;
        let y = this.snowPositions[i3 + 1] - this.snowFallSpeed[i] * dt;
        let z =
          this.snowPositions[i3 + 2] +
          Math.cos(this.elapsed * 1.3 + phase) * 1.9 * dt;

        if (y < anchorY) {
          y = anchorY + this.snowBoxH - Math.random() * 2;
          x = anchorX + (Math.random() - 0.5) * this.snowBoxW;
          z = anchorZ + (Math.random() - 0.5) * this.snowBoxW;
        } else {
          if (x < anchorX - halfW) x += this.snowBoxW;
          else if (x > anchorX + halfW) x -= this.snowBoxW;
          if (z < anchorZ - halfW) z += this.snowBoxW;
          else if (z > anchorZ + halfW) z -= this.snowBoxW;
        }

        this.snowPositions[i3] = x;
        this.snowPositions[i3 + 1] = y;
        this.snowPositions[i3 + 2] = z;
      }
      this.snowGeo.attributes.position.needsUpdate = true;
    } else if (this.weather === 'fog') {
      const halfW = this.mistBoxW * 0.5;
      const activeCount = Math.floor(
        this.maxMistPuffs *
          (this.quality === 'low' ? 0.5 : this.quality === 'medium' ? 0.78 : 1.0),
      );

      for (let i = 0; i < activeCount; i++) {
        const i3 = i * 3;
        const phase = this.mistPhase[i];
        let x = this.mistPositions[i3] + Math.sin(this.elapsed * 0.45 + phase) * 1.4 * dt;
        let y = this.mistPositions[i3 + 1];
        let z = this.mistPositions[i3 + 2] + Math.cos(this.elapsed * 0.4 + phase) * 1.4 * dt;

        if (x < anchorX - halfW) x += this.mistBoxW;
        else if (x > anchorX + halfW) x -= this.mistBoxW;
        if (z < anchorZ - halfW) z += this.mistBoxW;
        else if (z > anchorZ + halfW) z -= this.mistBoxW;
        if (y < carPos.y - 1 || y > carPos.y + 11) {
          y = carPos.y + 1.2 + (i % 7) * 0.9;
        }

        this.mistPositions[i3] = x;
        this.mistPositions[i3 + 1] = y;
        this.mistPositions[i3 + 2] = z;
      }
      this.mistGeo.attributes.position.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.snowGeo.dispose();
    this.snowMat.dispose();
    this.mistGeo.dispose();
    this.mistMat.dispose();
    this.snowTexture.dispose();
    this.mistTexture.dispose();
  }
}
