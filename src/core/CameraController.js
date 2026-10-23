// Third-person camera. On foot it orbits the character under mouse control; in a vehicle it
// becomes a chase camera that trails the car, widens with speed and drifts back behind the
// vehicle when the mouse is left alone. Both modes pull in when something blocks the view.

import * as THREE from 'three';
import { clamp, damp, dampAngle, lerp, saturate } from '../utils/math.js';

const _target = new THREE.Vector3();
const _dir = new THREE.Vector3();

export class CameraController {
  constructor(camera, game) {
    this.camera = camera;
    this.game = game;
    this.yaw = Math.PI; // orbit angle: camera sits at target + (sin yaw, ., cos yaw) * dist
    this.pitch = 0.22;
    this.roll = 0;
    this.dist = 4.0;
    this.zoom = 1;
    this.target = new THREE.Vector3();
    this.smoothDist = 4;
    this.lookYaw = 0;
    this.shake = 0;
    this.baseFov = 58;
    this.mode = 'foot';
    this.initialised = false;

    // Camera view perspectives
    this.vehicleViews = ['chase', 'hood', 'bumper', 'cockpit'];
    this.vehicleViewIndex = 0; // 0: chase, 1: hood, 2: bumper, 3: cockpit
    this.footViews = ['third', 'first'];
    this.footViewIndex = 0; // 0: third-person over-shoulder, 1: first-person POV
    this.fovKick = 0;
  }

  get currentView() {
    if (this.game.player.vehicle) {
      return this.vehicleViews[this.vehicleViewIndex];
    }
    return this.footViews[this.footViewIndex];
  }

  get currentViewName() {
    if (this.game.player.vehicle) {
      switch (this.vehicleViews[this.vehicleViewIndex]) {
        case 'hood':
          return 'Bonnet Hood POV';
        case 'bumper':
          return 'Low Tarmac Bumper';
        case 'cockpit':
          return 'Interior Cockpit';
        default:
          return 'Chase Cam';
      }
    } else {
      return this.footViews[this.footViewIndex] === 'first' ? 'First Person POV' : 'Third Person';
    }
  }

  cycleCamera() {
    if (this.game.player.vehicle) {
      this.vehicleViewIndex = (this.vehicleViewIndex + 1) % this.vehicleViews.length;
      this.lookYaw = 0;
      this.pitch = this.vehicleViews[this.vehicleViewIndex] === 'bumper' ? 0.04 : 0.12;
      return this.currentViewName;
    } else {
      this.footViewIndex = (this.footViewIndex + 1) % this.footViews.length;
      const isFirst = this.footViews[this.footViewIndex] === 'first';
      this.game.player?.character?.setVisible(!isFirst);
      return this.currentViewName;
    }
  }

  snapBehind(heading) {
    this.yaw = heading + Math.PI;
    this.lookYaw = 0;
    this.initialised = false;
  }

  addShake(amount) {
    this.shake = Math.min(1, this.shake + amount);
  }

  punchLaunch() {
    this.addShake(0.65);
    this.fovKick = 14.0;
  }

  update(dt, input) {
    const player = this.game.player;
    const vehicle = player.vehicle;
    const mode = vehicle ? 'vehicle' : 'foot';
    if (mode !== this.mode) {
      this.mode = mode;
      if (vehicle) {
        this.lookYaw = 0;
        this.snapBehind(vehicle.heading);
      } else {
        this.yaw += this.lookYaw;
        player.character?.setVisible(this.footViews[this.footViewIndex] !== 'first');
      }
    }
    this.zoom = clamp(this.zoom + input.wheel * 0.1, 0.6, 1.9);
    const mdx = input.mouseDX * input.sensitivity;
    const mdy = input.mouseDY * input.sensitivity;
    const cam = this.camera;
    this.fovKick = damp(this.fovKick, 0, 5.5, dt);

    if (vehicle) {
      const activeView = this.vehicleViews[this.vehicleViewIndex];
      const spec = vehicle.spec;
      const kmh = Math.abs(vehicle.vf) * 3.6;
      const sf = saturate(Math.abs(vehicle.vf) / spec.top);
      const warp = saturate((kmh - 140) / 280); // 0 at 140 km/h, 1 at 420 km/h
      const nfx = Math.sin(vehicle.heading);
      const nfz = Math.cos(vehicle.heading);
      const nlx = nfz;
      const nlz = -nfx;

      if (activeView === 'hood') {
        // ---- BONNET / HOOD POV: camera mounted on cowl/windshield base
        const hoodForward = vehicle.type === 'bugatti' ? 0.48 : vehicle.type === 'porsche' ? 0.38 : vehicle.halfLength * 0.28;
        const hoodHeight = (spec.camera?.height || 1.3) * 0.56;

        this.lookYaw = clamp(this.lookYaw - mdx, -1.0, 1.0);
        this.pitch = clamp(this.pitch + mdy, -0.22, 0.40);
        const idle = (performance.now() - input.lastMouseMove) / 1000;
        if (idle > 1.2 && Math.abs(vehicle.vf) > 1.0) {
          this.lookYaw = damp(this.lookYaw, 0, 4.0, dt);
          this.pitch = damp(this.pitch, 0.05, 3.2, dt);
        }

        const eyeX = vehicle.pos.x + nfx * hoodForward;
        const eyeZ = vehicle.pos.z + nfz * hoodForward;
        const eyeY = vehicle.pos.y + hoodHeight + (vehicle.bodyPitch || 0) * 0.4;

        cam.position.set(eyeX, eyeY, eyeZ);

        // Shake & aerodynamic buffeting at high speed
        if (warp > 0.15) {
          const buff = warp * 0.04 * (Math.random() - 0.5);
          cam.position.x += buff;
          cam.position.y += buff * 0.5;
          cam.position.z += buff;
        }

        const lookYaw = vehicle.heading + this.lookYaw;
        const cp = Math.cos(this.pitch);
        const lookDist = 35;
        const targetX = eyeX + Math.sin(lookYaw) * cp * lookDist;
        const targetZ = eyeZ + Math.cos(lookYaw) * cp * lookDist;
        const targetY = eyeY - Math.sin(this.pitch) * lookDist - 0.15;

        cam.lookAt(targetX, targetY, targetZ);

        // Dynamic banking / lateral G-force tilt
        const rollTarget = clamp(-vehicle.yawRate * 0.07, -0.12, 0.12);
        this.roll = damp(this.roll, rollTarget, 9, dt);
        if (Math.abs(this.roll) > 0.001) cam.rotateZ(this.roll);

        // Dynamic FOV: 68° widening to 98° at top speed
        const targetFov = 68 + sf * 12 + warp * 18;
        cam.fov = damp(cam.fov, targetFov, 6, dt);
        cam.updateProjectionMatrix();

      } else if (activeView === 'bumper') {
        // ---- LOW TARMAC BUMPER CAM: mounted 32cm off asphalt at the front splitter!
        const bumperForward = vehicle.halfLength + 0.14;
        const bumperHeight = 0.32;

        this.lookYaw = clamp(this.lookYaw - mdx * 0.75, -0.55, 0.55);
        this.pitch = clamp(this.pitch + mdy * 0.75, -0.15, 0.30);
        const idle = (performance.now() - input.lastMouseMove) / 1000;
        if (idle > 1.2 && Math.abs(vehicle.vf) > 1.0) {
          this.lookYaw = damp(this.lookYaw, 0, 5.0, dt);
          this.pitch = damp(this.pitch, 0.02, 4.0, dt);
        }

        const eyeX = vehicle.pos.x + nfx * bumperForward;
        const eyeZ = vehicle.pos.z + nfz * bumperForward;
        let eyeY = vehicle.pos.y + bumperHeight;

        // Ensure clearance from road surface
        const groundY = this.game.world.ground.height(eyeX, eyeZ, eyeY, 0.4);
        if (eyeY < groundY + 0.22) eyeY = groundY + 0.22;

        cam.position.set(eyeX, eyeY, eyeZ);

        // High intensity tarmac micro-shiver
        if (kmh > 80) {
          const shiver = saturate((kmh - 80) / 280) * 0.038 * (Math.random() - 0.5);
          cam.position.x += shiver;
          cam.position.y += shiver * 0.4;
          cam.position.z += shiver;
        }

        const lookYaw = vehicle.heading + this.lookYaw;
        const cp = Math.cos(this.pitch);
        const lookDist = 45;
        const targetX = eyeX + Math.sin(lookYaw) * cp * lookDist;
        const targetZ = eyeZ + Math.cos(lookYaw) * cp * lookDist;
        const targetY = eyeY - Math.sin(this.pitch) * lookDist;

        cam.lookAt(targetX, targetY, targetZ);

        // Cornering bank
        const rollTarget = clamp(-vehicle.yawRate * 0.09, -0.14, 0.14);
        this.roll = damp(this.roll, rollTarget, 10, dt);
        if (Math.abs(this.roll) > 0.001) cam.rotateZ(this.roll);

        // Extreme FOV expansion for supersonic road blur: 76° up to 104°!
        const targetFov = 76 + sf * 14 + warp * 20;
        cam.fov = damp(cam.fov, targetFov, 7, dt);
        cam.updateProjectionMatrix();

      } else if (activeView === 'cockpit') {
        // ---- INTERIOR COCKPIT VIEW: inside cabin at driver's head
        let seatForward = -0.16;
        let seatLat = -0.34; // left-hand drive
        let seatHeight = 0.84;

        if (vehicle.type === 'komban' || vehicle.spec.heavy) {
          seatForward = vehicle.halfLength * 0.72;
          seatLat = -0.55;
          seatHeight = 1.74;
        } else if (vehicle.type === 'auto') {
          seatForward = 0.05;
          seatLat = 0;
          seatHeight = 0.94;
        } else if (vehicle.twoWheeler) {
          seatForward = 0;
          seatLat = 0;
          seatHeight = 1.25;
        }

        // Full mouse look inside cockpit
        this.lookYaw = clamp(this.lookYaw - mdx, -1.8, 1.8);
        this.pitch = clamp(this.pitch + mdy, -0.45, 0.65);
        const idle = (performance.now() - input.lastMouseMove) / 1000;
        if (idle > 1.8 && Math.abs(vehicle.vf) > 1.5) {
          this.lookYaw = damp(this.lookYaw, 0, 3.2, dt);
          this.pitch = damp(this.pitch, 0.06, 2.8, dt);
        }

        // Driver inertia: head pushes back on acceleration, leans forward on braking
        const gLong = clamp((vehicle.accel || 0) * 0.015, -0.06, 0.05);
        const eyeX = vehicle.pos.x + nfx * (seatForward - gLong) + nlx * seatLat;
        const eyeZ = vehicle.pos.z + nfz * (seatForward - gLong) + nlz * seatLat;
        const eyeY = vehicle.pos.y + seatHeight + (vehicle.bodyPitch || 0) * 0.25;

        cam.position.set(eyeX, eyeY, eyeZ);

        if (warp > 0.2) {
          const buff = warp * 0.025 * (Math.random() - 0.5);
          cam.position.x += buff;
          cam.position.y += buff * 0.5;
          cam.position.z += buff;
        }

        const lookYaw = vehicle.heading + this.lookYaw;
        const cp = Math.cos(this.pitch);
        const lookDist = 35;
        const targetX = eyeX + Math.sin(lookYaw) * cp * lookDist;
        const targetZ = eyeZ + Math.cos(lookYaw) * cp * lookDist;
        const targetY = eyeY - Math.sin(this.pitch) * lookDist;

        cam.lookAt(targetX, targetY, targetZ);

        // Driver head tilts into corner
        const rollTarget = clamp(-vehicle.yawRate * 0.06, -0.10, 0.10);
        this.roll = damp(this.roll, rollTarget, 8, dt);
        if (Math.abs(this.roll) > 0.001) cam.rotateZ(this.roll);

        const targetFov = 64 + sf * 10 + warp * 16;
        cam.fov = damp(cam.fov, targetFov, 5, dt);
        cam.updateProjectionMatrix();

      } else {
        // ---- DEFAULT CHASE CAM (Third Person Trailing Camera)
        this.roll = damp(this.roll, 0, 8, dt);
        this.lookYaw -= mdx;
        this.pitch = clamp(this.pitch + mdy, -0.05, 1.1);
        const idle = (performance.now() - input.lastMouseMove) / 1000;
        if (idle > 1.4 && Math.abs(vehicle.vf) > 1.5) {
          this.lookYaw = damp(this.lookYaw, 0, 2.6, dt);
          this.pitch = damp(this.pitch, 0.2, 1.6, dt);
        }
        this.lookYaw = clamp(this.lookYaw, -Math.PI, Math.PI);
        const behind = vehicle.heading + Math.PI;
        this.yaw = dampAngle(this.yaw, behind, lerp(3.2, 5.2, sf), dt);
        const fov = this.baseFov + sf * 12 + warp * 22 + this.fovKick; // 60° to 88° + launch impulse
        const want = spec.camera.dist * this.zoom * (1 + sf * 0.18 + warp * 0.22);
        const height = spec.camera.height * 0.62;
        _target.set(vehicle.pos.x, vehicle.pos.y + height, vehicle.pos.z);
        _target.x += Math.sin(vehicle.heading) * (sf * 1.6 + warp * 2.2);
        _target.z += Math.cos(vehicle.heading) * (sf * 1.6 + warp * 2.2);

        if (warp > 0.2) {
          this.addShake(warp * 0.035 * (Math.random() - 0.5));
        }

        if (!this.initialised) {
          this.target.copy(_target);
          this.smoothDist = want;
          this.initialised = true;
        }

        const follow = 16;
        this.target.x = damp(this.target.x, _target.x, follow, dt);
        this.target.z = damp(this.target.z, _target.z, follow, dt);
        this.target.y = damp(this.target.y, _target.y, 9, dt);

        const yaw = this.yaw + this.lookYaw;
        const cp = Math.cos(this.pitch);
        _dir.set(Math.sin(yaw) * cp, Math.sin(this.pitch), Math.cos(yaw) * cp);

        // Raycast obstruction
        const world = this.game.world;
        let allowed = world.colliders.raycast(this.target.x, this.target.y, this.target.z, _dir.x, _dir.y, _dir.z, want + 0.4) - 0.35;
        allowed = clamp(allowed, 0.7, want);
        for (let i = 1; i <= 4; i++) {
          const d = (allowed * i) / 4;
          const x = this.target.x + _dir.x * d;
          const y = this.target.y + _dir.y * d;
          const z = this.target.z + _dir.z * d;
          const floor = world.ground.height(x, z, y, 0.4) + 0.3;
          if (y < floor) {
            allowed = Math.max(0.7, d * ((this.target.y - floor) / Math.max(0.01, this.target.y - y)));
            break;
          }
          const ceil = world.ground.ceiling(x, z, this.target.y - 0.5);
          if (y > ceil - 0.25) {
            allowed = Math.max(0.7, d * ((ceil - 0.25 - this.target.y) / Math.max(0.01, y - this.target.y)));
            break;
          }
        }
        if (allowed < this.smoothDist) this.smoothDist = allowed;
        else this.smoothDist = damp(this.smoothDist, allowed, 4, dt);

        cam.position.set(this.target.x + _dir.x * this.smoothDist, this.target.y + _dir.y * this.smoothDist, this.target.z + _dir.z * this.smoothDist);
        const minY = world.ground.height(cam.position.x, cam.position.z, cam.position.y + 0.5, 1) + 0.25;
        if (cam.position.y < minY) cam.position.y = minY;

        if (this.shake > 0.001) {
          const s = this.shake * 0.16;
          cam.position.x += (Math.random() - 0.5) * s;
          cam.position.y += (Math.random() - 0.5) * s;
          cam.position.z += (Math.random() - 0.5) * s;
          this.shake = damp(this.shake, 0, 7, dt);
        }

        cam.lookAt(this.target.x, this.target.y + 0.25, this.target.z);
        if (Math.abs(cam.fov - fov) > 0.05) {
          cam.fov = damp(cam.fov, fov, 4, dt);
          cam.updateProjectionMatrix();
        }
      }
    } else {
      // ---- ON FOOT CAMERA: Third Person or First Person
      this.roll = damp(this.roll, 0, 8, dt);
      const isFirst = this.footViews[this.footViewIndex] === 'first';

      if (isFirst) {
        this.yaw -= mdx;
        this.pitch = clamp(this.pitch + mdy, -1.25, 1.25);
        const eyeY = player.pos.y + 1.68;
        cam.position.set(player.pos.x, eyeY, player.pos.z);
        const cp = Math.cos(this.pitch);
        const lookX = player.pos.x + Math.sin(this.yaw) * cp * 20;
        const lookZ = player.pos.z + Math.cos(this.yaw) * cp * 20;
        const lookY = eyeY - Math.sin(this.pitch) * 20;
        cam.lookAt(lookX, lookY, lookZ);
        const fov = this.baseFov + saturate(player.speed / 7) * 5;
        if (Math.abs(cam.fov - fov) > 0.05) {
          cam.fov = damp(cam.fov, fov, 4, dt);
          cam.updateProjectionMatrix();
        }
      } else {
        this.yaw -= mdx;
        this.pitch = clamp(this.pitch + mdy, -0.55, 1.25);
        const want = 3.9 * this.zoom;
        const rx = Math.cos(this.yaw);
        const rz = -Math.sin(this.yaw);
        _target.set(player.pos.x + rx * 0.32, player.pos.y + 1.52, player.pos.z + rz * 0.32);
        const fov = this.baseFov + saturate(player.speed / 7) * 4;

        if (!this.initialised) {
          this.target.copy(_target);
          this.smoothDist = want;
          this.initialised = true;
        }

        const follow = 18;
        this.target.x = damp(this.target.x, _target.x, follow, dt);
        this.target.z = damp(this.target.z, _target.z, follow, dt);
        this.target.y = damp(this.target.y, _target.y, 12, dt);

        const cp = Math.cos(this.pitch);
        _dir.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);

        const world = this.game.world;
        let allowed = world.colliders.raycast(this.target.x, this.target.y, this.target.z, _dir.x, _dir.y, _dir.z, want + 0.4) - 0.35;
        allowed = clamp(allowed, 0.7, want);
        if (allowed < this.smoothDist) this.smoothDist = allowed;
        else this.smoothDist = damp(this.smoothDist, allowed, 4, dt);

        cam.position.set(this.target.x + _dir.x * this.smoothDist, this.target.y + _dir.y * this.smoothDist, this.target.z + _dir.z * this.smoothDist);
        const minY = world.ground.height(cam.position.x, cam.position.z, cam.position.y + 0.5, 1) + 0.25;
        if (cam.position.y < minY) cam.position.y = minY;

        if (this.shake > 0.001) {
          const s = this.shake * 0.16;
          cam.position.x += (Math.random() - 0.5) * s;
          cam.position.y += (Math.random() - 0.5) * s;
          cam.position.z += (Math.random() - 0.5) * s;
          this.shake = damp(this.shake, 0, 7, dt);
        }

        cam.lookAt(this.target.x, this.target.y + 0.1, this.target.z);
        if (Math.abs(cam.fov - fov) > 0.05) {
          cam.fov = damp(cam.fov, fov, 4, dt);
          cam.updateProjectionMatrix();
        }
      }
    }
  }

  /** Yaw used for camera-relative movement. */
  get moveYaw() {
    return this.yaw;
  }
}
