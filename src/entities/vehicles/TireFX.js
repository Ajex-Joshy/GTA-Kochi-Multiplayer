// Tire effects: dynamic skid marks, tire smoke particles, and ground contact shadows.

import * as THREE from 'three';

const MAX_SKID_POINTS = 600;
const MAX_SMOKE = 80;

export class TireFX {
  constructor(scene) {
    this.scene = scene;

    // --- Skid marks dynamic ribbon mesh ---
    this.skidPos = new Float32Array(MAX_SKID_POINTS * 3 * 2);
    this.skidAlpha = new Float32Array(MAX_SKID_POINTS * 2);
    this.skidIndices = new Uint16Array(MAX_SKID_POINTS * 6);

    let idx = 0;
    for (let i = 0; i < MAX_SKID_POINTS - 1; i++) {
      const v0 = i * 2;
      const v1 = i * 2 + 1;
      const v2 = (i + 1) * 2;
      const v3 = (i + 1) * 2 + 1;
      this.skidIndices[idx++] = v0;
      this.skidIndices[idx++] = v1;
      this.skidIndices[idx++] = v2;
      this.skidIndices[idx++] = v2;
      this.skidIndices[idx++] = v1;
      this.skidIndices[idx++] = v3;
    }

    this.skidGeo = new THREE.BufferGeometry();
    this.skidGeo.setAttribute('position', new THREE.BufferAttribute(this.skidPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.skidGeo.setAttribute('alpha', new THREE.BufferAttribute(this.skidAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.skidGeo.setIndex(new THREE.BufferAttribute(this.skidIndices, 1));

    const skidMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1.0,
      polygonOffsetUnits: -2.0,
      vertexShader: /* glsl */ `
        attribute float alpha;
        varying float vAlpha;
        void main() {
          vAlpha = alpha;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          gl_FragColor = vec4(0.08, 0.08, 0.09, clamp(vAlpha, 0.0, 0.72));
        }
      `,
    });

    this.skidMesh = new THREE.Mesh(this.skidGeo, skidMat);
    this.skidMesh.frustumCulled = false;
    scene.add(this.skidMesh);

    this.skidHead = 0;
    this.skidCount = 0;
    this.lastL = null;
    this.lastR = null;

    // --- Smoke particles ---
    const smokeGeo = new THREE.PlaneGeometry(0.7, 0.7);
    const smokeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec4 aInstance;
        varying float vLife;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vLife = aInstance.w;
          vec3 pos = position * (0.4 + (1.0 - vLife) * 1.6);
          vec4 mvPos = modelViewMatrix * vec4(aInstance.xyz, 1.0);
          mvPos.xy += pos.xy;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vLife;
        varying vec2 vUv;
        void main() {
          vec2 c = vUv - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float alpha = smoothstep(0.5, 0.0, d) * vLife * 0.32;
          gl_FragColor = vec4(0.88, 0.88, 0.9, alpha);
        }
      `,
    });

    this.smokeInstances = new Float32Array(MAX_SMOKE * 4);
    smokeGeo.setAttribute('aInstance', new THREE.InstancedBufferAttribute(this.smokeInstances, 4).setUsage(THREE.DynamicDrawUsage));
    this.smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, MAX_SMOKE);
    this.smokeMesh.frustumCulled = false;
    scene.add(this.smokeMesh);

    this.smokeParticles = [];
  }

  addSkid(lx, ly, lz, rx, ry, rz, width, intensity) {
    if (this.lastL && this.lastR) {
      const dL = Math.hypot(lx - this.lastL[0], lz - this.lastL[2]);
      if (dL > 0.35 && dL < 4.0) {
        this._writeQuad(this.lastL, this.lastR, [lx, ly, lz], [rx, ry, rz], width, intensity);
      }
    }
    this.lastL = [lx, ly, lz];
    this.lastR = [rx, ry, rz];
  }

  breakSkid() {
    this.lastL = null;
    this.lastR = null;
  }

  _writeQuad(p0, p1, p2, p3, width, alpha) {
    const i = (this.skidHead % (MAX_SKID_POINTS - 2)) * 2;
    const pos = this.skidPos;
    const a = this.skidAlpha;

    // Normal vector perpendicular to trajectory
    const dx = p2[0] - p0[0];
    const dz = p2[2] - p0[2];
    const len = Math.hypot(dx, dz) || 1;
    const nx = (-dz / len) * (width * 0.5);
    const nz = (dx / len) * (width * 0.5);

    // Write left & right ribbon vertices
    pos[i * 3 + 0] = p2[0] - nx;
    pos[i * 3 + 1] = p2[1] + 0.025;
    pos[i * 3 + 2] = p2[2] - nz;

    pos[(i + 1) * 3 + 0] = p2[0] + nx;
    pos[(i + 1) * 3 + 1] = p2[1] + 0.025;
    pos[(i + 1) * 3 + 2] = p2[2] + nz;

    a[i] = alpha;
    a[i + 1] = alpha;

    this.skidHead++;
    this.skidCount = Math.min(MAX_SKID_POINTS, this.skidCount + 1);
    this.skidGeo.attributes.position.needsUpdate = true;
    this.skidGeo.attributes.alpha.needsUpdate = true;
  }

  addSmoke(x, y, z, vx = 0, vz = 0) {
    if (this.smokeParticles.length >= MAX_SMOKE) {
      this.smokeParticles.shift();
    }
    this.smokeParticles.push({
      x,
      y: y + 0.15,
      z,
      vx: vx * 0.2 + (Math.random() - 0.5) * 0.5,
      vy: 0.6 + Math.random() * 0.5,
      vz: vz * 0.2 + (Math.random() - 0.5) * 0.5,
      life: 1.0,
      decay: 1.3 + Math.random() * 0.7,
    });
  }

  update(dt) {
    // Fade existing skid marks very slowly
    const a = this.skidAlpha;
    const fade = dt * 0.015;
    for (let i = 0; i < a.length; i++) {
      if (a[i] > 0) a[i] = Math.max(0, a[i] - fade);
    }
    if (this.skidCount > 0) {
      this.skidGeo.attributes.alpha.needsUpdate = true;
    }

    // Update smoke particles
    let count = 0;
    const arr = this.smokeInstances;
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.life -= p.decay * dt;
      if (p.life <= 0) {
        this.smokeParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      arr[count * 4 + 0] = p.x;
      arr[count * 4 + 1] = p.y;
      arr[count * 4 + 2] = p.z;
      arr[count * 4 + 3] = p.life;
      count++;
    }

    // Clear unused instance slots
    for (let i = count; i < MAX_SMOKE; i++) {
      arr[i * 4 + 3] = 0;
    }

    this.smokeMesh.geometry.attributes.aInstance.needsUpdate = true;
    this.smokeMesh.count = count;
  }
}
