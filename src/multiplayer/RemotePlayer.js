// Remote player avatar / vehicle in Three.js with smooth snapshot interpolation

import * as THREE from 'three';
import { angleDiff, clamp, damp, dampAngle } from '../utils/math.js';
import { Character } from '../entities/Character.js';
import { ActiveWing } from '../entities/vehicles/ActiveWing.js';
import { VEHICLES } from '../entities/vehicles/specs.js';

export class RemotePlayer {
  constructor(game, data) {
    this.game = game;
    this.id = data.id;
    this.name = data.name || 'Driver';
    this.vehicleType = data.vehicleType || 'porsche';
    this.color = data.color ?? 0xdc141a;

    // Spatial transforms
    this.pos = new THREE.Vector3(data.x || 0, data.y || 0, data.z || 0);
    this.targetPos = new THREE.Vector3().copy(this.pos);
    this.heading = data.heading || 0;
    this.targetHeading = this.heading;
    this.pitch = 0;
    this.targetPitch = 0;
    this.roll = 0;
    this.targetRoll = 0;
    this.steer = 0;
    this.targetSteer = 0;
    this.speed = 0;
    this.targetSpeed = 0;
    this.spin = 0;
    this.brakeLight = 0;
    this.illumination = false;
    this.driving = data.driving !== false;
    this.deform = { squashX: 1, squashY: 1, squashZ: 1, pitch: 0, roll: 0, yaw: 0, dentX: 0, dentZ: 0 };

    this.visual = null;
    this.activeWing = null;
    this.character = null;
    this.nametag = null;

    // Obstacle collision radius for local player bumping
    this.radius = 1.6;
    this.halfLength = 2.4;

    this._initVisuals();
    this._createNametag();
  }

  _initVisuals() {
    if (this.driving) {
      this._setupVehicleVisual();
    } else {
      this._setupCharacterVisual();
    }
  }

  _setupVehicleVisual() {
    this._disposeVisuals();
    try {
      this.visual = this.game.vehicles.create(this.vehicleType, this.color);
      if (this.visual) {
        this.visual.setColor(this.color);
        const spec = VEHICLES[this.vehicleType];
        if (spec) {
          this.radius = spec.radius || 1.6;
          this.halfLength = (this.visual.model?.size?.length || 4.8) / 2;
        }

        if (this.vehicleType === 'bugatti') {
          this.activeWing = new ActiveWing(this.game.scene);
        }
      }
    } catch (err) {
      console.warn('[RemotePlayer] failed to spawn vehicle:', err);
    }
  }

  _setupCharacterVisual() {
    this._disposeVisuals();
    try {
      this.character = new Character(this.game.assets, 'avatar');
      this.game.scene.add(this.character.root);
      this.character.root.position.copy(this.pos);
      this.radius = 0.5;
      this.halfLength = 0.5;
    } catch (err) {
      console.warn('[RemotePlayer] failed to spawn character:', err);
    }
  }

  _disposeVisuals() {
    if (this.visual) {
      this.visual.dispose?.();
      this.visual = null;
    }
    if (this.activeWing) {
      this.activeWing.dispose?.();
      this.activeWing = null;
    }
    if (this.character) {
      this.game.scene.remove(this.character.root);
      this.character = null;
    }
  }

  _createNametag() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    // Pill background
    ctx.fillStyle = 'rgba(12, 16, 24, 0.82)';
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 3;
    const r = 20;
    ctx.beginPath();
    ctx.roundRect(8, 8, 240, 48, r);
    ctx.fill();
    ctx.stroke();

    // Text
    ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.name, 128, 32);

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    this.nametag = new THREE.Sprite(spriteMat);
    this.nametag.scale.set(3.2, 0.8, 1);
    this.game.scene.add(this.nametag);
  }

  receiveUpdate(data) {
    if (!data || !Number.isFinite(data.x) || !Number.isFinite(data.z)) return;

    if (data.name && data.name !== this.name) {
      this.name = data.name;
      this._updateNametagText();
    }

    // Switch between on-foot and driving, and detect vehicle or color changes
    const wasDriving = this.driving;
    const isDriving = data.driving !== false;
    const nextType = data.vehicleType || this.vehicleType;
    const nextColor = data.color !== undefined ? data.color : this.color;
    const vehicleChanged = isDriving && (nextType !== this.vehicleType);
    const colorChanged = isDriving && (nextColor !== this.color);

    this.driving = isDriving;
    this.vehicleType = nextType;
    this.color = nextColor;

    if (wasDriving !== isDriving || vehicleChanged || colorChanged || (!this.visual && isDriving)) {
      this._initVisuals();
    }

    // Set targets for interpolation
    this.targetPos.set(
      Number.isFinite(data.x) ? data.x : 0,
      Number.isFinite(data.y) ? data.y : 0,
      Number.isFinite(data.z) ? data.z : 0,
    );
    this.targetHeading = Number.isFinite(data.heading) ? data.heading : 0;
    this.targetPitch = Number.isFinite(data.pitch) ? data.pitch : 0;
    this.targetRoll = Number.isFinite(data.roll) ? data.roll : 0;
    this.targetSteer = Number.isFinite(data.steer) ? data.steer : 0;
    this.targetSpeed = Number.isFinite(data.speed) ? data.speed : 0;
    this.brakeLight = Number.isFinite(data.brakeLight) ? data.brakeLight : 0;
    this.illumination = !!data.illumination;

    if (data.deform && typeof data.deform === 'object') {
      Object.assign(this.deform, data.deform);
    }

    // Snap if teleported or too far (> 25 meters lag jump)
    if (this.pos.distanceTo(this.targetPos) > 25) {
      this.pos.copy(this.targetPos);
      this.heading = this.targetHeading;
    }
  }

  setTracked(isTracked) {
    this.isTracked = !!isTracked;
    this._updateNametagText();
  }

  _updateNametagText() {
    if (!this.nametag) return;
    try {
      const canvas = this.nametag.material.map.image;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 256, 64);
      ctx.fillStyle = this.isTracked ? 'rgba(30, 24, 8, 0.92)' : 'rgba(12, 16, 24, 0.82)';
      ctx.strokeStyle = this.isTracked ? '#ffd700' : '#00e5ff';
      ctx.lineWidth = this.isTracked ? 4 : 3;
      ctx.beginPath();
      ctx.roundRect(8, 8, 240, 48, 20);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = this.isTracked ? '#fff37a' : '#ffffff';
      const label = this.isTracked ? `🎯 ${this.name}` : this.name;
      ctx.fillText(label, 128, 32);
      this.nametag.material.map.needsUpdate = true;
    } catch {
      /* ignore */
    }
  }

  playHorn() {
    if (this.game.audio) {
      // Spatialized volume based on distance to player
      const d = this.pos.distanceTo(this.game.player.pos);
      if (d < 120) {
        this.game.audio.horn?.();
      }
    }
  }

  update(dt) {
    if (!dt || !Number.isFinite(dt)) return;

    // Hermite/exponential damping towards target state
    const posRate = 18;
    this.pos.x = damp(this.pos.x, this.targetPos.x, posRate, dt);
    this.pos.y = damp(this.pos.y, this.targetPos.y, posRate, dt);
    this.pos.z = damp(this.pos.z, this.targetPos.z, posRate, dt);

    this.heading = dampAngle(this.heading, this.targetHeading, 16, dt);
    this.pitch = damp(this.pitch, this.targetPitch, 14, dt);
    this.roll = damp(this.roll, this.targetRoll, 14, dt);
    this.steer = damp(this.steer, this.targetSteer, 14, dt);
    this.speed = damp(this.speed, this.targetSpeed, 12, dt);

    // Wheel spin simulation
    const wheelRadius = this.visual?.model?.wheels?.[0]?.r || 0.32;
    this.spin += (this.speed / wheelRadius) * dt;

    if (this.driving && this.visual) {
      this.visual.update(
        this.pos.x,
        this.pos.y,
        this.pos.z,
        this.heading,
        this.pitch,
        this.roll,
        this.steer,
        this.spin,
        this.deform,
      );

      this.visual.setLights(this.brakeLight, this.illumination ? 2.5 : 1.0);

      if (this.activeWing) {
        const kmh = Math.abs(this.speed) * 3.6;
        this.activeWing.update(dt, kmh, this.brakeLight);
        this.activeWing.sync(this.pos.x, this.pos.y, this.pos.z, this.heading, this.pitch, this.roll);
      }
    } else if (this.character) {
      this.character.root.position.copy(this.pos);
      this.character.root.rotation.y = this.heading;
      this.character.setLocomotion(this.speed, false, dt);
      this.character.update(dt);
    }

    // Update nametag position overhead
    if (this.nametag) {
      const overheadHeight = this.driving ? (this.visual?.model?.size?.height || 1.8) + 1.2 : 2.4;
      this.nametag.position.set(this.pos.x, this.pos.y + overheadHeight, this.pos.z);
    }
  }

  // Obstacle interface for collision detection with local car
  get x() {
    return this.pos.x;
  }
  get y() {
    return this.pos.y;
  }
  get z() {
    return this.pos.z;
  }
  get vx() {
    return Math.sin(this.heading) * this.speed;
  }
  get vz() {
    return Math.cos(this.heading) * this.speed;
  }
  get mass() {
    return 1.4;
  }

  dispose() {
    this._disposeVisuals();
    if (this.nametag) {
      this.game.scene.remove(this.nametag);
      this.nametag.material.map.dispose();
      this.nametag.material.dispose();
      this.nametag = null;
    }
  }
}
