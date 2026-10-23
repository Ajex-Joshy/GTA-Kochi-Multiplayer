// Dynamic water surface wake, foam wash, lateral spray sheets, and rooster tail FX for aquatic watercraft.
// Renders twin-hull catamaran wash and high-speed V-hull planing spray curtains.

import * as THREE from 'three';
import { clamp, lerp } from '../../utils/math.js';

const MAX_WAKE_QUADS = 420;
const MAX_SPRAY = 850;

export class WaterWakeFX {
  constructor(scene) {
    this.scene = scene;

    // --- Dynamic trailing foam ribbon & expanding wake wash ---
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
          float foam = smoothstep(0.5, 0.08, dist);
          float alpha = clamp(vAlpha * foam, 0.0, 0.90);
          gl_FragColor = vec4(0.90, 0.97, 1.0, alpha);
        }
      `,
    });

    this.wakeMesh = new THREE.Mesh(this.wakeGeo, wakeMat);
    this.wakeMesh.frustumCulled = false;
    this.wakeMesh.renderOrder = 2; // Renders on top of water surface
    scene.add(this.wakeMesh);

    this.quads = [];
    for (let i = 0; i < MAX_WAKE_QUADS; i++) {
      this.quads.push({
        x: 0, y: -0.87, z: 0,
        vx: 0, vz: 0, // lateral wave drift velocity
        size: 1.0, alpha: 0, life: 0, maxLife: 2.2, growth: 1.5,
      });
    }
    this.quadHead = 0;

    // --- Sideways chine spray sheets & rooster tail particle points ---
    this.sprayPos = new Float32Array(MAX_SPRAY * 3);
    this.sprayAlpha = new Float32Array(MAX_SPRAY);
    this.spraySize = new Float32Array(MAX_SPRAY);
    this.sprayGeo = new THREE.BufferGeometry();
    this.sprayGeo.setAttribute('position', new THREE.BufferAttribute(this.sprayPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.sprayGeo.setAttribute('alpha', new THREE.BufferAttribute(this.sprayAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.sprayGeo.setAttribute('size', new THREE.BufferAttribute(this.spraySize, 1).setUsage(THREE.DynamicDrawUsage));

    const sprayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float alpha;
        attribute float size;
        varying float vAlpha;
        void main() {
          vAlpha = alpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp((size * 38.0) * (1.0 / -mvPosition.z), 3.0, 36.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float droplet = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(0.92, 0.98, 1.0, vAlpha * droplet);
        }
      `,
    });

    this.sprayPoints = new THREE.Points(this.sprayGeo, sprayMat);
    this.sprayPoints.frustumCulled = false;
    scene.add(this.sprayPoints);

    this.sprays = [];
    for (let i = 0; i < MAX_SPRAY; i++) {
      this.sprays.push({
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        alpha: 0, size: 1.0, life: 0, maxLife: 1.0, isRooster: false,
      });
    }
    this.sprayHead = 0;
  }

  addWake(px, py, pz, heading, speed, radius, type = 'water_metro', yawRate = 0, steer = 0) {
    const isCatamaran = type === 'water_metro';
    const isSpeedboat = type === 'speedboat';
    const spdAbs = Math.abs(speed);
    const fx = Math.sin(heading);
    const fz = Math.cos(heading);
    const lx = fz; // Right lateral unit vector (+lx)
    const lz = -fx;

    const wakeIntensity = clamp(spdAbs / (isSpeedboat ? 25.0 : 12.0), 0.35, 1.35);

    // =========================================================================
    // 1. Expanding V-shaped Foam Wake Tracks & Lateral Rolling Surface Wash
    // =========================================================================
    if (isCatamaran) {
      // Twin-hull wash
      const offsets = [-1.65, 1.65];
      const sternDist = -5.4;
      for (let i = 0; i < 2; i++) {
        const q = this.quads[this.quadHead];
        this.quadHead = (this.quadHead + 1) % MAX_WAKE_QUADS;
        const ox = offsets[i];
        q.x = px + fx * sternDist + lx * ox;
        q.y = -0.87;
        q.z = pz + fz * sternDist + lz * ox;
        q.vx = lx * Math.sign(ox) * 0.8;
        q.vz = lz * Math.sign(ox) * 0.8;
        q.size = 1.8;
        q.growth = 1.6 + wakeIntensity * 1.5;
        q.alpha = 0.78 * wakeIntensity;
        q.life = 0;
        q.maxLife = 2.8;
      }
    } else {
      // High-speed V-hull Speedboat Wake: Central churning prop-wash + twin expanding chine curls
      const sternDist = -2.9;

      // A. Center prop wash churn
      const qC = this.quads[this.quadHead];
      this.quadHead = (this.quadHead + 1) % MAX_WAKE_QUADS;
      qC.x = px + fx * sternDist;
      qC.y = -0.87;
      qC.z = pz + fz * sternDist;
      qC.vx = 0;
      qC.vz = 0;
      qC.size = lerp(1.2, 2.4, wakeIntensity);
      qC.growth = 2.4 + wakeIntensity * 2.2;
      qC.alpha = 0.85 * wakeIntensity;
      qC.life = 0;
      qC.maxLife = 2.4;

      // B. Left & Right expanding chine waves (rolling outward sideways!)
      for (const side of [-1, 1]) {
        const qS = this.quads[this.quadHead];
        this.quadHead = (this.quadHead + 1) % MAX_WAKE_QUADS;
        const lateralDist = radius * 1.05 * side;
        const alongDist = -1.2;
        qS.x = px + fx * alongDist + lx * lateralDist;
        qS.y = -0.87;
        qS.z = pz + fz * alongDist + lz * lateralDist;
        // Lateral drift velocity: waves roll outwards away from the hull!
        const driftSpeed = (1.8 + spdAbs * 0.08) * side;
        qS.vx = lx * driftSpeed;
        qS.vz = lz * driftSpeed;
        qS.size = lerp(0.9, 1.8, wakeIntensity);
        qS.growth = 2.8 + wakeIntensity * 2.0;
        qS.alpha = 0.75 * wakeIntensity;
        qS.life = 0;
        qS.maxLife = 2.2;
      }
    }

    // =========================================================================
    // 2. Realistic Lateral Water Spill & Chine Spray Sheets (Shooting Sideways!)
    // =========================================================================
    if (spdAbs > 2.5) {
      if (isSpeedboat) {
        // A. Continuous Lateral Chine Spray Sheets (Both Sides)
        // More speed = denser, wider, more violent water spill curtains!
        const numParticles = Math.min(18, Math.round(2 + spdAbs * 0.28));
        const carvingFactor = Math.abs(steer) > 0.06 ? Math.abs(steer) * 1.5 : 0;

        for (let k = 0; k < numParticles; k++) {
          const side = Math.random() < 0.5 ? -1 : 1;
          const sp = this.sprays[this.sprayHead];
          this.sprayHead = (this.sprayHead + 1) % MAX_SPRAY;

          // Emit along the hull chine from bow to midship
          const tAlong = Math.random();
          const alongDist = lerp(-1.4, 2.8, tAlong);
          const chineWidth = lerp(radius * 0.95, radius * 0.45, tAlong);

          sp.x = px + fx * alongDist + lx * side * chineWidth;
          sp.y = -0.82;
          sp.z = pz + fz * alongDist + lz * side * chineWidth;

          // Water spills outward perpendicular to the hull!
          // Carving bonus: outer side of a turn erupts with extra water force
          const isCarveOuter = (steer < -0.05 && side > 0) || (steer > 0.05 && side < 0);
          const carveMultiplier = isCarveOuter ? 1.6 + carvingFactor : 1.0;

          const lateralVel = (4.5 + spdAbs * 0.45 + Math.random() * 3.5) * side * carveMultiplier;
          const forwardInertia = fx * speed * (0.15 + Math.random() * 0.15);
          const forwardInertiaZ = fz * speed * (0.15 + Math.random() * 0.15);

          sp.vx = lx * lateralVel + forwardInertia;
          sp.vy = (1.6 + Math.random() * (2.8 + spdAbs * 0.08)) * (isCarveOuter ? 1.4 : 1.0);
          sp.vz = lz * lateralVel + forwardInertiaZ;

          sp.size = lerp(0.8, 1.6, Math.random());
          sp.alpha = 0.85;
          sp.life = 0;
          sp.maxLife = lerp(0.55, 0.95, Math.random());
          sp.isRooster = false;
        }

        // B. High-Speed Transom Rooster Tail Spray (Speed > 10 m/s = 36 km/h)
        if (spdAbs > 10.0) {
          const roosterCount = Math.min(8, Math.round(spdAbs * 0.14));
          for (let k = 0; k < roosterCount; k++) {
            const sp = this.sprays[this.sprayHead];
            this.sprayHead = (this.sprayHead + 1) % MAX_SPRAY;

            const sternOffset = -3.2 - Math.random() * 0.8;
            const lateralOffset = (Math.random() - 0.5) * 1.4;

            sp.x = px + fx * sternOffset + lx * lateralOffset;
            sp.y = -0.78;
            sp.z = pz + fz * sternOffset + lz * lateralOffset;

            // Plumes upward and backward into the air
            const jetSpeed = 4.0 + spdAbs * 0.32;
            sp.vx = -fx * jetSpeed + (Math.random() - 0.5) * 3.5;
            sp.vy = 3.2 + Math.random() * (4.2 + spdAbs * 0.12);
            sp.vz = -fz * jetSpeed + (Math.random() - 0.5) * 3.5;

            sp.size = lerp(1.2, 2.2, Math.random());
            sp.alpha = 0.88;
            sp.life = 0;
            sp.maxLife = lerp(0.65, 1.15, Math.random());
            sp.isRooster = true;
          }
        }
      } else {
        // Catamaran bow spray
        const sprayCount = spdAbs > 8.0 ? 3 : 1;
        for (let k = 0; k < sprayCount; k++) {
          const side = Math.random() < 0.5 ? -1 : 1;
          const sp = this.sprays[this.sprayHead];
          this.sprayHead = (this.sprayHead + 1) % MAX_SPRAY;

          sp.x = px + fx * 5.6 + lx * side * 2.2;
          sp.y = -0.84;
          sp.z = pz + fz * 5.6 + lz * side * 2.2;
          sp.vx = lx * side * (3.0 + Math.random() * 3.0);
          sp.vy = 1.4 + Math.random() * 2.2;
          sp.vz = lz * side * (3.0 + Math.random() * 3.0);
          sp.size = 1.2;
          sp.alpha = 0.72;
          sp.life = 0;
          sp.maxLife = 0.85;
          sp.isRooster = false;
        }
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
          // Move wake quad with lateral wave drift
          q.x += q.vx * dt;
          q.z += q.vz * dt;
          q.vx *= Math.exp(-0.85 * dt);
          q.vz *= Math.exp(-0.85 * dt);

          q.alpha *= Math.exp(-1.35 * dt);
          q.size += q.growth * dt;
        }

        const hs = q.size / 2;
        const b = i * 12;
        // Vertex 0: top-left
        pos[b] = q.x - hs;     pos[b + 1] = q.y; pos[b + 2] = q.z - hs;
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

    // 2. Update spray & lateral water spill particles
    const sPos = this.sprayPos;
    const sAlpha = this.sprayAlpha;
    const sSize = this.spraySize;

    for (let i = 0; i < MAX_SPRAY; i++) {
      const s = this.sprays[i];
      if (s.alpha > 0.01) {
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;

        // Gravity pulls water down
        s.vy -= (14.5 + (s.isRooster ? 4.0 : 0)) * dt;
        // Atmospheric air resistance
        s.vx *= Math.exp(-1.75 * dt);
        s.vz *= Math.exp(-1.75 * dt);

        s.alpha *= Math.exp(-2.8 * dt);
        // Expand mist as droplet disperses
        s.size += 0.8 * dt;

        // Splashing back into river surface
        if (s.y < -0.89) {
          s.alpha *= 0.4;
          if (s.y < -0.95) s.alpha = 0;
        }

        const b = i * 3;
        sPos[b] = s.x;
        sPos[b + 1] = s.y;
        sPos[b + 2] = s.z;
        sAlpha[i] = s.alpha;
        sSize[i] = s.size;
      } else {
        sAlpha[i] = 0;
      }
    }

    this.sprayGeo.attributes.position.needsUpdate = true;
    this.sprayGeo.attributes.alpha.needsUpdate = true;
    this.sprayGeo.attributes.size.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.wakeMesh);
    this.scene.remove(this.sprayPoints);
    this.wakeGeo.dispose();
    this.sprayGeo.dispose();
  }
}
