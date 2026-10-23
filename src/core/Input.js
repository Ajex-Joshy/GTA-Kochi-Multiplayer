// Keyboard + mouse (pointer lock) + Gamepad input.
import { clamp } from '../utils/math.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set(); // keys that went down this frame
    this.gamepadButtonsDown = new Set();
    this.gamepadButtonsHit = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.wheel = 0;
    this.locked = false;
    this.enabled = true;
    this.sensitivity = 0.0023;
    this.lastMouseMove = 0;
    this.gamepadConnected = false;
    this.gamepadIndex = -1;

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.repeat) return;
      if (!this.enabled) return;
      const block = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'F1'];
      if (block.includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      this.pressed.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => this.keys.clear());
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked && !this.dragging) return;
      this.mouseDX += e.movementX || 0;
      this.mouseDY += e.movementY || 0;
      this.lastMouseMove = performance.now();
    });
    // Without pointer lock (e.g. embedded previews) dragging with the mouse still looks around.
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.requestLock();
      this.dragging = true;
    });
    window.addEventListener('mouseup', () => {
      this.dragging = false;
    });
    canvas.addEventListener(
      'wheel',
      (e) => {
        this.wheel += Math.sign(e.deltaY);
        e.preventDefault();
      },
      { passive: false },
    );
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Gamepad connection events
    window.addEventListener('gamepadconnected', (e) => {
      this.gamepadConnected = true;
      this.gamepadIndex = e.gamepad.index;
      window.dispatchEvent(new CustomEvent('kochi:gamepad', { detail: { connected: true, id: e.gamepad.id } }));
    });
    window.addEventListener('gamepaddisconnected', (e) => {
      if (e.gamepad.index === this.gamepadIndex) {
        this.gamepadConnected = false;
        this.gamepadIndex = -1;
        window.dispatchEvent(new CustomEvent('kochi:gamepad', { detail: { connected: false } }));
      }
    });
  }

  getGamepad() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    const gamepads = navigator.getGamepads();
    if (this.gamepadIndex >= 0 && gamepads[this.gamepadIndex]) {
      return gamepads[this.gamepadIndex];
    }
    for (let i = 0; i < gamepads.length; i++) {
      if (gamepads[i] && gamepads[i].connected) {
        this.gamepadIndex = i;
        this.gamepadConnected = true;
        return gamepads[i];
      }
    }
    return null;
  }

  requestLock() {
    if (this.locked || !this.enabled) return;
    try {
      const p = this.canvas.requestPointerLock?.();
      if (p && p.catch) p.catch(() => {});
    } catch {
      /* pointer lock is optional */
    }
  }

  exitLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  down(code) {
    return this.keys.has(code);
  }

  hit(code) {
    return this.pressed.has(code);
  }

  /** Check if a gamepad button was hit this frame (0=A, 1=B, 2=X, 3=Y, 4=LB, 5=RB, 8=View/Back, 9=Menu/Start). */
  hitPad(btnIndex) {
    return this.gamepadButtonsHit.has(btnIndex);
  }

  /** -1..1 lateral axis from keyboard WASD/arrows or analog gamepad stick. */
  get moveX() {
    const kb = (this.down('KeyD') || this.down('ArrowRight') ? 1 : 0) - (this.down('KeyA') || this.down('ArrowLeft') ? 1 : 0);
    const pad = this.getGamepad();
    if (!pad) return kb;
    const rawStick = pad.axes[0] ?? 0;
    if (Math.abs(rawStick) > 0.08) {
      // Cubic sensitivity curve for precision micro-corrections around center
      const s = Math.sign(rawStick);
      const val = (Math.abs(rawStick) - 0.08) / 0.92;
      return clamp(s * (val * val * 0.7 + val * 0.3), -1, 1);
    }
    return kb;
  }

  /** -1..1 longitudinal axis from keyboard WASD/arrows or analog gamepad triggers. */
  get moveY() {
    const kb = (this.down('KeyW') || this.down('ArrowUp') ? 1 : 0) - (this.down('KeyS') || this.down('ArrowDown') ? 1 : 0);
    const pad = this.getGamepad();
    if (!pad) return kb;
    const rt = pad.buttons[7]?.value ?? (pad.buttons[7]?.pressed ? 1 : 0);
    const lt = pad.buttons[6]?.value ?? (pad.buttons[6]?.pressed ? 1 : 0);
    if (rt > 0.05 || lt > 0.05) {
      return clamp(rt - lt, -1, 1);
    }
    const rawY = -(pad.axes[1] ?? 0);
    if (Math.abs(rawY) > 0.12) {
      return clamp(rawY, -1, 1);
    }
    return kb;
  }

  /** Direct positive throttle 0..1 (handles simultaneous throttle and brake for launch control) */
  get throttleAxis() {
    const kb = this.down('KeyW') || this.down('ArrowUp') ? 1 : 0;
    const pad = this.getGamepad();
    if (!pad) return kb;
    const rt = pad.buttons[7]?.value ?? (pad.buttons[7]?.pressed ? 1 : 0);
    if (rt > 0.05) return clamp(rt, 0, 1);
    const rawY = -(pad.axes[1] ?? 0);
    if (rawY > 0.12) return clamp(rawY, 0, 1);
    return kb;
  }

  /** Direct positive brake 0..1 */
  get brakeAxis() {
    const kb = this.down('KeyS') || this.down('ArrowDown') ? 1 : 0;
    const pad = this.getGamepad();
    if (!pad) return kb;
    const lt = pad.buttons[6]?.value ?? (pad.buttons[6]?.pressed ? 1 : 0);
    if (lt > 0.05) return clamp(lt, 0, 1);
    const rawY = -(pad.axes[1] ?? 0);
    if (rawY < -0.12) return clamp(-rawY, 0, 1);
    return kb;
  }

  get handbrake() {
    if (this.down('Space')) return true;
    const pad = this.getGamepad();
    if (pad) {
      return !!(pad.buttons[0]?.pressed || pad.buttons[2]?.pressed); // A or X button
    }
    return false;
  }

  get sprint() {
    return this.down('ShiftLeft') || this.down('ShiftRight') || (this.getGamepad()?.buttons[10]?.pressed ?? false);
  }

  /** Trigger gamepad dual-rumble haptic feedback if supported */
  vibrate(intensity = 0.5, duration = 150) {
    const pad = this.getGamepad();
    if (!pad || !pad.vibrationActuator) return;
    try {
      pad.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: clamp(duration, 50, 1000),
        weakMagnitude: clamp(intensity * 0.65, 0, 1),
        strongMagnitude: clamp(intensity, 0, 1),
      }).catch?.(() => {});
    } catch {}
  }

  /** Call at the start of each frame to update gamepad button transitions */
  pollGamepadButtons() {
    const pad = this.getGamepad();
    this.gamepadButtonsHit.clear();
    if (!pad) return;
    for (let i = 0; i < pad.buttons.length; i++) {
      const pressed = pad.buttons[i].pressed;
      if (pressed && !this.gamepadButtonsDown.has(i)) {
        this.gamepadButtonsHit.add(i);
      }
      if (pressed) this.gamepadButtonsDown.add(i);
      else this.gamepadButtonsDown.delete(i);
    }

    // Right thumbstick camera look
    const lookX = pad.axes[2] ?? 0;
    const lookY = pad.axes[3] ?? 0;
    if (Math.abs(lookX) > 0.12) this.mouseDX += lookX * 18;
    if (Math.abs(lookY) > 0.12) this.mouseDY += lookY * 18;
  }

  /** Call at the end of each frame. */
  endFrame() {
    this.pressed.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.wheel = 0;
  }
}
