// Crash Debris, Sparks & Vehicle Deformation FX System.
// Simulates visceral automotive collisions:
// - High-energy ricocheting incandescent sparks
// - 3D ballistic flying carbon fiber shards & bodywork fragments tumbling across tarmac
// - Shattered safety glass crystals (windshield & headlight fragmentation)
// - Crash impact steam & pulverized dust billow
// - Continuous radiator steam hissing and engine smoke on damaged vehicles

import * as THREE from 'three';
import { clamp, saturate } from '../../utils/math.js';

const MAX_SPARKS = 240;
const MAX_SHARDS = 64;
const MAX_GLASS = 160;
const MAX_DUST = 48;

export class CrashFX {
  constructor(scene, ground) {
    this.scene = scene;
    this.ground = ground;

    // ------------------------------------------------------------------------ 1. SPARKS
    const sparkGeo = new THREE.BufferGeometry();
    const sparkPos = new Float32Array(MAX_SPARKS * 3);
    const sparkScale = new Float32Array(MAX_SPARKS);
    const sparkCol = new Float32Array(MAX_SPARKS * 3);
    const sparkAlpha = new Float32Array(MAX_SPARKS);

    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3).setUsage(THREE.DynamicDrawUsage));
    sparkGeo.setAttribute('scale', new THREE.BufferAttribute(sparkScale, 1).setUsage(THREE.DynamicDrawUsage));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3).setUsage(THREE.DynamicDrawUsage));
    sparkGeo.setAttribute('alpha', new THREE.BufferAttribute(sparkAlpha, 1).setUsage(THREE.DynamicDrawUsage));

    // Procedural bright point glow texture
    const sparkCanvas = document.createElement('canvas');
    sparkCanvas.width = 64;
    sparkCanvas.height = 64;
    const sCtx = sparkCanvas.getContext('2d');
    const sGrad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    sGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    sGrad.addColorStop(0.2, 'rgba(255, 230, 140, 0.95)');
    sGrad.addColorStop(0.5, 'rgba(255, 110, 20, 0.65)');
    sGrad.addColorStop(0.85, 'rgba(220, 40, 0, 0.2)');
    sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 64, 64);
    const sparkTex = new THREE.CanvasTexture(sparkCanvas);

    const sparkMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { tSprite: { value: sparkTex } },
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
          gl_PointSize = scale * (260.0 / -mvPos.z);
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

    this.sparksPoints = new THREE.Points(sparkGeo, sparkMat);
    this.sparksPoints.frustumCulled = false;
    scene.add(this.sparksPoints);

    this.sparks = [];
    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparks.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, scale: 0.1, r: 1, g: 0.8, b: 0.3, alpha: 0, life: 0, maxLife: 0.5 });
    }

    // ------------------------------------------------------------------------ 2. 3D CARBON & BODY SHARDS
    // Irregular faceted shard geometry
    const shardShape = new THREE.BufferGeometry();
    const vertices = new Float32Array([
      // Front face
      -0.08, -0.04,  0.012,
       0.09, -0.03,  0.014,
       0.03,  0.06,  0.008,
      // Back face
      -0.08, -0.04, -0.012,
       0.03,  0.06, -0.008,
       0.09, -0.03, -0.014,
      // Left side
      -0.08, -0.04, -0.012,
      -0.08, -0.04,  0.012,
       0.03,  0.06,  0.008,
       0.03,  0.06,  0.008,
       0.03,  0.06, -0.008,
      -0.08, -0.04, -0.012,
      // Bottom side
      -0.08, -0.04, -0.012,
       0.09, -0.03, -0.014,
       0.09, -0.03,  0.014,
       0.09, -0.03,  0.014,
      -0.08, -0.04,  0.012,
      -0.08, -0.04, -0.012,
    ]);
    shardShape.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    shardShape.computeVertexNormals();

    const shardMat = new THREE.MeshStandardMaterial({
      roughness: 0.32,
      metalness: 0.65,
      side: THREE.DoubleSide,
    });

    this.shardsMesh = new THREE.InstancedMesh(shardShape, shardMat, MAX_SHARDS);
    this.shardsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shardsMesh.castShadow = true;
    this.shardsMesh.frustumCulled = false;
    scene.add(this.shardsMesh);

    this.shards = [];
    for (let i = 0; i < MAX_SHARDS; i++) {
      this.shards.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        wx: 0,
        wy: 0,
        wz: 0,
        sx: 1,
        sy: 1,
        sz: 1,
        life: 0,
        maxLife: 6.0,
        color: new THREE.Color(0x111215),
      });
    }

    // ------------------------------------------------------------------------ 3. SHATTERED SAFETY GLASS
    const glassGeo = new THREE.BufferGeometry();
    const glassPos = new Float32Array(MAX_GLASS * 3);
    const glassScale = new Float32Array(MAX_GLASS);
    const glassAlpha = new Float32Array(MAX_GLASS);

    glassGeo.setAttribute('position', new THREE.BufferAttribute(glassPos, 3).setUsage(THREE.DynamicDrawUsage));
    glassGeo.setAttribute('scale', new THREE.BufferAttribute(glassScale, 1).setUsage(THREE.DynamicDrawUsage));
    glassGeo.setAttribute('alpha', new THREE.BufferAttribute(glassAlpha, 1).setUsage(THREE.DynamicDrawUsage));

    // Sparkling crystalline texture
    const glassCanvas = document.createElement('canvas');
    glassCanvas.width = 32;
    glassCanvas.height = 32;
    const gCtx = glassCanvas.getContext('2d');
    const gGrad = gCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gGrad.addColorStop(0.35, 'rgba(190, 240, 255, 0.9)');
    gGrad.addColorStop(0.75, 'rgba(120, 210, 255, 0.35)');
    gGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    gCtx.fillStyle = gGrad;
    gCtx.fillRect(0, 0, 32, 32);
    const glassTex = new THREE.CanvasTexture(glassCanvas);

    const glassMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { tSprite: { value: glassTex } },
      vertexShader: /* glsl */ `
        attribute float scale;
        attribute float alpha;
        varying float vAlpha;
        void main() {
          vAlpha = alpha;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = scale * (220.0 / -mvPos.z);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tSprite;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.01) discard;
          vec4 tex = texture2D(tSprite, gl_PointCoord);
          gl_FragColor = vec4(vec3(0.85, 0.95, 1.0) * tex.rgb, tex.a * vAlpha);
        }
      `,
    });

    this.glassPoints = new THREE.Points(glassGeo, glassMat);
    this.glassPoints.frustumCulled = false;
    scene.add(this.glassPoints);

    this.glass = [];
    for (let i = 0; i < MAX_GLASS; i++) {
      this.glass.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, scale: 0.08, alpha: 0, life: 0, maxLife: 3.0 });
    }

    // ------------------------------------------------------------------------ 4. IMPACT DUST & RADIATOR STEAM
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(MAX_DUST * 3);
    const dustScale = new Float32Array(MAX_DUST);
    const dustCol = new Float32Array(MAX_DUST * 3);
    const dustAlpha = new Float32Array(MAX_DUST);

    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3).setUsage(THREE.DynamicDrawUsage));
    dustGeo.setAttribute('scale', new THREE.BufferAttribute(dustScale, 1).setUsage(THREE.DynamicDrawUsage));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3).setUsage(THREE.DynamicDrawUsage));
    dustGeo.setAttribute('alpha', new THREE.BufferAttribute(dustAlpha, 1).setUsage(THREE.DynamicDrawUsage));

    // Soft billow smoke puff texture
    const dCanvas = document.createElement('canvas');
    dCanvas.width = 64;
    dCanvas.height = 64;
    const dCtx = dCanvas.getContext('2d');
    const dGrad = dCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    dGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    dGrad.addColorStop(0.35, 'rgba(220, 220, 220, 0.55)');
    dGrad.addColorStop(0.7, 'rgba(170, 170, 170, 0.18)');
    dGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    dCtx.fillStyle = dGrad;
    dCtx.fillRect(0, 0, 64, 64);
    const dustTex = new THREE.CanvasTexture(dCanvas);

    const dustMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { tSprite: { value: dustTex } },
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
          gl_PointSize = scale * (320.0 / -mvPos.z);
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

    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.dustPoints.frustumCulled = false;
    scene.add(this.dustPoints);

    this.dust = [];
    for (let i = 0; i < MAX_DUST; i++) {
      this.dust.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, scale: 0.3, maxScale: 1.8, r: 0.9, g: 0.9, b: 0.9, alpha: 0, life: 0, maxLife: 1.2 });
    }

    // Temporary matrix objects
    this._mat = new THREE.Matrix4();
    this._quat = new THREE.Quaternion();
    this._euler = new THREE.Euler();
    this._scale = new THREE.Vector3();
    this._pos = new THREE.Vector3();
    this._steamTimer = 0;
  }

  /**
   * Spawn explosive crash debris, sparks, shards, glass, and dust at collision impact point.
   */
  spawnImpact(hitX, hitY, hitZ, nx, nz, carVx, carVz, strength, carColor = null, carType = 'car') {
    const s = clamp(strength / 15, 0.4, 2.5);
    const numSparks = Math.min(MAX_SPARKS, Math.floor(25 * s));
    const numShards = Math.min(MAX_SHARDS, Math.floor(9 * s));
    const numGlass = Math.min(MAX_GLASS, Math.floor(18 * s));
    const numDust = Math.min(MAX_DUST, Math.floor(7 * s));

    // Vehicle color conversion
    let colHex = typeof carColor === 'number' ? carColor : (carColor?.getHex ? carColor.getHex() : 0x1a75eb);
    if (!colHex || colHex === 0xffffff) colHex = carType === 'bugatti' ? 0x1a75eb : 0xdc141a;

    // 1. SPARKS: spray outward along collision plane + vehicle momentum
    for (let i = 0; i < numSparks; i++) {
      const p = this.sparks.find((item) => !item.active);
      if (!p) break;
      p.active = true;
      p.x = hitX + (Math.random() - 0.5) * 0.2;
      p.y = hitY + (Math.random() - 0.5) * 0.2;
      p.z = hitZ + (Math.random() - 0.5) * 0.2;

      // Cone spray away from obstacle normal with momentum carry
      const spd = 8 + Math.random() * 24 * s;
      const angle = (Math.random() - 0.5) * 1.6;
      const reflX = nx * Math.cos(angle) + nz * Math.sin(angle);
      const reflZ = nz * Math.cos(angle) - nx * Math.sin(angle);

      p.vx = reflX * spd + carVx * 0.45 + (Math.random() - 0.5) * 4;
      p.vy = 2 + Math.random() * 12 * s;
      p.vz = reflZ * spd + carVz * 0.45 + (Math.random() - 0.5) * 4;

      p.scale = 0.18 + Math.random() * 0.22;
      p.r = 1.0;
      p.g = 0.55 + Math.random() * 0.45;
      p.b = 0.1 + Math.random() * 0.25;
      p.alpha = 1.0;
      p.life = 0;
      p.maxLife = 0.25 + Math.random() * 0.45;
    }

    // 2. 3D CARBON & BODY SHARDS: fly outward, tumble, and bounce onto tarmac
    for (let i = 0; i < numShards; i++) {
      const sh = this.shards.find((item) => !item.active);
      if (!sh) break;
      sh.active = true;
      sh.x = hitX + (Math.random() - 0.5) * 0.3;
      sh.y = hitY + (Math.random() - 0.5) * 0.25;
      sh.z = hitZ + (Math.random() - 0.5) * 0.3;

      const fSpd = 5 + Math.random() * 16 * s;
      sh.vx = nx * fSpd + carVx * 0.5 + (Math.random() - 0.5) * 8;
      sh.vy = 3 + Math.random() * 10 * s;
      sh.vz = nz * fSpd + carVz * 0.5 + (Math.random() - 0.5) * 8;

      sh.rx = Math.random() * Math.PI * 2;
      sh.ry = Math.random() * Math.PI * 2;
      sh.rz = Math.random() * Math.PI * 2;
      sh.wx = (Math.random() - 0.5) * 22;
      sh.wy = (Math.random() - 0.5) * 22;
      sh.wz = (Math.random() - 0.5) * 22;

      const sz = 0.7 + Math.random() * 1.2;
      sh.sx = sz * (0.8 + Math.random() * 0.5);
      sh.sy = sz * (0.8 + Math.random() * 0.5);
      sh.sz = sz * (0.8 + Math.random() * 0.5);

      sh.life = 0;
      sh.maxLife = 5.0 + Math.random() * 4.0;

      // 60% carbon fiber black weave, 40% vehicle body paint color
      if (Math.random() < 0.6) {
        sh.color.setHex(0x141518);
      } else {
        sh.color.setHex(colHex);
      }
    }

    // 3. SHATTERED SAFETY GLASS
    for (let i = 0; i < numGlass; i++) {
      const g = this.glass.find((item) => !item.active);
      if (!g) break;
      g.active = true;
      g.x = hitX + (Math.random() - 0.5) * 0.35;
      g.y = hitY + (Math.random() - 0.5) * 0.35;
      g.z = hitZ + (Math.random() - 0.5) * 0.35;

      const gSpd = 6 + Math.random() * 20 * s;
      g.vx = nx * gSpd + carVx * 0.4 + (Math.random() - 0.5) * 9;
      g.vy = 2.5 + Math.random() * 11 * s;
      g.vz = nz * gSpd + carVz * 0.4 + (Math.random() - 0.5) * 9;

      g.scale = 0.10 + Math.random() * 0.16;
      g.alpha = 1.0;
      g.life = 0;
      g.maxLife = 2.5 + Math.random() * 2.0;
    }

    // 4. CRASH DUST & RADIATOR STEAM BILLOW
    for (let i = 0; i < numDust; i++) {
      const d = this.dust.find((item) => !item.active);
      if (!d) break;
      d.active = true;
      d.x = hitX + (Math.random() - 0.5) * 0.4;
      d.y = hitY + (Math.random() - 0.5) * 0.3;
      d.z = hitZ + (Math.random() - 0.5) * 0.4;

      d.vx = nx * (2 + Math.random() * 6) + carVx * 0.2 + (Math.random() - 0.5) * 3;
      d.vy = 1.5 + Math.random() * 4.5;
      d.vz = nz * (2 + Math.random() * 6) + carVz * 0.2 + (Math.random() - 0.5) * 3;

      d.scale = 0.4 + Math.random() * 0.3;
      d.maxScale = 2.0 + Math.random() * 2.2 * s;
      d.alpha = 0.85;
      d.r = 0.88 + (Math.random() - 0.5) * 0.1;
      d.g = 0.86 + (Math.random() - 0.5) * 0.1;
      d.b = 0.84 + (Math.random() - 0.5) * 0.1;
      d.life = 0;
      d.maxLife = 0.9 + Math.random() * 0.7;
    }
  }

  /**
   * Spawn damaged radiator hissing steam / dark smoke from crumpled hood.
   */
  updateVehicleDamageFX(dt, vehicle) {
    if (!vehicle || !vehicle.damage || vehicle.damage < 0.28) return;
    this._steamTimer += dt;
    if (this._steamTimer < 0.08) return;
    this._steamTimer = 0;

    const fx = Math.sin(vehicle.heading);
    const fz = Math.cos(vehicle.heading);
    const noseX = vehicle.pos.x + fx * (vehicle.halfLength * 0.88);
    const noseZ = vehicle.pos.z + fz * (vehicle.halfLength * 0.88);
    const noseY = vehicle.pos.y + 0.62;

    const d = this.dust.find((item) => !item.active);
    if (d) {
      d.active = true;
      d.x = noseX + (Math.random() - 0.5) * 0.35;
      d.y = noseY;
      d.z = noseZ + (Math.random() - 0.5) * 0.35;

      d.vx = fx * (vehicle.vf * 0.3) + (Math.random() - 0.5) * 1.2;
      d.vy = 1.2 + Math.random() * 2.2;
      d.vz = fz * (vehicle.vf * 0.3) + (Math.random() - 0.5) * 1.2;

      d.scale = 0.25;
      d.maxScale = 1.4 + vehicle.damage * 1.2;
      d.alpha = 0.75;
      d.life = 0;
      d.maxLife = 0.8 + Math.random() * 0.5;

      if (vehicle.damage > 0.65 && Math.random() < 0.5) {
        // Dark acrid engine oil smoke
        d.r = d.g = d.b = 0.18 + Math.random() * 0.1;
      } else {
        // White radiator steam
        d.r = d.g = d.b = 0.92;
      }
    }
  }

  /**
   * Step particle and shard simulation forward each frame.
   */
  update(dt) {
    // 1. UPDATE SPARKS
    const sGeo = this.sparksPoints.geometry;
    const sPos = sGeo.attributes.position.array;
    const sScale = sGeo.attributes.scale.array;
    const sCol = sGeo.attributes.color.array;
    const sAlpha = sGeo.attributes.alpha.array;

    for (let i = 0; i < MAX_SPARKS; i++) {
      const p = this.sparks[i];
      if (!p.active) {
        sAlpha[i] = 0;
        continue;
      }

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        sAlpha[i] = 0;
        continue;
      }

      p.vy -= 18.0 * dt; // gravity
      p.vx *= 0.97;
      p.vz *= 0.97;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      // Ground bounce
      const groundH = this.ground ? this.ground.height(p.x, p.z, p.y, 0.4) : 0;
      if (p.y <= groundH + 0.05) {
        p.y = groundH + 0.05;
        p.vy = -p.vy * 0.42;
        p.vx *= 0.72;
        p.vz *= 0.72;
      }

      const progress = p.life / p.maxLife;
      p.alpha = 1.0 - progress;

      const idx3 = i * 3;
      sPos[idx3] = p.x;
      sPos[idx3 + 1] = p.y;
      sPos[idx3 + 2] = p.z;
      sScale[i] = p.scale * (1.0 - progress * 0.4);
      sCol[idx3] = p.r;
      sCol[idx3 + 1] = p.g * (1.0 - progress * 0.6); // cools from gold to red
      sCol[idx3 + 2] = p.b * (1.0 - progress * 0.9);
      sAlpha[i] = p.alpha;
    }

    sGeo.attributes.position.needsUpdate = true;
    sGeo.attributes.scale.needsUpdate = true;
    sGeo.attributes.color.needsUpdate = true;
    sGeo.attributes.alpha.needsUpdate = true;

    // 2. UPDATE 3D CARBON & BODY SHARDS
    let activeShards = 0;
    for (let i = 0; i < MAX_SHARDS; i++) {
      const sh = this.shards[i];
      if (!sh.active) {
        this._scale.set(0, 0, 0);
        this._mat.makeScale(0, 0, 0);
        this.shardsMesh.setMatrixAt(i, this._mat);
        continue;
      }

      sh.life += dt;
      if (sh.life >= sh.maxLife) {
        sh.active = false;
        this._mat.makeScale(0, 0, 0);
        this.shardsMesh.setMatrixAt(i, this._mat);
        continue;
      }

      activeShards++;
      const groundH = this.ground ? this.ground.height(sh.x, sh.z, sh.y, 0.5) : 0;

      if (sh.y > groundH + 0.04) {
        sh.vy -= 16.0 * dt; // gravity
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.z += sh.vz * dt;

        sh.rx += sh.wx * dt;
        sh.ry += sh.wy * dt;
        sh.rz += sh.wz * dt;
      } else {
        // Resting / skidding on tarmac
        sh.y = groundH + 0.04;
        sh.vy = -sh.vy * 0.32;
        sh.vx *= 0.88;
        sh.vz *= 0.88;
        sh.wx *= 0.85;
        sh.wy *= 0.85;
        sh.wz *= 0.85;
        sh.x += sh.vx * dt;
        sh.z += sh.vz * dt;
      }

      // Smooth fade out in final 1.5 seconds
      const remain = sh.maxLife - sh.life;
      const fadeScale = remain < 1.5 ? remain / 1.5 : 1.0;

      this._pos.set(sh.x, sh.y, sh.z);
      this._euler.set(sh.rx, sh.ry, sh.rz, 'YXZ');
      this._quat.setFromEuler(this._euler);
      this._scale.set(sh.sx * fadeScale, sh.sy * fadeScale, sh.sz * fadeScale);
      this._mat.compose(this._pos, this._quat, this._scale);

      this.shardsMesh.setMatrixAt(i, this._mat);
      this.shardsMesh.setColorAt(i, sh.color);
    }

    if (activeShards > 0) {
      this.shardsMesh.instanceMatrix.needsUpdate = true;
      if (this.shardsMesh.instanceColor) this.shardsMesh.instanceColor.needsUpdate = true;
    }

    // 3. UPDATE SAFETY GLASS
    const gGeo = this.glassPoints.geometry;
    const gPos = gGeo.attributes.position.array;
    const gScale = gGeo.attributes.scale.array;
    const gAlpha = gGeo.attributes.alpha.array;

    for (let i = 0; i < MAX_GLASS; i++) {
      const g = this.glass[i];
      if (!g.active) {
        gAlpha[i] = 0;
        continue;
      }

      g.life += dt;
      if (g.life >= g.maxLife) {
        g.active = false;
        gAlpha[i] = 0;
        continue;
      }

      g.vy -= 14.0 * dt;
      g.vx *= 0.98;
      g.vz *= 0.98;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;

      const groundH = this.ground ? this.ground.height(g.x, g.z, g.y, 0.4) : 0;
      if (g.y <= groundH + 0.03) {
        g.y = groundH + 0.03;
        g.vy = -g.vy * 0.28;
        g.vx *= 0.85;
        g.vz *= 0.85;
      }

      const progress = g.life / g.maxLife;
      g.alpha = progress < 0.7 ? 1.0 : (1.0 - progress) / 0.3;

      const idx3 = i * 3;
      gPos[idx3] = g.x;
      gPos[idx3 + 1] = g.y;
      gPos[idx3 + 2] = g.z;
      gScale[i] = g.scale * (1.0 - progress * 0.25);
      gAlpha[i] = g.alpha;
    }

    gGeo.attributes.position.needsUpdate = true;
    gGeo.attributes.scale.needsUpdate = true;
    gGeo.attributes.alpha.needsUpdate = true;

    // 4. UPDATE IMPACT DUST & STEAM
    const dGeo = this.dustPoints.geometry;
    const dPos = dGeo.attributes.position.array;
    const dScale = dGeo.attributes.scale.array;
    const dCol = dGeo.attributes.color.array;
    const dAlpha = dGeo.attributes.alpha.array;

    for (let i = 0; i < MAX_DUST; i++) {
      const d = this.dust[i];
      if (!d.active) {
        dAlpha[i] = 0;
        continue;
      }

      d.life += dt;
      if (d.life >= d.maxLife) {
        d.active = false;
        dAlpha[i] = 0;
        continue;
      }

      d.vy += 0.8 * dt; // slight thermal updraft
      d.vx *= 0.94;
      d.vz *= 0.94;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;

      const progress = d.life / d.maxLife;
      const curScale = THREE.MathUtils.lerp(d.scale, d.maxScale, Math.sqrt(progress));
      d.alpha = (1.0 - progress) * (1.0 - progress) * 0.75;

      const idx3 = i * 3;
      dPos[idx3] = d.x;
      dPos[idx3 + 1] = d.y;
      dPos[idx3 + 2] = d.z;
      dScale[i] = curScale;
      dCol[idx3] = d.r;
      dCol[idx3 + 1] = d.g;
      dCol[idx3 + 2] = d.b;
      dAlpha[i] = d.alpha;
    }

    dGeo.attributes.position.needsUpdate = true;
    dGeo.attributes.scale.needsUpdate = true;
    dGeo.attributes.color.needsUpdate = true;
    dGeo.attributes.alpha.needsUpdate = true;
  }

  dispose() {
    this.sparksPoints.geometry.dispose();
    this.sparksPoints.material.dispose();
    this.scene.remove(this.sparksPoints);

    this.shardsMesh.geometry.dispose();
    this.shardsMesh.material.dispose();
    this.scene.remove(this.shardsMesh);

    this.glassPoints.geometry.dispose();
    this.glassPoints.material.dispose();
    this.scene.remove(this.glassPoints);

    this.dustPoints.geometry.dispose();
    this.dustPoints.material.dispose();
    this.scene.remove(this.dustPoints);
  }
}
