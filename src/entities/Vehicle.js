// A vehicle the player can drive. Arcade handling: a bicycle model for yaw, momentum carried
// in world space so the tail steps out when grip runs out, progressive power and drag.

import * as THREE from 'three';
import { VEHICLES, baseType } from './vehicles/specs.js';
import { clamp, damp, lerp, saturate } from '../utils/math.js';
import { ActiveWing } from './vehicles/ActiveWing.js';

const GRAVITY = 16;
const _hit = { nx: 0, nz: 0, depth: 0, tag: '' };
const _pt = { x: 0, z: 0 };

export class Vehicle {
  constructor(game, type, x, z, heading, colour, variant = -1) {
    this.game = game;
    this.type = baseType(type);
    this.spec = VEHICLES[this.type];
    this.visual = game.vehicles.create(this.type, colour, variant);
    this.model = this.visual.model;
    this.colour = colour;
    this.isBoat = !!this.spec.isBoat;
    this.pos = new THREE.Vector3(x, 0, z);
    this.pos.y = this.isBoat
      ? (game.world?.terrain?.waterLevel ?? -0.9) + (this.type === 'water_metro' ? -0.22 : -0.12)
      : game.world.ground.height(x, z, 0.5);
    this.heading = heading;
    this.vx = 0; // world-space velocity
    this.vz = 0;
    this.vy = 0;
    this.vf = 0; // forward speed
    this.vl = 0; // sideways speed (+ = to the left)
    this.yawRate = 0;
    this.steer = 0;
    this.pitch = 0;
    this.roll = 0;
    this.bodyPitch = 0;
    this.bodyRoll = 0;
    this.spin = 0;
    this.brakeLight = 0;
    this.airborne = false;
    this.occupied = false;
    this.slip = 0;
    this.lastImpact = 0;
    this.accel = 0;
    this.radius = this.spec.radius;
    this.halfLength = this.model.size.length / 2;
    this.height = this.model.size.height;
    this.twoWheeler = !!this.model.twoWheeler;
    this.illumination = false;
    this.sleeping = true;

    // Vehicle damage and visual deformation
    this.damage = 0;
    this.deform = { squashX: 1, squashY: 1, squashZ: 1, pitch: 0, roll: 0, yaw: 0, dentX: 0, dentZ: 0 };

    // Driving feel & control enhancements: TCS, Launch Control & 2nd-order suspension
    this.tcs = 'sport'; // 'sport' (TCS Active - max grip) | 'drift' (TCS Off - pro drift / burnouts)
    this.launchArmed = false;
    this.launchTimer = 0;
    this.launchSpool = 0; // 0..1 spool progress
    this.launchCatapult = 0; // remaining catapult impulse duration
    this.counterSteerAssist = 0;
    this.suspPitch = 0;
    this.suspPitchVel = 0;
    this.suspRoll = 0;
    this.suspRollVel = 0;

    // Active rear wing & 80° airbrake for Bugatti Chiron
    this.activeWing = null;
    if (this.type === 'bugatti' && (!this.visual || this.visual.variant === 0)) {
      this.activeWing = new ActiveWing(this.game.scene);
    }

    this.sync();
  }

  toggleTCS() {
    this.tcs = this.tcs === 'sport' ? 'drift' : 'sport';
    return this.tcs;
  }

  get speed() {
    return Math.hypot(this.vx, this.vz);
  }

  get kmh() {
    return Math.abs(this.vf) * 3.6;
  }

  forward(out) {
    out.x = Math.sin(this.heading);
    out.z = Math.cos(this.heading);
    return out;
  }

  /** controls: { throttle -1..1, throttleAxis 0..1, brakeAxis 0..1, steer -1..1 (+ = left), handbrake bool } or null when parked. */
  update(dt, controls) {
    const spec = this.spec;
    const g = this.game.world.ground;
    const throttle = controls ? controls.throttle : 0;
    const gasIn = controls ? (controls.throttleAxis ?? (controls.throttle > 0 ? controls.throttle : 0)) : 0;
    const brakeIn = controls ? (controls.brakeAxis ?? (controls.throttle < 0 ? -controls.throttle : 0)) : 0;
    let steerIn = controls ? controls.steer : 0;
    const handbrake = controls ? controls.handbrake : !this.occupied;

    if (!controls && this.speed < 0.05 && !this.airborne) {
      if (!this.sleeping) {
        this.vx = this.vz = this.vf = this.vl = 0;
        this.brakeLight = 0;
        this.visual.setLights(0, 0);
        this.sync();
        this.sleeping = true;
      }
      return;
    }
    this.sleeping = false;

    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    const lx = fz; // left
    const lz = -fx;
    let vf = this.vx * fx + this.vz * fz;
    let vl = this.vx * lx + this.vz * lz;
    const speedAbs = Math.abs(vf);
    const inWater = this.game.world.terrain.waterDistance(this.pos.x, this.pos.z) < -1 && this.pos.y < -0.3;

    if (this.isBoat) {
      // ---- Aquatic Watercraft Hydrodynamics (Kochi Water Metro & Speedboat)
      let a = 0;
      let braking = false;

      // 1. Water thrust & drag
      if (throttle > 0) {
        const powerCurve = 1 - saturate(vf / spec.top) ** 1.8;
        a = spec.accel * throttle * powerCurve;
      } else if (throttle < 0) {
        if (vf > 0.4) {
          a = spec.brake * throttle;
          braking = true;
        } else {
          a = spec.accel * 0.75 * throttle * (1 - saturate(-vf / spec.reverse));
        }
      }

      // Planing stepped-hull dynamics: as the boat climbs on plane, hydrodynamic lift cuts drag by up to 78%
      const isPlaning = this.type === 'speedboat' && speedAbs > 8.0;
      const planingFactor = isPlaning ? lerp(1.0, 0.22, saturate((speedAbs - 8.0) / 22.0)) : 1.0;
      const baseHydroDrag = (spec.hydroDrag ?? 0.003) * planingFactor;
      const linearDrag = (0.12 + (this.type === 'water_metro' ? 0.35 : 0.04 * planingFactor)) * Math.abs(vf);
      const waterDrag = baseHydroDrag * vf * vf + linearDrag;
      const resist = (waterDrag + (handbrake ? 8.0 : 0)) * dt;
      vf += a * dt;
      if (Math.abs(vf) <= resist && throttle === 0) vf = 0;
      else vf -= Math.sign(vf) * Math.min(Math.abs(vf), resist);

      // 2. Rudder & Stern Azimuthing Steering with Progressive High-Speed Stability
      const speedRatio = saturate(speedAbs / 60.0);
      const lock = spec.steer * lerp(0.85, 0.18, speedRatio);
      this.steer = damp(this.steer, steerIn * lock, 7.5, dt);
      let yawRate = (vf / spec.wheelbase) * Math.tan(this.steer);
      // Low-speed pod thruster turning
      if (speedAbs < 1.8 && Math.abs(steerIn) > 0.05 && Math.abs(throttle) > 0.02) {
        yawRate += steerIn * 0.45 * Math.sign(throttle || 1);
      }
      // Progressive yaw rate limit to prevent unrealistic high-speed twitchiness/spins
      const maxYaw = lerp(2.2, 0.95, speedRatio);
      yawRate = clamp(yawRate, -maxYaw, maxYaw);
      this.yawRate = yawRate;
      this.heading += yawRate * dt;

      // 3. Keel / Demi-Hull Lateral Resistance
      const wx = fx * vf + lx * vl;
      const wz = fz * vf + lz * vl;
      const nfx = Math.sin(this.heading);
      const nfz = Math.cos(this.heading);
      const nlx = nfz;
      const nlz = -nfx;
      vf = wx * nfx + wz * nfz;
      vl = wx * nlx + wz * nlz;
      const boatLatGrip = this.type === 'water_metro' ? 11.5 : 9.5;
      vl *= Math.exp(-boatLatGrip * dt);
      this.vf = vf;
      this.vl = vl;
      this.vx = nfx * vf + nlx * vl;
      this.vz = nfz * vf + nlz * vl;

      // 4. Integrate & Collide with Jetties / Shorelines
      this.pos.x += this.vx * dt;
      this.pos.z += this.vz * dt;
      this._collide(dt);

      // Shoreline repulsion & beaching: boats cannot drive through dry land
      const dShore = this.game.world.terrain.waterDistance(this.pos.x, this.pos.z);
      if (dShore > -1.2) {
        const eps = 1.2;
        const dX = (this.game.world.terrain.waterDistance(this.pos.x + eps, this.pos.z) - this.game.world.terrain.waterDistance(this.pos.x - eps, this.pos.z)) / (2 * eps);
        const dZ = (this.game.world.terrain.waterDistance(this.pos.x, this.pos.z + eps) - this.game.world.terrain.waterDistance(this.pos.x, this.pos.z - eps)) / (2 * eps);
        const gradLen = Math.hypot(dX, dZ) || 1;
        const beachPenetration = Math.max(0, dShore - (-1.2));
        const pushMag = (beachPenetration + 0.4) * 22.0;
        this.pos.x -= (dX / gradLen) * pushMag * dt;
        this.pos.z -= (dZ / gradLen) * pushMag * dt;

        // Grounding friction: running aground on land kills watercraft momentum
        if (dShore > -0.6) {
          vf *= Math.exp(-12.0 * dt);
          vl *= Math.exp(-12.0 * dt);
          if (this.occupied && speedAbs > 2.0) {
            this.game.hud?.toast?.('🏖️ Ran aground! Boats cannot drive on dry land · Reverse [S]');
          }
        }
        const vDotGrad = this.vx * (dX / gradLen) + this.vz * (dZ / gradLen);
        if (vDotGrad > 0) {
          this.vx -= (dX / gradLen) * vDotGrad * 0.95;
          this.vz -= (dZ / gradLen) * vDotGrad * 0.95;
        }
      }

      // 5. Water Surface Tracking & Dynamic Planing Lift
      const tSec = performance.now() * 0.001;
      const wave = Math.sin(this.pos.x * 0.05 + tSec * 2.2) * 0.06 + Math.cos(this.pos.z * 0.05 + tSec * 1.8) * 0.04;
      const draft = this.type === 'water_metro' ? -0.22 : -0.10;
      // High-speed stepped hull lift & wave skimming
      const planingLift = this.type === 'speedboat' ? saturate(speedAbs / 16.0) * 0.28 : 0;
      const hullChop = this.type === 'speedboat' && speedAbs > 12.0 ? Math.sin(tSec * 26.0) * 0.02 * saturate(speedAbs / 35.0) : 0;
      const targetY = -0.9 + draft + wave + planingLift + hullChop;
      this.pos.y = damp(this.pos.y, targetY, 14, dt);
      this.airborne = false;
      this.vy = 0;

      // 6. Inward Banking on Turns & Planing Bow Trim
      const bankCoeff = this.type === 'speedboat' ? -0.028 : -0.010;
      const targetRoll = clamp(vf * this.yawRate * bankCoeff, -0.34, 0.34);
      const bowRise = this.type === 'speedboat'
        ? clamp(a * 0.014 + saturate(speedAbs / 14.0) * 0.09 - saturate((speedAbs - 35.0) / 25.0) * 0.04, -0.03, 0.16)
        : clamp(a * 0.004, -0.02, 0.04);
      const wavePitch = Math.cos(this.pos.z * 0.05 + tSec * 2.0) * 0.03;
      this.pitch = damp(this.pitch, bowRise + wavePitch, 8, dt);
      this.roll = damp(this.roll, targetRoll, 10, dt);
      this.bodyPitch = this.pitch;
      this.bodyRoll = this.roll;
      this.accel = a;
      this.brakeLight = damp(this.brakeLight, braking ? 1 : 0, 18, dt);

      // 7. Dynamic Water Foam Wake & Lateral Bow Spray FX
      if (this.game.waterWakeFX && speedAbs > 0.6) {
        this.game.waterWakeFX.addWake(this.pos.x, this.pos.y, this.pos.z, this.heading, vf, this.radius, this.type, this.yawRate, this.steer);
      }

      this.sync();
      return;
    }

    // ---- Bugatti Launch Control System (W16 Quad-Turbo Staging)
    const isStationary = speedAbs < 2.5;
    if (this.occupied && isStationary && gasIn > 0.55 && (brakeIn > 0.35 || handbrake)) {
      this.launchArmed = true;
      this.launchTimer += dt;
      this.launchSpool = Math.min(1.0, this.launchTimer / 0.85);
      if (Math.random() < 0.25) {
        this.game.input?.vibrate?.(0.25 * this.launchSpool, 50);
      }
    } else if (this.launchArmed) {
      if (brakeIn < 0.25 && !handbrake && gasIn > 0.45) {
        // Catapult launch release!
        this.launchArmed = false;
        this.launchCatapult = 1.35;
        this.game.audio?.launchFire?.();
        this.game.cameraController?.punchLaunch?.();
        this.game.input?.vibrate?.(0.9, 400);
      } else if (gasIn < 0.25) {
        this.launchArmed = false;
        this.launchTimer = 0;
        this.launchSpool = 0;
      }
    }

    // ---- Heroic Drift & Counter-Steer Assist
    // When the tail steps out (Math.abs(vl) > 0.8), steering into the slide applies self-aligning caster torque
    const isSliding = Math.abs(vl) > 0.75 && speedAbs > 3.0;
    const isCounterSteering = isSliding && Math.sign(steerIn) === Math.sign(vl);
    if (isCounterSteering) {
      // Smooth assist at high speeds to prevent violent tank-slapper oscillations
      const assistTaper = lerp(1.0, 0.35, saturate((speedAbs - 25) / 50));
      this.counterSteerAssist = damp(this.counterSteerAssist, 1.0, 10, dt);
      steerIn += Math.sign(vl) * clamp(Math.abs(vl) * 0.08 * assistTaper, 0, 0.24 * assistTaper);
    } else {
      this.counterSteerAssist = damp(this.counterSteerAssist, 0, 8, dt);
    }

    // ---- Speed-Adaptive Dual-Rate Steering & Dynamic High-Speed Lock
    // At low speed, full steering rack authority (spec.steer) allows tight U-turns and nimble parking.
    // At high speed (>150-400 km/h), steering angle is progressively clamped to physical aerodynamic/grip limits:
    // Bugatti at 300+ km/h tapers down to ~0.05 - 0.07 rad (2.8° - 4.0°) so highway curves are carved smoothly
    // without snapping sideways or breaking tire traction.
    const speedRatio = saturate(speedAbs / Math.max(35, spec.top * 0.85));
    // Absolute speed factor: ensures hypercars that reach 400+ km/h don't retain excessive lock at 200+ km/h
    const absSpeedRatio = saturate(speedAbs / 100); // 0 at 0, 1 at 360 km/h
    const minLockTarget = this.type === 'bugatti' ? 0.09 : this.type === 'porsche' ? 0.16 : 0.26;
    const speedCurve = lerp(speedRatio ** 0.7, absSpeedRatio ** 0.85, this.type === 'bugatti' ? 0.65 : 0.3);
    const lock = spec.steer * lerp(1.0, minLockTarget, saturate(speedCurve));

    // Progressive turn-in rate: snappy bite at low speed (14.0) for responsive city driving,
    // smoothed at high speed (5.5 - 7.0) to eliminate twitchy keyboard oversteer.
    // Self-centering spring (24.0) remains instant for immediate straight-line stability.
    const highSpeedTurnRate = this.type === 'bugatti' ? 5.5 : 7.0;
    const turnInRate = lerp(14.0, highSpeedTurnRate, saturate(speedAbs / 45));
    const steerRate = Math.abs(steerIn) > 0.02 ? turnInRate : 24.0;
    this.steer = damp(this.steer, steerIn * lock, steerRate, dt);

    // ---- Longitudinal forces & Launch Catapult
    let a = 0;
    let braking = false;
    if (!this.airborne) {
      if (this.launchCatapult > 0) {
        this.launchCatapult -= dt;
        // Explosive catapult surge: 0-100 km/h in 2.4s!
        a = spec.accel * (1.85 + this.launchSpool * 0.45);
      } else if (throttle > 0) {
        if (vf > -0.4) {
          const powerCurve = 1 - saturate(vf / spec.top) ** (this.type === 'bugatti' ? 2.1 : 1.8);
          const tcsScale = this.tcs === 'drift' ? 1.15 : 1.0;
          a = spec.accel * throttle * powerCurve * tcsScale;
        } else {
          a = spec.brake * throttle;
          braking = true;
        }
      } else if (throttle < 0) {
        if (vf > 0.4) {
          a = spec.brake * throttle;
          braking = true;
        } else a = spec.accel * 0.75 * throttle * (1 - saturate(-vf / spec.reverse));
      }
      const rolling = 0.32 + (throttle === 0 ? 1.1 : 0) + (inWater ? 6 : 0);
      const drag = (spec.dragCoeff ?? 0.00085) * vf * vf;
      const airbrakeDrag = this.activeWing ? this.activeWing.extraDrag * Math.abs(vf) : 0;
      const resist = (rolling + drag + airbrakeDrag + (handbrake ? 12 : 0)) * dt;
      vf += a * dt;
      if (Math.abs(vf) <= resist && throttle === 0) vf = 0;
      else vf -= Math.sign(vf) * Math.min(Math.abs(vf), resist);
      if (braking && Math.sign(vf) !== Math.sign(vf - a * dt) && Math.abs(vf) < 0.6) vf = 0;
    }
    this.accel = a;
    this.brakeLight = damp(this.brakeLight, braking || (handbrake && this.occupied && speedAbs > 0.5) ? 1 : 0, 18, dt);
    if (this.activeWing) {
      this.activeWing.update(dt, this.kmh, this.brakeLight, this.accel, controls ? controls.throttle : 0, this.game.audio);
    }

    // ---- Aerodynamic Downforce Scaling & Yaw Dynamics
    // Downforce scales with speed: hypercars stay planted to the road through sweeping bends
    const aeroDownforce = Math.min(1.0, Math.pow(this.kmh / 260, 1.35)) * (this.type === 'bugatti' ? 1.15 : 0.65);
    const handbrakeGripMult = this.tcs === 'drift' ? 0.42 : 0.54;
    const grip = spec.grip * (1.0 + aeroDownforce) * (handbrake ? handbrakeGripMult : 1.0) * (inWater ? 0.4 : 1.0);

    let yawRate = (vf / spec.wheelbase) * Math.tan(this.steer);
    const aLat = vf * yawRate;
    let slip = 0;
    if (Math.abs(aLat) > grip) {
      slip = Math.abs(aLat) - grip;
      // Allow controllable rotation during handbrake or drift mode
      const driftControl = this.tcs === 'drift' ? 0.85 : 0.65;
      // At high speed (>100 km/h), when not drifting, yaw rate must strictly respect physical grip
      // to prevent the car's nose from whipping sideways faster than its trajectory (understeer instead of snap spin)
      const highSpeedStability = saturate((speedAbs - 15) / 45); // 0 at 54 km/h, 1 at 216 km/h
      const normalBleed = lerp(0.25, this.type === 'bugatti' ? 0.03 : 0.06, highSpeedStability);
      yawRate *= lerp(grip / Math.abs(aLat), 1, handbrake ? driftControl : normalBleed);
    }
    // Counter-steer stabilizing moment prevents uncontrollable snap-spin
    if (this.counterSteerAssist > 0.05) {
      yawRate += clamp(-vl * 0.05 * this.counterSteerAssist, -0.75, 0.75);
    }
    if (this.airborne) yawRate *= 0.2;
    this.yawRate = yawRate;
    this.heading += yawRate * dt;

    // ---- Momentum carry & tire scrub
    const wx = fx * vf + lx * vl;
    const wz = fz * vf + lz * vl;
    const nfx = Math.sin(this.heading);
    const nfz = Math.cos(this.heading);
    const nlx = nfz;
    const nlz = -nfx;
    vf = wx * nfx + wz * nfz;
    vl = wx * nlx + wz * nlz;

    // Lateral grip: in counter-steered drift, tires scrub progressively with smooth forward recovery
    const driftGrip = lerp(8.5, 14.0, this.counterSteerAssist);
    const handbrakeLatGrip = this.tcs === 'drift' ? 2.1 : 2.7;
    const aeroLateralBonus = 1.0 + aeroDownforce * 0.5;
    const baseLatGrip = lerp(driftGrip, 8.5, saturate(slip / 6)) * (handbrake ? 1.0 : aeroLateralBonus);
    const lateralGrip = this.airborne ? 0 : handbrake ? handbrakeLatGrip : baseLatGrip;
    vl *= Math.exp(-lateralGrip * dt);
    this.slip = damp(this.slip, saturate(Math.abs(vl) / 3.8) + saturate(slip / 7), 8, dt);
    // Strict physics boundary: Road vehicles cannot drive through water
    const dWater = this.game.world.terrain.waterDistance(this.pos.x, this.pos.z);
    if (dWater < -0.8 && this.pos.y < -0.45) {
      // Hydro-lock engine & intense mud/water drag
      vf *= Math.exp(-8.0 * dt);
      vl *= Math.exp(-8.0 * dt);
      if (this.occupied && Math.abs(vf) > 1.2) {
        this.game.hud?.toast?.('🌊 Submerged! Road vehicles cannot drive in water · Press [R] to recover');
      }
    }

    this.vf = vf;
    this.vl = vl;
    this.vx = nfx * vf + nlx * vl;
    this.vz = nfz * vf + nlz * vl;

    // ---- Integrate + Collide
    this.pos.x += this.vx * dt;
    this.pos.z += this.vz * dt;
    this._collide(dt);

    // ---- Ground contact & terrain conformity
    const hb = spec.wheelbase / 2;
    const hw = this.model.size.width * 0.42;
    const px = this.pos.x;
    const pz = this.pos.z;
    const y = this.pos.y;
    const step = 0.7;
    const hF = g.height(px + nfx * hb, pz + nfz * hb, y, step);
    const hR = g.height(px - nfx * hb, pz - nfz * hb, y, step);
    const hL = g.height(px + nlx * hw, pz + nlz * hw, y, step);
    const hRt = g.height(px - nlx * hw, pz - nlz * hw, y, step);
    let ground = (hF + hR) / 2;
    const floor = this.game.world.terrain.waterLevel - 0.75;
    if (ground < floor) ground = floor;
    if (this.pos.y > ground + 0.25) {
      this.airborne = true;
      this.vy -= GRAVITY * dt;
      this.pos.y += this.vy * dt;
      if (this.pos.y <= ground) {
        this.pos.y = ground;
        if (this.vy < -5) this._impact(Math.abs(this.vy) * 0.6);
        this.vy = 0;
        this.airborne = false;
      }
    } else {
      this.airborne = false;
      this.vy = 0;
      this.pos.y = damp(this.pos.y, ground, 22, dt);
    }
    const tp = Math.atan2(hF - hR, spec.wheelbase);
    const tr = Math.atan2(hL - hRt, hw * 2);
    this.pitch = damp(this.pitch, tp, 10, dt);
    this.roll = damp(this.roll, tr, 10, dt);

    // ---- 2nd-Order Spring-Damper Suspension Weight Transfer (Squat, Dive & Body Roll)
    const tyreLat = clamp(vf * this.yawRate, -16, 16);
    // Acceleration squat & heavy braking/airbrake dive
    const targetPitch = clamp(a * 0.0072, -0.075, 0.055);
    const targetRoll = this.twoWheeler ? clamp(-Math.atan(tyreLat / 9.81) * (spec.lean ?? 0.5) * 1.1, -0.56, 0.56) : tyreLat * 0.0064;

    // Pitch spring-damper equations: authentic chassis rebound oscillation
    const pitchForce = (targetPitch - this.suspPitch) * 165 - this.suspPitchVel * 17;
    this.suspPitchVel += pitchForce * dt;
    this.suspPitch += this.suspPitchVel * dt;
    this.bodyPitch = this.suspPitch;

    // Roll spring-damper equations: anti-roll bar damping
    const rollForce = (targetRoll - this.suspRoll) * 185 - this.suspRollVel * 19;
    this.suspRollVel += rollForce * dt;
    this.suspRoll += this.suspRollVel * dt;
    this.bodyRoll = this.suspRoll;
    this.spin += (vf / (this.model.wheels?.[0]?.r || 0.3)) * dt;

    // Tyre effects (skid marks & smoke during drifts and hard braking)
    if (!this.isBoat && this.occupied && this.game.tireFX) {
      const isSkidding = (this.slip > 0.15 || (this.brakeLight > 0.55 && this.speed > 4.5)) && !this.airborne;
      if (isSkidding) {
        const hb = spec.wheelbase * 0.44;
        const hw = this.twoWheeler ? 0.05 : this.model.size.width * 0.38;
        const lx = this.pos.x - nfx * hb + nlx * hw;
        const lz = this.pos.z - nfz * hb + nlz * hw;
        const rx = this.pos.x - nfx * hb - nlx * hw;
        const rz = this.pos.z - nfz * hb - nlz * hw;
        this.game.tireFX.addSkid(lx, this.pos.y, lz, rx, this.pos.y, rz, 0.22, clamp(this.slip * 1.6, 0.35, 0.75));
        if (Math.random() < 0.5) {
          this.game.tireFX.addSmoke(lx, this.pos.y, lz, this.vx, this.vz);
          this.game.tireFX.addSmoke(rx, this.pos.y, rz, this.vx, this.vz);
        }
      } else {
        this.game.tireFX.breakSkid();
      }
    }

    // Update real-time forward headlight beam projector
    if (this.occupied && this.headlights?.visible) {
      const noseX = this.pos.x + nfx * (this.halfLength + 0.1);
      const noseZ = this.pos.z + nfz * (this.halfLength + 0.1);
      const noseY = this.pos.y + 0.65;
      const sep = this.twoWheeler ? 0 : this.model.size.width * 0.35;

      this.lLight.position.set(noseX - nlx * sep, noseY, noseZ - nlz * sep);
      this.lLight.target.position.set(noseX - nlx * sep + nfx * 35, noseY - 0.4, noseZ - nlz * sep + nfz * 35);
      this.rLight.position.set(noseX + nlx * sep, noseY, noseZ + nlz * sep);
      this.rLight.target.position.set(noseX + nlx * sep + nfx * 35, noseY - 0.4, noseZ + nlz * sep + nfz * 35);
    }

    if (this.occupied && this.kombanLights?.visible) {
      const t = performance.now() * 0.005;
      this.uLightL.position.set(this.pos.x - nlx * 1.15, this.pos.y + 0.35, this.pos.z - nlz * 1.15);
      this.uLightR.position.set(this.pos.x + nlx * 1.15, this.pos.y + 0.35, this.pos.z + nlz * 1.15);
      this.uLightC.position.set(this.pos.x, this.pos.y + 0.40, this.pos.z - nfz * 1.4);

      const roofX = this.pos.x + nfx * (this.halfLength - 0.2);
      const roofZ = this.pos.z + nfz * (this.halfLength - 0.2);
      const roofY = this.pos.y + 3.55;
      this.roofSpot.position.set(roofX, roofY, roofZ);
      this.roofSpot.target.position.set(roofX + nfx * 50, roofY - 1.2, roofZ + nfz * 50);

      const hue = (t * 0.4) % 1;
      this.uLightL.color.setHSL(hue, 1, 0.5);
      this.uLightR.color.setHSL((hue + 0.5) % 1, 1, 0.5);
      this.uLightC.color.setHSL((hue + 0.25) % 1, 1, 0.5);
    }

    this.sync();
    this.visual.setLights(this.brakeLight, this.illumination ? 2.5 : 1.0);
  }

  _collide() {
    const col = this.game.world.colliders;
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    const r = this.radius;
    const reach = Math.max(0, this.halfLength - r);
    const offsets = reach > 1.6 ? [reach, reach * 0.5, 0, -reach * 0.5, -reach] : reach > 0.2 ? [reach, 0, -reach] : [0];
    const y0 = this.pos.y + 0.35;
    const y1 = this.pos.y + this.height;
    let pushX = 0;
    let pushZ = 0;
    let torque = 0;
    let hits = 0;
    for (const o of offsets) {
      _pt.x = this.pos.x + fx * o;
      _pt.z = this.pos.z + fz * o;
      const ox = _pt.x;
      const oz = _pt.z;
      if (col.resolveCircle(_pt, r, y0, y1, _hit) > 0) {
        const dx = _pt.x - ox;
        const dz = _pt.z - oz;
        pushX += dx;
        pushZ += dz;
        torque += (fz * o * dx - fx * o * dz) * 0.06;
        hits++;
        const contactX = _pt.x - _hit.nx * r;
        const contactZ = _pt.z - _hit.nz * r;
        this._bounce(_hit.nx, _hit.nz, 0.25, 0, 0, contactX, contactZ, o);
      }
    }
    // Other vehicles and pedestrians.
    const others = this.game.obstaclesNear(this.pos.x, this.pos.z, this.halfLength + 8, this);
    for (const ob of others) {
      if (Math.abs(ob.y - this.pos.y) > 2.5) continue;
      for (const o of offsets) {
        const cx = this.pos.x + fx * o;
        const cz = this.pos.z + fz * o;
        const dx = cx - ob.x;
        const dz = cz - ob.z;
        const d = Math.hypot(dx, dz);
        const min = r + ob.r;
        if (d >= min || d < 1e-4) continue;
        const nx = dx / d;
        const nz = dz / d;
        const depth = min - d;
        const share = ob.mass ? clamp(ob.mass / (ob.mass + 1), 0.3, 1) : 1;
        pushX += nx * depth * share;
        pushZ += nz * depth * share;
        torque += (fz * o * nx - fx * o * nz) * depth * 0.05;
        hits++;
        const rel = (this.vx - (ob.vx || 0)) * nx + (this.vz - (ob.vz || 0)) * nz;
        if (rel < 0) {
          ob.onHit?.(this, -rel, nx, nz);
          const contactX = cx - nx * r;
          const contactZ = cz - nz * r;
          this._bounce(nx, nz, 0.3, ob.vx || 0, ob.vz || 0, contactX, contactZ, o);
        }
      }
    }
    if (hits) {
      this.pos.x += pushX / Math.max(1, hits * 0.6);
      this.pos.z += pushZ / Math.max(1, hits * 0.6);
      this.heading += clamp(torque, -0.05, 0.05);
      this.vf = this.vx * Math.sin(this.heading) + this.vz * Math.cos(this.heading);
    }
  }

  _bounce(nx, nz, restitution, ovx = 0, ovz = 0, hitX = null, hitZ = null, offsetO = 0) {
    const rel = (this.vx - ovx) * nx + (this.vz - ovz) * nz;
    if (rel >= 0) return;
    this.vx -= nx * rel * (1 + restitution);
    this.vz -= nz * rel * (1 + restitution);
    // Scrub speed along the wall too.
    this.vx *= 0.985;
    this.vz *= 0.985;
    const hx = hitX ?? this.pos.x;
    const hz = hitZ ?? this.pos.z;
    const hy = this.pos.y + 0.55;
    this._impact(-rel, hx, hy, hz, nx, nz, offsetO);
  }

  _impact(strength, hitX, hitY, hitZ, nx = 0, nz = 0, offsetO = 0) {
    if (strength < 2.2) return;
    const now = performance.now();
    if (now - this.lastImpact < 120) return;
    this.lastImpact = now;

    // Apply progressive chassis deformation & damage
    this.applyImpactDamage(strength, offsetO);

    // Spawn 3D crash debris, flying carbon shards, sparks, glass crystals, and dust
    this.game.crashFX?.spawnImpact(hitX, hitY, hitZ, nx, nz, this.vx, this.vz, strength, this.colour, this.type);

    if (this.occupied) this.game.onImpact?.(strength, hitX, hitY, hitZ);
  }

  applyImpactDamage(strength, offsetO) {
    const addedDamage = clamp(strength / 35, 0.08, 0.45);
    this.damage = Math.min(1.0, this.damage + addedDamage);

    if (offsetO > 0.25) {
      // Frontal collision: nose & hood crumbles inward
      this.deform.squashZ = Math.max(0.82, 1.0 - this.damage * 0.16);
      this.deform.pitch = clamp(this.deform.pitch + (Math.random() - 0.35) * 0.05, -0.06, 0.06);
    } else if (offsetO < -0.25) {
      // Rear collision
      this.deform.squashZ = Math.max(0.85, 1.0 - this.damage * 0.12);
    } else {
      // Side impact: lateral dent & body roll distortion
      this.deform.dentX = clamp(this.deform.dentX + (Math.random() - 0.5) * 0.08, -0.15, 0.15);
      this.deform.roll = clamp(this.deform.roll + (Math.random() - 0.5) * 0.05, -0.06, 0.06);
    }
  }

  resetDamage() {
    this.damage = 0;
    this.deform = { squashX: 1, squashY: 1, squashZ: 1, pitch: 0, roll: 0, yaw: 0, dentX: 0, dentZ: 0 };
  }

  sync() {
    this.visual.update(this.pos.x, this.pos.y, this.pos.z, this.heading, this.pitch + this.bodyPitch, this.roll + this.bodyRoll, this.steer, this.spin, this.deform);
    if (this.activeWing) {
      this.activeWing.sync(this.pos.x, this.pos.y, this.pos.z, this.heading, this.pitch + this.bodyPitch, this.roll + this.bodyRoll);
    }
  }

  /** World position of the door the player uses (right-hand drive). */
  doorPoint(side = -1, out = new THREE.Vector3()) {
    const lx = Math.cos(this.heading);
    const lz = -Math.sin(this.heading);
    const d = this.model.size.width / 2 + 0.75;
    const seatZ = this.model.seat?.z ?? 0;
    out.set(this.pos.x + lx * d * side + Math.sin(this.heading) * seatZ, this.pos.y, this.pos.z + lz * d * side + Math.cos(this.heading) * seatZ);
    return out;
  }

  toggleIllumination() {
    this.illumination = !this.illumination;
    if (this.illumination) {
      this.ensureIlluminationLights();
      if (this.kombanLights) this.kombanLights.visible = true;
    } else {
      if (this.kombanLights) this.kombanLights.visible = false;
    }
    return this.illumination;
  }

  ensureIlluminationLights() {
    if (this.kombanLights) return;
    this.kombanLights = new THREE.Group();
    const isDawood = (this.variant === 0);
    const colL = isDawood ? 0xff1020 : 0xff7700;
    const colR = isDawood ? 0x00e5ff : 0xff1020;
    this.uLightL = new THREE.PointLight(colL, 2.8, 12.0);
    this.uLightR = new THREE.PointLight(colR, 2.8, 12.0);
    this.uLightC = new THREE.PointLight(0xff0066, 2.2, 10.0);
    this.kombanLights.add(this.uLightL);
    this.kombanLights.add(this.uLightR);
    this.kombanLights.add(this.uLightC);

    // Forward roof projector spotlight for high-power illumination!
    this.roofSpot = new THREE.SpotLight(0xfff6dd, 3.8, 65, 0.62, 0.75, 1.2);
    this.roofSpot.target = new THREE.Object3D();
    this.kombanLights.add(this.roofSpot);
    this.kombanLights.add(this.roofSpot.target);

    this.game.scene.add(this.kombanLights);
  }

  setOccupied(occupied) {
    this.occupied = occupied;
    if (occupied) {
      if (!this.headlights) {
        this.headlights = new THREE.Group();
        this.lLight = new THREE.SpotLight(0xfffaea, 2.6, 45, 0.52, 0.75, 1.2);
        this.rLight = new THREE.SpotLight(0xfffaea, 2.6, 45, 0.52, 0.75, 1.2);
        this.lLight.target = new THREE.Object3D();
        this.rLight.target = new THREE.Object3D();
        this.headlights.add(this.lLight);
        this.headlights.add(this.rLight);
        this.headlights.add(this.lLight.target);
        this.headlights.add(this.rLight.target);
        this.game.scene.add(this.headlights);
      }
      this.headlights.visible = true;
    } else {
      if (this.headlights) {
        this.headlights.visible = false;
        this.game.tireFX?.breakSkid();
      }
      if (this.kombanLights) {
        this.kombanLights.visible = false;
        this.illumination = false;
      }
    }
  }

  dispose() {
    if (this.activeWing) {
      this.activeWing.dispose();
      this.activeWing = null;
    }
    if (this.headlights) {
      this.game.scene.remove(this.headlights);
      this.headlights = null;
    }
    if (this.kombanLights) {
      this.game.scene.remove(this.kombanLights);
      this.kombanLights = null;
    }
    this.visual.dispose();
  }
}
