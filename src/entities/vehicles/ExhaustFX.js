// Exhaust backfire flame & spark particle effects for hypercars and high-performance vehicles.
// Spawns vivid blue / cyan quad-turbo backfire flames, overrun crackle, and high-speed boost afterburn.

import * as THREE from 'three';
import { clamp, saturate } from '../../utils/math.js';

const MAX_FLAMES = 64;

export class ExhaustFX {
  constructor(scene) {
    this.scene = scene;

    // Instanced geometry for flame puffs
    const flameGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_FLAMES * 3);
    const scales = new Float32Array(MAX_FLAMES);
    const colors = new Float32Array(MAX_FLAMES * 3);
    const alphas = new Float32Array(MAX_FLAMES);

    flameGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    flameGeo.setAttribute('scale', new THREE.BufferAttribute(scales, 1).setUsage(THREE.DynamicDrawUsage));
    flameGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage));
    flameGeo.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1).setUsage(THREE.DynamicDrawUsage));

    // Glow sprite texture generated procedurally
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.25, 'rgba(0, 240, 255, 0.95)');
    grad.addColorStop(0.55, 'rgba(26, 117, 235, 0.65)');
    grad.addColorStop(0.85, 'rgba(80, 20, 255, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const flameTex = new THREE.CanvasTexture(canvas);

    const flameMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        tSprite: { value: flameTex },
      },
      vertexShader: /* glsl */ `
        attribute float scale;
        attribute vec3 color;
        attribute float alpha;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = color;
          vAlpha = alpha;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = scale * (380.0 / -mvPos.z);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tSprite;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.01) discard;
          vec4 tex = texture2D(tSprite, gl_PointCoord);
          gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
        }
      `,
    });

    this.points = new THREE.Points(flameGeo, flameMat);
    this.points.frustumCulled = false;
    scene.add(this.points);

    // Particle pool
    this.particles = [];
    for (let i = 0; i < MAX_FLAMES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 0.1,
        maxScale: 0.35,
        r: 0,
        g: 0.94,
        b: 1,
        alpha: 1,
        life: 0,
        maxLife: 0.2,
      });
    }

    this._prevGear = null;
    this._prevThrottle = 0;
    this._burstCooldown = 0;
  }

  /**
   * Spawn exhaust backfire flame puff at world coordinates.
   */
  spawn(x, y, z, vx, vy, vz, scale = 0.24, isBlue = true, life = 0.2) {
    const p = this.particles.find((item) => !item.active);
    if (!p) return;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.scale = scale * 0.4;
    p.maxScale = scale * 1.3;
    p.life = 0;
    p.maxLife = life;
    p.alpha = 1.0;
    if (isBlue) {
      // Quad-turbo electric blue / violet afterburner
      p.r = 0.15;
      p.g = 0.85;
      p.b = 1.0;
    } else {
      // High-heat orange/yellow flame
      p.r = 1.0;
      p.g = 0.65;
      p.b = 0.15;
    }
  }

  /**
   * Update active exhaust flames and trigger backfires based on vehicle state.
   */
  update(dt, vehicle, throttle, audio) {
    this._burstCooldown = Math.max(0, this._burstCooldown - dt);

    if (vehicle && vehicle.occupied) {
      const v = vehicle;
      const kmh = Math.abs(v.vf) * 3.6;
      const isBugatti = v.type === 'bugatti';
      const isPorsche = v.type === 'porsche';

      // Determine exhaust outlet tip locations
      const fx = Math.sin(v.heading);
      const fz = Math.cos(v.heading);
      const lx = fz;
      const lz = -fx;

      let tips = [];
      let rearZ = -v.halfLength + 0.05;
      let heightY = 0.34;

      if (isBugatti) {
        // Quad central titanium exhaust tips
        tips = [-0.12, -0.04, 0.04, 0.12];
        rearZ = -2.28;
        heightY = 0.42;
      } else if (isPorsche) {
        // Dual / quad sports exhausts
        tips = [-0.18, 0.18];
        rearZ = -2.32;
        heightY = 0.32;
      } else if (v.spec.accel > 10) {
        tips = [-0.35, 0.35];
      }

      // Check gear change for explosive upshift backfire
      const gear = v.vf < -0.3 ? 'R' : Math.abs(v.vf) < 0.3 ? 'N' : String(Math.min(v.spec.gears || 5, 1 + Math.floor((Math.abs(v.vf) / v.spec.top) * (v.spec.gears || 5))));
      if (this._prevGear && gear !== this._prevGear && gear !== 'N' && kmh > 35 && this._burstCooldown <= 0) {
        this._burstCooldown = 0.28;
        this._triggerBackfire(v, tips, rearZ, heightY, fx, fz, lx, lz, isBugatti, 0.25);
        audio?.exhaustPop?.(1.1);
      }
      this._prevGear = gear;

      // Check throttle release overrun pop (lifting off throttle at high revs)
      if (this._prevThrottle > 0.65 && throttle < 0.2 && kmh > 60 && this._burstCooldown <= 0) {
        this._burstCooldown = 0.35;
        this._triggerBackfire(v, tips, rearZ, heightY, fx, fz, lx, lz, isBugatti, 0.20);
        audio?.exhaustPop?.(0.85);
      }
      this._prevThrottle = throttle;

      // Extreme high-speed continuous boost afterburner flame at 270+ km/h
      if (throttle > 0.8 && kmh > 260 && Math.random() < 0.7) {
        const tipX = tips[Math.floor(Math.random() * tips.length)] || 0;
        const wx = v.pos.x - fx * Math.abs(rearZ) + lx * tipX;
        const wz = v.pos.z - fz * Math.abs(rearZ) + lz * tipX;
        const wy = v.pos.y + heightY;
        const backSpd = -14 - Math.random() * 10;
        this.spawn(
          wx,
          wy,
          wz,
          fx * backSpd + (Math.random() - 0.5) * 0.8,
          (Math.random() - 0.3) * 0.5,
          fz * backSpd + (Math.random() - 0.5) * 0.8,
          0.26 + Math.random() * 0.15,
          isBugatti,
          0.12 + Math.random() * 0.08,
        );
      }
    }

    // Step particle simulation
    const geo = this.points.geometry;
    const pos = geo.attributes.position.array;
    const scale = geo.attributes.scale.array;
    const col = geo.attributes.color.array;
    const alpha = geo.attributes.alpha.array;

    for (let i = 0; i < MAX_FLAMES; i++) {
      const p = this.particles[i];
      if (!p.active) {
        alpha[i] = 0;
        continue;
      }

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        alpha[i] = 0;
        continue;
      }

      const progress = p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vx *= 0.94;
      p.vz *= 0.94;

      const curScale = THREE.MathUtils.lerp(p.scale, p.maxScale, Math.sin(progress * Math.PI));
      p.alpha = 1.0 - progress * progress;

      const idx3 = i * 3;
      pos[idx3] = p.x;
      pos[idx3 + 1] = p.y;
      pos[idx3 + 2] = p.z;
      scale[i] = curScale;
      col[idx3] = p.r;
      col[idx3 + 1] = p.g;
      col[idx3 + 2] = p.b;
      alpha[i] = p.alpha;
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.scale.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.attributes.alpha.needsUpdate = true;
  }

  _triggerBackfire(v, tips, rearZ, heightY, fx, fz, lx, lz, isBlue, size = 0.25) {
    for (const tipX of tips) {
      const wx = v.pos.x - fx * Math.abs(rearZ) + lx * tipX;
      const wz = v.pos.z - fz * Math.abs(rearZ) + lz * tipX;
      const wy = v.pos.y + heightY;
      const backSpd = -18 - Math.random() * 12;
      for (let k = 0; k < 2; k++) {
        this.spawn(
          wx + (Math.random() - 0.5) * 0.04,
          wy + (Math.random() - 0.5) * 0.04,
          wz + (Math.random() - 0.5) * 0.04,
          fx * backSpd + (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.2) * 1.2,
          fz * backSpd + (Math.random() - 0.5) * 1.5,
          size * (0.8 + Math.random() * 0.5),
          isBlue,
          0.16 + Math.random() * 0.10,
        );
      }
    }
  }

  dispose() {
    this.points.geometry.dispose();
    this.points.material.dispose();
    this.scene.remove(this.points);
  }
}
