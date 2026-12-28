import * as THREE from 'three';

/**
 * Coupled 1D spring-column shallow-water simulation.
 * Generates realistic travelling displacement waves, plunge craters,
 * multi-bounce wall reflections, and gentle ambient breeze ripples —
 * matching the exact fluid motion of a cross-section beverage tank.
 */
export class LiquidWaveSimulation {
  public readonly count: number;
  public readonly worldWidth: number;
  public readonly heights: Float32Array;
  public readonly velocities: Float32Array;
  public readonly slopes: Float32Array;
  public readonly data: Uint8Array;
  public readonly texture: THREE.DataTexture;

  private readonly leftDeltas: Float32Array;
  private readonly rightDeltas: Float32Array;
  private readonly tension: number;
  private readonly damping: number;
  private readonly spread: number;

  constructor(count = 96, worldWidth = 18) {
    this.count = count;
    this.worldWidth = worldWidth;
    this.heights = new Float32Array(count);
    this.velocities = new Float32Array(count);
    this.slopes = new Float32Array(count);
    this.leftDeltas = new Float32Array(count);
    this.rightDeltas = new Float32Array(count);

    // Tuned for syrupy-crisp chilled beverage bounce: lively crests, fast clean settle
    this.tension = 0.024;
    this.damping = 0.036;
    this.spread = 0.24;

    // RGBA Uint8 texture: R = encoded height, G = encoded slope, B = foam energy, A = 255
    this.data = new Uint8Array(count * 4);
    this.texture = new THREE.DataTexture(this.data, count, 1, THREE.RGBAFormat);
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.needsUpdate = true;

    this.foam = new Float32Array(count);
  }

  private readonly foam: Float32Array;

  public reset(): void {
    this.heights.fill(0);
    this.velocities.fill(0);
    this.slopes.fill(0);
    this.foam.fill(0);
    this.uploadTexture();
  }

  /**
   * Inject a Gaussian velocity impulse into the wave tank (positive = upward ridge,
   * negative = downward plunge crater that kicks twin outward travelling waves).
   */
  public splash(worldX: number, radius: number, impulseVelocity: number, foamAmount = 0.65): void {
    const half = this.worldWidth * 0.5;
    for (let i = 0; i < this.count; i++) {
      const colX = (i / (this.count - 1)) * this.worldWidth - half;
      const dist = Math.abs(colX - worldX);
      if (dist <= radius) {
        const w = Math.cos((dist / radius) * Math.PI * 0.5);
        const weight = w * w;
        this.velocities[i] += impulseVelocity * weight;
        this.foam[i] = Math.min(1, this.foam[i] + foamAmount * weight);
      }
    }
  }

  /**
   * Injects a heavy can-plunge crater in the center while simultaneously kicking
   * twin displaced wave walls outward left and right.
   */
  public triggerCanPlunge(centerX = 0, strength = 1.0): void {
    this.splash(centerX, 1.35, -0.44 * strength, 1.0);
    this.splash(centerX - 1.45, 0.95, 0.34 * strength, 0.85);
    this.splash(centerX + 1.45, 0.95, 0.34 * strength, 0.85);
  }

  /**
   * Advance spring-column simulation using normalized delta time.
   */
  public step(dt: number, elapsed: number, reducedMotion = false): void {
    if (reducedMotion) {
      this.reset();
      return;
    }

    // Clamp & scale to ~60Hz step units so physics feel identical at 60/120/144Hz
    const stepScale = Math.min(dt, 0.033) * 60;
    const subSteps = 2;
    const s = stepScale / subSteps;

    for (let pass = 0; pass < subSteps; pass++) {
      // Gentle living surface micro-swells so liquid always breathes softly
      for (let i = 0; i < this.count; i++) {
        const u = i / (this.count - 1);
        const breeze =
          Math.sin(u * Math.PI * 3.0 + elapsed * 1.45) * 0.00055 +
          Math.cos(u * Math.PI * 5.2 - elapsed * 1.1) * 0.00032;

        const force = -this.tension * this.heights[i] - this.damping * this.velocities[i] + breeze;
        this.velocities[i] += force * s;
        this.heights[i] += this.velocities[i] * s;
        this.heights[i] = Math.max(-1.65, Math.min(1.65, this.heights[i]));
        this.foam[i] = Math.max(0, this.foam[i] - 0.0085 * s);
      }

      // Couple neighboring columns (two propagation iterations for smooth wave travel)
      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < this.count; i++) {
          if (i > 0) {
            this.leftDeltas[i] = this.spread * (this.heights[i] - this.heights[i - 1]);
            this.velocities[i - 1] += this.leftDeltas[i] * s;
          }
          if (i < this.count - 1) {
            this.rightDeltas[i] = this.spread * (this.heights[i] - this.heights[i + 1]);
            this.velocities[i + 1] += this.rightDeltas[i] * s;
          }
        }
        for (let i = 0; i < this.count; i++) {
          if (i > 0) {
            this.heights[i - 1] += this.leftDeltas[i] * 0.36 * s;
          }
          if (i < this.count - 1) {
            this.heights[i + 1] += this.rightDeltas[i] * 0.36 * s;
          }
        }
      }
    }

    // Soft open-boundary absorption near outer tank edges to avoid harsh wall bounce
    const edgeSpan = 6;
    for (let i = 0; i < edgeSpan; i++) {
      const f = i / edgeSpan;
      const damp = 0.88 + 0.12 * f;
      this.velocities[i] *= damp;
      this.velocities[this.count - 1 - i] *= damp;
    }

    // Update slopes & upload DataTexture
    for (let i = 0; i < this.count; i++) {
      const hL = this.heights[Math.max(0, i - 1)];
      const hR = this.heights[Math.min(this.count - 1, i + 1)];
      const dx = (this.worldWidth / (this.count - 1)) * 2;
      this.slopes[i] = (hR - hL) / dx;
    }

    this.uploadTexture();
  }

  private uploadTexture(): void {
    for (let i = 0; i < this.count; i++) {
      const idx = i * 4;
      // Encode height [-1.8, +1.8] -> [0, 255]
      const hNorm = Math.max(0, Math.min(1, (this.heights[i] + 1.8) / 3.6));
      // Encode slope [-2.0, +2.0] -> [0, 255]
      const sNorm = Math.max(0, Math.min(1, (this.slopes[i] + 2.0) / 4.0));
      const fNorm = Math.max(0, Math.min(1, this.foam[i]));

      this.data[idx] = Math.round(hNorm * 255);
      this.data[idx + 1] = Math.round(sNorm * 255);
      this.data[idx + 2] = Math.round(fNorm * 255);
      this.data[idx + 3] = 255;
    }
    this.texture.needsUpdate = true;
  }

  public sampleHeight(worldX: number): number {
    const half = this.worldWidth * 0.5;
    const t = Math.max(0, Math.min(1, (worldX + half) / this.worldWidth));
    const fi = t * (this.count - 1);
    const i0 = Math.floor(fi);
    const i1 = Math.min(this.count - 1, i0 + 1);
    const f = fi - i0;
    return this.heights[i0] * (1 - f) + this.heights[i1] * f;
  }

  public sampleSlope(worldX: number): number {
    const half = this.worldWidth * 0.5;
    const t = Math.max(0, Math.min(1, (worldX + half) / this.worldWidth));
    const fi = t * (this.count - 1);
    const i0 = Math.floor(fi);
    const i1 = Math.min(this.count - 1, i0 + 1);
    const f = fi - i0;
    return this.slopes[i0] * (1 - f) + this.slopes[i1] * f;
  }

  public dispose(): void {
    this.texture.dispose();
  }
}
