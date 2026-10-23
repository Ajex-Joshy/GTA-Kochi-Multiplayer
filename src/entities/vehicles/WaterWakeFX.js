// Dynamic water surface wake, foam wash, and bow spray effects for aquatic watercraft.
// Renders twin-hull catamaran wash and high-speed V-hull planing wakes.

import * as THREE from 'three';
import { clamp } from '../../utils/math.js';

const MAX_WAKE_QUADS = 240;
const MAX_SPRAY = 120;

export class WaterWakeFX {
  constructor(scene) {
    this.scene = scene;

    // --- Dynamic trailing foam ribbon mesh ---
    this.wakePos = new Float32Array(MAX_WAKE_QUADS * 4 * 3);
    this.wakeAlpha = new Float32Array(MAX_WAKE_QUADS * 4);
    this.wakeUV = new Float32Array(MAX_WAKE_QUADS * 4 * 2);
    this.wakeIndices = new Uint16Array(MAX_WAKE_QUADS * 6);

    let idx = 0;
    for (let i = 0; i < MAX_WAKE_QUADS; i++) {
      const v0 = i * 4;
      const v1 = i * 4 + 1;
      const v2 = i * 4 + 2;
      const v3 = i * 4 + 3;
      this.wakeIndices[idx++] = v0;
      this.wakeIndices[idx++] = v1;
      this.wakeIndices[idx++] = v2;
      this.wakeIndices[idx++] = v0;
      this.wakeIndices[idx++] = v2;
      this.wakeIndices[idx++] = v3;
    }

    this.wakeGeo = new THREE.BufferGeometry();
    this.wakeGeo.setAttribute('position', new THREE.BufferAttribute(this.wakePos, 3).setUsage(THREE.DynamicDrawUsage));
    this.wakeGeo.setAttribute('alpha', new THREE.BufferAttribute(this.wakeAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.wakeGeo.setAttribute('uv', new THREE.BufferAttribute(this.wakeUV, 2).setUsage(THREE.StaticDrawUsage));
    this.wakeGeo.setIndex(new THREE.BufferAttribute(this.wakeIndices, 1));

    // Initialize UV coordinates for foam quads
    for (let i = 0; i < MAX_WAKE_QUADS; i++) {
      const b = i * 8;
      this.wakeUV[b] = 0;     this.wakeUV[b + 1] = 0;
      this.wakeUV[b + 2] = 1; this.wakeUV[b + 3] = 0;
      this.wakeUV[b + 4] = 1; this.wakeUV[b + 5] = 1;
      this.wakeUV[b + 6] = 0; this.wakeUV[b + 7] = 1;
    }

    const wakeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1.5,
      polygonOffsetUnits: -3.0,
      vertexShader: /* glsl */ `
        attribute float alpha;
        varying float vAlpha;
        varying vec2 vUv;
        void main() {
          vAlpha = alpha;
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        varying vec2 vUv;
        void main() {
          float dist = distance(vUv, vec2(0.5));
          float foam = smoothstep(0.5, 0.1, dist);
          float alpha = clamp(vAlpha * foam, 0.0, 0.85);
          gl_FragColor = vec4(0.88, 0.96, 1.0, alpha);
        }
      `,
    });

    this.wakeMesh = new THREE.Mesh(this.wakeGeo, wakeMat);
    this.wakeMesh.frustumCulled = false;
    this.wakeMesh.renderOrder = 2; // Renders on top of water surface
    scene.add(this.wakeMesh);

    this.quads = [];
    for (let i = 0; i < MAX_WAKE_QUADS; i++) {
      this.quads.push({ x: 0, y: -0.87, z: 0, size: 1.0, alpha: 0, life: 0, maxLife: 2.2, growth: 1.5 });
    }
    this.quadHead = 0;

    // --- Bow spray particle points ---
    this.sprayPos = new Float32Array(MAX_SPRAY * 3);
    this.sprayAlpha = new Float32Array(MAX_SPRAY);
    this.sprayGeo = new THREE.BufferGeometry();
    this.sprayGeo.setAttribute('position', new THREE.BufferAttribute(this.sprayPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.sprayGeo.setAttribute('alpha', new THREE.BufferAttribute(this.sprayAlpha, 1).setUsage(THREE.DynamicDrawUsage));

    const sprayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float alpha;
        varying float vAlpha;
        void main() {
          vAlpha = alpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(24.0 * (1.0 / -mvPosition.z), 2.0, 14.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          gl_FragColor = vec4(0.92, 0.98, 1.0, vAlpha * (1.0 - d * 2.0));
        }
      `,
    });

    this.sprayPoints = new THREE.Points(this.sprayGeo, sprayMat);
    this.sprayPoints.frustumCulled = false;
    scene.add(this.sprayPoints);

    this.sprays = [];
    for (let i = 0; i < MAX_SPRAY; i++) {
      this.sprays.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, alpha: 0, life: 0 });
    }
    this.sprayHead = 0;
  }

  addWake(px, py, pz, heading, speed, radius, type = 'water_metro') {
    const isCatamaran = type === 'water_metro';
    const numPoints = isCatamaran ? 2 : 1;
    const offsets = isCatamaran ? [-1.6, 1.6] : [0];
    const sternDist = isCatamaran ? -5.2 : -2.8;

    const fx = Math.sin(heading);
    const fz = Math.cos(heading);
    const lx = fz;
    const lz = -fx;

    const spdAbs = Math.abs(speed);
    const wakeIntensity = clamp(spdAbs / 14.0, 0.35, 1.0);

    for (let i = 0; i < numPoints; i++) {
      const q = this.quads[this.quadHead];
      this.quadHead = (this.quadHead + 1) % MAX_WAKE_QUADS;

      const ox = offsets[i];
      q.x = px + fx * sternDist + lx * ox;
      q.y = -0.87;
      q.z = pz + fz * sternDist + lz * ox;
      q.size = isCatamaran ? 1.6 : 1.2;
      q.growth = 1.8 + wakeIntensity * 1.5;
      q.alpha = 0.75 * wakeIntensity;
      q.life = 0;
      q.maxLife = isCatamaran ? 2.8 : 2.2;
    }

    // Bow spray particles when planing or carving turns
    if (spdAbs > 4.5) {
      const bowDist = isCatamaran ? 5.8 : 3.0;
      const sprayCount = spdAbs > 12.0 ? 3 : 1;
      for (let k = 0; k < sprayCount; k++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const sp = this.sprays[this.sprayHead];
        this.sprayHead = (this.sprayHead + 1) % MAX_SPRAY;

        sp.x = px + fx * bowDist + lx * side * (radius * 0.85);
        sp.y = -0.85;
        sp.z = pz + fz * bowDist + lz * side * (radius * 0.85);
        sp.vx = lx * side * (2.0 + Math.random() * 3.0);
        sp.vy = 1.2 + Math.random() * 2.2;
        sp.vz = lz * side * (2.0 + Math.random() * 3.0);
        sp.alpha = 0.7;
        sp.life = 0;
      }
    }
  }

  update(dt) {
    // 1. Update foam wake quads
    const pos = this.wakePos;
    const alpha = this.wakeAlpha;

    for (let i = 0; i < MAX_WAKE_QUADS; i++) {
      const q = this.quads[i];
      if (q.alpha > 0.01) {
        q.life += dt;
        const t = q.life / q.maxLife;
        if (t >= 1.0) {
          q.alpha = 0;
        } else {
          q.alpha *= Math.exp(-1.4 * dt);
          q.size += q.growth * dt;
        }

        const hs = q.size / 2;
        const b = i * 12;
        // Vertex 0: top-left
        pos[b] = q.x - hs; pos[b + 1] = q.y; pos[b + 2] = q.z - hs;
        // Vertex 1: top-right
        pos[b + 3] = q.x + hs; pos[b + 4] = q.y; pos[b + 5] = q.z - hs;
        // Vertex 2: bottom-right
        pos[b + 6] = q.x + hs; pos[b + 7] = q.y; pos[b + 8] = q.z + hs;
        // Vertex 3: bottom-left
        pos[b + 9] = q.x - hs; pos[b + 10] = q.y; pos[b + 11] = q.z + hs;

        const aIdx = i * 4;
        alpha[aIdx] = q.alpha;
        alpha[aIdx + 1] = q.alpha;
        alpha[aIdx + 2] = q.alpha;
        alpha[aIdx + 3] = q.alpha;
      } else {
        const aIdx = i * 4;
        alpha[aIdx] = alpha[aIdx + 1] = alpha[aIdx + 2] = alpha[aIdx + 3] = 0;
      }
    }

    this.wakeGeo.attributes.position.needsUpdate = true;
    this.wakeGeo.attributes.alpha.needsUpdate = true;

    // 2. Update spray points
    const sPos = this.sprayPos;
    const sAlpha = this.sprayAlpha;

    for (let i = 0; i < MAX_SPRAY; i++) {
      const s = this.sprays[i];
      if (s.alpha > 0.01) {
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.vy -= 9.8 * dt; // Gravity
        s.alpha *= Math.exp(-3.5 * dt);
        if (s.y < -0.9) s.alpha = 0;

        const b = i * 3;
        sPos[b] = s.x;
        sPos[b + 1] = s.y;
        sPos[b + 2] = s.z;
        sAlpha[i] = s.alpha;
      } else {
        sAlpha[i] = 0;
      }
    }

    this.sprayGeo.attributes.position.needsUpdate = true;
    this.sprayGeo.attributes.alpha.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.wakeMesh);
    this.scene.remove(this.sprayPoints);
    this.wakeGeo.dispose();
    this.sprayGeo.dispose();
  }
}
