// Bugatti Chiron Active Rear Wing & Airbrake System.
// Replicates real Chiron active aerodynamics:
// - Retracted / Flush in city / park mode (< 60 km/h)
// - Handling Mode (+22cm lift, +12° downforce angle at 65-360 km/h)
// - Top Speed Mode (+6cm low-drag slipstream profile at 360+ km/h or 300+ km/h WOT)
// - Airbrake Mode (+26cm lift, explosive +80° vertical airbrake under hard braking > 55 km/h)

import * as THREE from 'three';
import { clamp, damp } from '../../utils/math.js';

export class ActiveWing {
  constructor(scene) {
    this.scene = scene;

    // Root world container
    this.root = new THREE.Group();
    this.root.name = 'BugattiActiveWing';

    // Base deck reference coordinates on vehicle chassis (where pistons mount)
    this.baseY = 0.825;
    this.baseZ = -2.12;

    // Materials
    this.materials = {
      blade: new THREE.MeshPhysicalMaterial({
        color: 0x051233, // Atlantic Deep Blue clearcoat
        roughness: 0.18,
        metalness: 0.45,
        clearcoat: 0.98,
        clearcoatRoughness: 0.06,
      }),
      carbon: new THREE.MeshStandardMaterial({
        color: 0x101114, // Exposed weave carbon fiber
        roughness: 0.42,
        metalness: 0.35,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: 0xe6eaf0, // Polished mirror chrome hydraulic piston
        roughness: 0.06,
        metalness: 0.98,
      }),
      titanium: new THREE.MeshStandardMaterial({
        color: 0x6e737d, // Titanium hydraulic actuator cylinder
        roughness: 0.32,
        metalness: 0.85,
      }),
    };

    // 1. CARRIAGE (Wing blade + endplates + center fin, moves up/down & pitches)
    this.carriage = new THREE.Group();
    this.root.add(this.carriage);

    // Main aerofoil wing blade (1.58m span, 0.28m chord)
    const bladeGeo = new THREE.BoxGeometry(1.58, 0.032, 0.28);
    const bladeMesh = new THREE.Mesh(bladeGeo, this.materials.blade);
    bladeMesh.castShadow = true;
    bladeMesh.receiveShadow = true;
    this.carriage.add(bladeMesh);

    // Underside carbon plate
    const underGeo = new THREE.BoxGeometry(1.56, 0.008, 0.26);
    const underMesh = new THREE.Mesh(underGeo, this.materials.carbon);
    underMesh.position.y = -0.016;
    this.carriage.add(underMesh);

    // Aerodynamic carbon endplates on tips
    const endplateGeo = new THREE.BoxGeometry(0.016, 0.09, 0.29);
    for (const s of [1, -1]) {
      const endplate = new THREE.Mesh(endplateGeo, this.materials.carbon);
      endplate.position.set(s * 0.79, 0.015, 0);
      endplate.castShadow = true;
      this.carriage.add(endplate);
    }

    // Central dorsal spine continuity ridge
    const spineGeo = new THREE.BoxGeometry(0.022, 0.038, 0.28);
    const spineMesh = new THREE.Mesh(spineGeo, this.materials.chrome);
    spineMesh.position.y = 0.022;
    this.carriage.add(spineMesh);

    // Underside hydraulic mount brackets
    const bracketGeo = new THREE.BoxGeometry(0.036, 0.04, 0.06);
    for (const s of [1, -1]) {
      const bracket = new THREE.Mesh(bracketGeo, this.materials.titanium);
      bracket.position.set(s * 0.35, -0.025, 0);
      this.carriage.add(bracket);
    }

    // 2. HYDRAULIC STRUTS (Telescoping rams connecting car body deck to wing)
    this.struts = [];
    for (const s of [1, -1]) {
      const strutGroup = new THREE.Group();
      strutGroup.position.set(s * 0.35, this.baseY - 0.02, this.baseZ + 0.02);

      // Lower cylinder sleeve
      const sleeveGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.16, 12);
      sleeveGeo.translate(0, 0.08, 0);
      const sleeve = new THREE.Mesh(sleeveGeo, this.materials.titanium);
      sleeve.castShadow = true;
      strutGroup.add(sleeve);

      // Inner telescoping mirror chrome piston
      const pistonGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.28, 12);
      pistonGeo.translate(0, 0.14, 0);
      const piston = new THREE.Mesh(pistonGeo, this.materials.chrome);
      piston.castShadow = true;
      strutGroup.add(piston);

      this.root.add(strutGroup);
      this.struts.push({ group: strutGroup, sleeve, piston, side: s });
    }

    scene.add(this.root);

    // Current animated states
    this.currentLift = 0; // 0..0.26m
    this.currentPitch = 0; // 0..1.396 rad (80°)
    this.airbrakeFactor = 0; // 0..1
    this.isAirbraking = false;
    this.extraDrag = 0;
    this.mode = 'retracted'; // 'retracted' | 'handling' | 'top_speed' | 'airbrake'
    this._airbrakeSoundTriggered = false;

    // Temporary math helpers
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._quat = new THREE.Quaternion();
  }

  /**
   * Update wing state based on vehicle physics.
   */
  update(dt, kmh, brakeLight, accel, throttle, audio) {
    let targetLift = 0;
    let targetPitch = 0; // relative to rear deck baseline
    let mode = 'retracted';

    const deckAngle = 0.06; // baseline rear deck taper (~3.5°)

    if (brakeLight > 0.40 && kmh > 50) {
      // 🔥 AIRBRAKE MODE: Explosive +80° tilt!
      mode = 'airbrake';
      targetLift = 0.26;
      targetPitch = 1.396; // 80° vertical airbrake wall!
      this.isAirbraking = true;
      this.airbrakeFactor = clamp((kmh - 50) / 100, 0.4, 1.0);
      this.extraDrag = 0.38 * this.airbrakeFactor;

      if (!this._airbrakeSoundTriggered && kmh > 90) {
        audio?.airbrake?.(this.airbrakeFactor);
        this._airbrakeSoundTriggered = true;
      }
    } else {
      this.isAirbraking = false;
      this.airbrakeFactor = 0;
      this.extraDrag = 0;
      this._airbrakeSoundTriggered = false;

      if (kmh >= 360 || (kmh >= 290 && throttle > 0.8)) {
        // TOP SPEED MODE: low drag slipstream
        mode = 'top_speed';
        targetLift = 0.055;
        targetPitch = 0.045; // ~2.5° minimal drag
      } else if (kmh >= 65) {
        // HANDLING / DOWNFORCE MODE
        mode = 'handling';
        targetLift = 0.22;
        targetPitch = 0.21; // ~12° downforce angle
      } else {
        // RETRACTED / FLUSH IN CRADLE
        mode = 'retracted';
        targetLift = 0;
        targetPitch = 0;
      }
    }
    this.mode = mode;

    // Smooth actuation: airbrake snaps up fast (rate 12), relaxes down smoothly (rate 4)
    const liftRate = this.isAirbraking ? 14 : 4.5;
    const pitchRate = this.isAirbraking ? 16 : 4.0;
    this.currentLift = damp(this.currentLift, targetLift, liftRate, dt);
    this.currentPitch = damp(this.currentPitch, targetPitch, pitchRate, dt);

    // Update carriage local transform
    const curLift = this.currentLift;
    const curPitch = deckAngle + this.currentPitch;

    // Elevation shifts slightly backward as struts extend
    const forwardShift = -curLift * 0.22;
    this.carriage.position.set(0, this.baseY + curLift, this.baseZ + forwardShift);
    this.carriage.rotation.x = curPitch;

    // Articulate hydraulic struts to connect deck base to carriage mount brackets
    const mountLocalY = this.baseY + curLift - 0.025 * Math.cos(curPitch);
    const mountLocalZ = this.baseZ + forwardShift + 0.025 * Math.sin(curPitch);

    for (const st of this.struts) {
      const bx = st.side * 0.35;
      const by = this.baseY - 0.02;
      const bz = this.baseZ + 0.02;

      const dy = mountLocalY - by;
      const dz = mountLocalZ - bz;
      const dist = Math.hypot(dy, dz);
      const angle = Math.atan2(-dz, dy); // tilt around lateral axis

      st.group.rotation.x = angle;
      // Scale piston rod extension
      const ext = clamp(dist / 0.16, 0.45, 2.4);
      st.piston.scale.set(1, ext, 1);
    }
  }

  /**
   * Sync active wing root transform with vehicle chassis in world space.
   */
  sync(x, y, z, heading, pitch, roll) {
    this.root.position.set(x, y, z);
    this._euler.set(-pitch, heading, roll, 'YXZ');
    this.root.quaternion.setFromEuler(this._euler);
  }

  setVisible(visible) {
    this.root.visible = visible;
  }

  dispose() {
    for (const m of Object.values(this.materials)) {
      m.dispose();
    }
    this.scene.remove(this.root);
  }
}
