// Spieler-Gestell: Kamera, Hände (rechts Zauberstab, links Armschiene), Eingaben für VR und Browser.
import * as THREE from 'three';
import { instantiate } from './assets.js';
import { GLOW } from './fx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
// Lage der Armschiene relativ zum Griff der linken Hand (auf dem Gerät nachzujustieren)
export const BRACER_POSE = { pos: [0.0, 0.0, 0.085], rot: [0, 0, Math.PI / 2] };

export class Rig {
  constructor(renderer, scene, camera) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.dolly = new THREE.Group(); this.dolly.add(camera); scene.add(this.dolly);
    camera.position.set(0, 1.6, 0);
    this.mode = 'desk';
    this.on = {}; // Ereignisse: trigger(down), gripL(down), gripR(down), list(), menu(), settings(), jump()
    this.opt = { turn: 30, vib: true };   // Einstellungen: Drehschritt in Grad (0 = weich drehen), Vibration
    this.jumpY = 0; this.jumpV = 0;       // Sprung: Höhe über dem Boden und Steiggeschwindigkeit
    this.move = { x: 0, z: 0, sprint: false }; this.snapReady = true;
    this.keys = {}; this.mouse = { x: 0, y: 0, down: false };
    this.right = { active: false, source: null, ctrl: null, grip: null }; this.left = { active: false, source: null, ctrl: null, grip: null };
    this.tip = V(); this.aimDir = V(0, 0, -1); this.leftPos = V(); this.rightPos = V();
    this._btn = {};

    // Zauberstab (wandert zwischen VR-Hand und Kamera)
    this.wand = new THREE.Group(); this.wandModel = instantiate('Stab_Lehrling'); this.wand.add(this.wandModel); this.wandBase = 0xb48cff; this.charm = null;
    this.wandGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xb48cff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    this.wandGlow.scale.setScalar(0.1); this.wandGlow.position.set(0, 0, -0.3); this.wand.add(this.wandGlow);
    this.wandTipLocal = V(0, 0, -0.318);
    // Armschiene mit Anzeige
    this.bracer = new THREE.Group(); this.bracer.add(instantiate('Armschiene'));
    this.setDesktop();

    for (let i = 0; i < 2; i++) {
      const ctrl = renderer.xr.getController(i), grip = renderer.xr.getControllerGrip(i);
      this.dolly.add(ctrl, grip);
      const slot = { ctrl, grip, role: null };
      ctrl.addEventListener('connected', (e) => {
        const hand = e.data.handedness === 'left' ? 'left' : 'right';
        slot.role = hand; const H = this[hand]; H.active = true; H.source = e.data; H.ctrl = ctrl; H.grip = grip;
        if (this.mode === 'vr') this.attachVR();
      });
      ctrl.addEventListener('disconnected', () => { if (slot.role) { this[slot.role].active = false; this[slot.role].source = null; } });
      ctrl.addEventListener('selectstart', () => { if (slot.role === 'right') this.on.trigger?.(true); else this.on.triggerL?.(true); });
      ctrl.addEventListener('selectend', () => { if (slot.role === 'right') this.on.trigger?.(false); else this.on.triggerL?.(false); });
      ctrl.addEventListener('squeezestart', () => { if (slot.role === 'right') this.on.gripR?.(true); else this.on.gripL?.(true); });
      ctrl.addEventListener('squeezeend', () => { if (slot.role === 'right') this.on.gripR?.(false); else this.on.gripL?.(false); });
    }
    this.bindDesktop();
  }

  setDesktop() {
    this.mode = 'desk';
    this.camera.add(this.wand); this.wand.position.set(0.2, -0.2, -0.42); this.wand.rotation.set(0.25, 0.15, 0);
    this.camera.add(this.bracer); this.bracer.position.set(-0.26, -0.2, -0.5); this.bracer.rotation.set(1.05, 0.35, 0.1); this.bracer.scale.setScalar(1.6);
  }
  attachVR() {
    if (this.right.ctrl) { this.right.ctrl.add(this.wand); this.wand.position.set(0, 0, 0.02); this.wand.rotation.set(0, 0, 0); }
    if (this.left.grip) { this.left.grip.add(this.bracer); this.bracer.position.set(...BRACER_POSE.pos); this.bracer.rotation.set(...BRACER_POSE.rot); this.bracer.scale.setScalar(1); }
  }
  setVR() { this.mode = 'vr'; this.attachVR(); }

  // Anderen Stab (Modellname), Grundleuchten und Anhänger anlegen
  setWand(model, glow, charm) {
    this.wand.remove(this.wandModel); this.wandModel = instantiate(model); this.wand.add(this.wandModel);
    this.wandBase = glow; this.wandGlow.material.color.set(glow);
    if (this.charm) this.wand.remove(this.charm);
    this.charm = charm; if (charm) { charm.position.set(0, -0.013, 0.062); this.wand.add(charm); }
  }

  pulse(hand, v, ms) { if (!this.opt.vib) return; try { this[hand].source?.gamepad?.hapticActuators?.[0]?.pulse?.(v, ms); } catch (e) { /* kein Rumble */ } }

  bindDesktop() {
    const el = this.renderer.domElement;
    addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.code === 'Tab') { e.preventDefault(); if (!this.keys.Tab) this.on.list?.(); }
      if (e.code === 'Escape') this.on.menu?.();
      if (e.code === 'Space') { e.preventDefault(); if (!this.keys.Space) this.on.jump?.(); }
      if (!this.keys[e.code]) this.on.key?.(e.code, e.key);
      this.keys[e.code] = true;
    });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'desk') return;
      el.setPointerCapture(e.pointerId);
      this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      if (e.button === 2 || e.button === 1) this.look = { x: e.clientX, y: e.clientY };
      else if (e.button === 0) { this.mouse.down = true; this.on.trigger?.(true); }
    });
    el.addEventListener('pointermove', (e) => {
      this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      if (this.look) { this.dolly.rotation.y -= (e.clientX - this.look.x) * 0.004; this.camera.rotation.x = THREE.MathUtils.clamp(this.camera.rotation.x - (e.clientY - this.look.y) * 0.004, -1.2, 1.2); this.look = { x: e.clientX, y: e.clientY }; }
    });
    el.addEventListener('pointerup', (e) => {
      if (e.button === 2 || e.button === 1) { this.look = null; return; }
      if (e.button === 0 && this.mouse.down) { this.mouse.down = false; this.on.trigger?.(false); }
    });
  }

  headPos(out = V()) { return this.camera.getWorldPosition(out); }
  headYaw() { const d = V(); this.camera.getWorldDirection(d); return Math.atan2(d.x, d.z); }
  headForward(dist) { const d = V(); this.camera.getWorldDirection(d); d.y = 0; d.normalize(); return this.headPos().addScaledVector(d, dist); }
  // Strahl durch die Maus (Browser)
  mouseRay() { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(this.mouse.x / innerWidth * 2 - 1, -(this.mouse.y / innerHeight) * 2 + 1), this.camera); return r.ray; }

  // Liest Eingaben, bewegt den Spieler. speed in m/s, canSprint ob Ausdauer da ist. Gibt zurück, ob gesprintet wurde.
  update(dt, speed, sprintMul, canSprint, layout, frozen) {
    let mx = 0, mz = 0, turn = 0, sprint = false;
    if (this.mode === 'vr') {
      for (const hand of ['left', 'right']) {
        const gp = this[hand].source?.gamepad; if (!gp) continue;
        const ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0] || 0, ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1] || 0;
        if (hand === 'left') {
          if (Math.hypot(ax, ay) > 0.15) { mx += ax; mz += ay; }
          if (gp.buttons[3]?.pressed) sprint = true;
          const y = !!gp.buttons[5]?.pressed, x = !!gp.buttons[4]?.pressed;
          if (y && !this._btn.y) this.on.settings?.(); this._btn.y = y;   // Y: Einstellungen
          if (x && !this._btn.x) this.on.menu?.(); this._btn.x = x;       // X: Pause
        } else {
          const a = !!gp.buttons[4]?.pressed, b = !!gp.buttons[5]?.pressed;
          if (a && !this._btn.a) this.on.jump?.(); this._btn.a = a;       // A: Springen
          if (b && !this._btn.b) this.on.list?.(); this._btn.b = b;       // B: Zauberliste
          if (!this.opt.turn) { if (Math.abs(ax) > 0.2) turn = -ax * 2.2 * dt; }   // weich drehen
          else { if (Math.abs(ax) > 0.65 && this.snapReady) { turn = -Math.sign(ax) * this.opt.turn * Math.PI / 180; this.snapReady = false; }
            if (Math.abs(ax) < 0.3) this.snapReady = true; }
        }
      }
    } else {
      const k = this.keys;
      if (k.KeyW || k.ArrowUp) mz -= 1; if (k.KeyS || k.ArrowDown) mz += 1; if (k.KeyA) mx -= 1; if (k.KeyD) mx += 1;
      if (k.KeyQ || k.ArrowLeft) this.dolly.rotation.y += dt * 2; if (k.KeyE || k.ArrowRight) this.dolly.rotation.y -= dt * 2;
      sprint = !!(k.ShiftLeft || k.ShiftRight);
    }
    if (turn) { const c = this.headPos(); this.dolly.position.sub(c).applyAxisAngle(UP, turn).add(c); this.dolly.rotation.y += turn; }
    const l = Math.hypot(mx, mz);
    let sprinting = false;
    if (l > 0 && !frozen) {
      if (l > 1) { mx /= l; mz /= l; }
      sprinting = sprint && canSprint && mz < -0.3;
      const fwd = V(); this.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
      const right = V().crossVectors(fwd, UP).normalize();
      const sp = speed * (sprinting ? sprintMul : 1);
      this.dolly.position.addScaledVector(fwd, -mz * sp * dt).addScaledVector(right, mx * sp * dt);
    }
    if (layout) {
      const head = this.headPos(), p = { x: head.x, z: head.z };
      // Mehrere Stockwerke: colFor(y) liefert die Kollision des Stockwerks, groundAt(x, z, y) den Boden unter den Füßen
      (layout.colFor ? layout.colFor(this.dolly.position.y) : layout.col).resolve(p, 0.3);
      this.dolly.position.x += p.x - head.x; this.dolly.position.z += p.z - head.z;
      // Fußhöhe ohne Sprung: der Boden wird für sie bestimmt, der Sprung kommt obendrauf
      let by = this.dolly.position.y - this.jumpY;
      const gy = layout.groundAt ? layout.groundAt(p.x, p.z, by) : layout.heightAt(p.x, p.z);
      // Große Höhensprünge (Leiter, Sturz) laufen mit begrenztem Tempo, alles andere folgt dem Boden weich
      const dy = gy - by, air = this.jumpY > 0;
      if (Math.abs(dy) > 0.6) { if (dy > 0 || !air) by += Math.sign(dy) * Math.min(Math.abs(dy), (dy > 0 ? 2.1 : 5) * dt); }   // in der Luft fällt man noch nicht in die Tiefe: Lücken lassen sich überspringen
      else by += dy * Math.min(1, dt * 10);
      // Sprung: einfache Wurfbahn
      if (air || this.jumpV > 0) { this.jumpV -= 12.5 * dt; this.jumpY += this.jumpV * dt; if (this.jumpY <= 0) { this.jumpY = 0; this.jumpV = 0; this.on.land?.(); } }
      this.dolly.position.y = by + this.jumpY;
    }
    // Stabspitze, Zielrichtung, Handpositionen
    this.dolly.updateMatrixWorld(true);
    this.wand.localToWorld(this.tip.copy(this.wandTipLocal));
    if (this.mode === 'vr') {
      if (this.right.ctrl) { this.aimDir.set(0, 0, -1).applyQuaternion(this.right.ctrl.getWorldQuaternion(new THREE.Quaternion())).normalize(); this.right.ctrl.getWorldPosition(this.rightPos); }
      if (this.left.grip) this.left.grip.getWorldPosition(this.leftPos);
    } else { const ray = this.mouseRay(); this.aimDir.copy(ray.origin).addScaledVector(ray.direction, 18).sub(this.tip).normalize(); }
    return sprinting;
  }

  // Abspringen (nur vom Boden aus). Gibt zurück, ob der Sprung begonnen hat
  jump(v = 4.3) { if (this.jumpY > 0 || this.jumpV > 0) return false; this.jumpV = v; return true; }
  get baseY() { return this.dolly.position.y - this.jumpY; }

  // Kopf (nicht die Spielfläche) auf einen Punkt setzen
  // y (optional): Höhe des Stockwerks, sonst der Boden der Ebene
  teleport(x, z, yaw, layout, y) {
    this.jumpY = 0; this.jumpV = 0;
    this.dolly.rotation.set(0, yaw, 0); this.dolly.position.set(x, y ?? (layout ? layout.heightAt(x, z) : 0), z);
    this.dolly.updateMatrixWorld(true);
    const h = this.headPos(); this.dolly.position.x += x - h.x; this.dolly.position.z += z - h.z;
    if (this.mode === 'desk') this.camera.rotation.set(0, 0, 0);
  }
}
