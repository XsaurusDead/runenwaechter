// Spieler-Gestell: Kamera, Hände (rechts Zauberstab, links Armschiene), Eingaben für VR und Browser.
import * as THREE from 'three';
import { instantiate } from './assets.js';
import { GLOW } from './fx.js';
import { Zauberstab } from './staebe.js';
import { Hand, SITZ } from './haende.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
// Lage der Armschiene relativ zum Griff der linken Hand (auf dem Gerät nachzujustieren)
export const BRACER_POSE = { pos: [0.0, 0.0, 0.085], rot: [0, 0, Math.PI / 2] };

const LINKS = { vr: SITZ.Griff, desk: { p: V(-0.25, -0.27, -0.44), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0, 0.25, -0.35)) } };   // Ruhelage der linken Hand

const DV = new THREE.Vector3();
export class Rig {
  constructor(renderer, scene, camera) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.dolly = new THREE.Group(); this.dolly.add(camera); scene.add(this.dolly);
    camera.position.set(0, 1.6, 0);
    this.mode = 'desk';
    this.on = {}; // Ereignisse: trigger(down), gripL(down), gripR(down), list(), menu(), jump(), dash()
    this.lauf = new THREE.Vector3(0, 0, -1); this.dashT = 0;
    this.opt = { turn: 30, vib: true };   // Einstellungen: Drehschritt in Grad (0 = weich drehen), Vibration
    this.jumpY = 0; this.jumpV = 0;       // Sprung: Höhe über dem Boden und Steiggeschwindigkeit
    this.move = { x: 0, z: 0, sprint: false }; this.snapReady = true;
    this.keys = {}; this.mouse = { x: 0, y: 0, down: false };
    this.right = { active: false, source: null, ctrl: null, grip: null }; this.left = { active: false, source: null, ctrl: null, grip: null };
    this.tip = V(); this.aimDir = V(0, 0, -1); this.leftPos = V(); this.rightPos = V();
    this._btn = {};

    // Zauberstab (wandert zwischen VR-Hand und Kamera)
    this.wand = new THREE.Group(); this.stab = null; this.wandBase = 0xb48cff; this.charm = null;   // den Stab legt setWand an
    this.wandGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xb48cff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    this.wandGlow.scale.setScalar(0.1); this.wandGlow.position.set(0, 0, -0.3); this.wand.add(this.wandGlow);
    this.wandTipLocal = V(0, 0, -0.318);
    // Armschiene mit Anzeige
    this.bracer = new THREE.Group(); this.bracer.add(this.bracerModel = instantiate('Armschiene'));
    // Hände im Handschuh: die rechte sitzt fest am Stab, die linke am Griff (VR) oder unter der Armschiene (Browser)
    this.handR = new Hand('R'); this.handR.haltung('Stab'); this.handR.position.copy(SITZ.Stab.p); this.handR.quaternion.copy(SITZ.Stab.q); this.wand.add(this.handR);
    this.handL = new Hand('L'); this.handL.traeger = this.handR.traeger = this.dolly; this.linksZiel = { p: V(), q: new THREE.Quaternion() }; this.elle = V();
    this.schwung = { r: V(), l: V(), y: 0, p: 0, vy: 0, vp: 0, lauf: 0, weg: 0, t: 0, malt: 0, mx: 0, my: 0, stoss: -1, st: 0 };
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
    const [bp, br] = this.bracerDesk || [[-0.26, -0.2, -0.5], [1.05, 0.35, 0.1]]; this.camera.add(this.bracer); this.bracer.position.set(...bp); this.bracer.rotation.set(...br); this.bracer.scale.setScalar(1.6);
  }
  attachVR() {
    if (this.right.ctrl) { this.right.ctrl.add(this.wand); this.wand.position.set(0, 0, 0.02); this.wand.rotation.set(0, 0, 0); }
    if (this.left.grip) { this.left.grip.add(this.bracer); this.bracer.position.set(...BRACER_POSE.pos); this.bracer.rotation.set(...BRACER_POSE.rot); this.bracer.scale.setScalar(1); }
  }
  setVR() { this.mode = 'vr'; this.attachVR(); }

  // Anderen Stab (Modellname, Bausatz als Ersatz), Grundleuchten und Anhänger anlegen. figur() baut den Anhänger; er bleibt hängen, solange es derselbe ist
  setWand(model, glow, figur, kit = null, charmId = null) {
    if (this.stab?.name_ !== model) {
      const alt = this.stab, neu = this.stab = new Zauberstab(model, glow, { funken: this.scene, kit }); neu.name_ = model; this.wand.add(neu);
      if (alt) { neu.visible = false; neu.bereit.then(() => { alt.dispose(); neu.visible = true; }); }   // der alte Stab bleibt in der Hand, bis der neue geladen ist
    }
    this.wandBase = glow; this.wandGlow.material.color.set(glow);
    if (charmId === (this.charm?.name_ ?? null)) return; this.charm?.dispose?.(); if (this.charm) this.wand.remove(this.charm);
    this.charm = figur?.() || null; if (this.charm) { this.charm.name_ = charmId; this.charm.position.set(0, -0.013, 0.062); this.wand.add(this.charm); }
  }
  // Schein an der Stabspitze: die neuen Stäbe leuchten selbst, dort reicht ein Hauch
  glimmen(g) { this.wandGlow.scale.setScalar(g * (this.stab?.fertig ? 0.6 : 1)); }
  // Stab und Anhänger bewegen (nach dem Umsetzen der Hände). stufe: 0 Ruhe, 1 Zeichnen, 2 eingerastet
  belebe(dt, t, stufe, farbe) { const s = this.stab; if (!s) return; s.update(dt, t, stufe, farbe); this.charm?.update?.(dt, s.l, s.misch, s.stoss); }

  kleid(stoff, zier) { this.handR.kleid(stoff, zier); this.handL.kleid(stoff, zier); this.leib?.kleid(stoff, zier); }
  // Hände bewegen. links: Haltung der linken Hand, dazu wahlweise ihre Lage { p, q } im Raum ihres Trägers (sonst am Griff)
  belebeHaende(dt, stufe, farbe, links = 'Ruhe', lage = null) {
    const ell = (i) => this.leib ? (gelenk, hin) => this.leib.ellbogen(i, gelenk, hin, dt, this.elle) : null;
    this.handR.zauber(dt, stufe, farbe, this.wandBase); this.handR.tasten(this.mode === 'vr' ? this.right.source?.gamepad : null); this.handR.update(dt, ell(0));
    const L = this.handL, vr = this.mode === 'vr', ort = vr ? this.left.grip : this.camera; if (!ort || vr && !this.left.active) { L.visible = false; return; }
    if (L.parent !== ort) { ort.add(L); L.position.copy((lage || LINKS[this.mode]).p); L.quaternion.copy((lage || LINKS[this.mode]).q); } L.visible = this.wand.visible;
    const z = lage || LINKS[this.mode], k = 1 - Math.exp(-dt * 12); L.position.lerp(vr || lage ? z.p : this.linksZiel.p.copy(z.p).add(this.schwung.l), k); L.quaternion.slerp(z.q, k); L.haltung(links); L.tasten(vr ? this.left.source?.gamepad : null); L.zauber(dt, stufe * 0.4, farbe, this.wandBase); L.update(dt, ell(1));
  }

  // Browser: die Hände leben. Sie atmen, schwingen beim Laufen gegenläufig, ziehen beim Umsehen leicht nach, folgen beim Zeichnen der Maus und stoßen beim Zaubern nach vorn
  wurf() { this.schwung.stoss = 0; }
  schwinge(dt, tempo) {
    const S = this.schwung, k = (v) => 1 - Math.exp(-dt * v), kl = THREE.MathUtils.clamp, y = this.dolly.rotation.y, p = this.camera.rotation.x, w = Math.atan2(Math.sin(y - S.y), Math.cos(y - S.y)), sprung = Math.abs(w) > 1; dt = Math.max(dt, 1e-3);
    S.vy += ((sprung ? 0 : kl(w / dt, -5, 5)) - S.vy) * k(9); S.vp += ((sprung ? 0 : kl((p - S.p) / dt, -4, 4)) - S.vp) * k(9); S.y = y; S.p = p; S.lauf += (Math.min(1.25, tempo / 4.2) - S.lauf) * k(7); S.weg += dt * (4.5 + tempo * 1.1) * Math.min(1, S.lauf * 3); S.t += dt;
    const malt = this.lookBlocked?.() ? 1 : 0; S.malt += (malt - S.malt) * k(12); S.mx += (malt * kl(this.mouse.x / innerWidth * 2 - 1, -1, 1) - S.mx) * k(18); S.my += (malt * kl(1 - this.mouse.y / innerHeight * 2, -1, 1) - S.my) * k(18);
    const r = 1 - S.malt, g = S.lauf * r, a = Math.sin(S.weg), b = Math.sin(S.weg * 2); let st = 0; if (S.stoss >= 0) { S.stoss += dt; const t = S.stoss; st = t < 0.09 ? THREE.MathUtils.smoothstep(t, 0, 0.09) : Math.exp(-(t - 0.09) * 7) * Math.cos((t - 0.09) * 9); if (t > 0.8) S.stoss = -1; }
    S.st = st; S.r.set(0.011 * a * g + 0.010 * S.vy * r + 0.075 * S.mx, 0.009 * b * g + (0.0035 * Math.sin(S.t * 1.5) - 0.008 * S.vp) * r + 0.060 * S.my + 0.022 * st - 0.018 * g, -0.016 * a * g - 0.085 * st);
    S.l.set(0.011 * a * g + 0.010 * S.vy, 0.009 * b * g + 0.0035 * Math.sin(S.t * 1.5 + 0.7) - 0.008 * S.vp - 0.010 * st - 0.012 * g, 0.018 * a * g + 0.022 * st);
  }

  pulse(hand, v, ms) { if (!this.opt.vib) return; try { this[hand].source?.gamepad?.hapticActuators?.[0]?.pulse?.(v, ms); } catch (e) { /* kein Rumble */ } }

  bindDesktop() {
    const el = this.renderer.domElement;
    // Browser: Mauszeiger fangen (Pointer Lock). Dann dreht die Maus die Kamera, gezielt wird über das Fadenkreuz in der Bildmitte.
    // Während eine Rune gezeichnet wird, steht die Kamera still und die Mausbewegung zeichnet. Ohne Pointer Lock (nicht erlaubt
    // oder abgelehnt) bleibt die alte Steuerung: Zeiger zielt, rechte Maustaste gedrückt halten dreht die Kamera.
    this.sens = 1; this.invY = false;                 // Mausempfindlichkeit und umgekehrte Y-Achse (Einstellungen)
    this.canLock = () => false;                       // vom Spiel gesetzt: darf die Maus jetzt gefangen werden?
    this.lookBlocked = () => false;                   // vom Spiel gesetzt: wird gerade eine Rune gezeichnet?
    this.noLock = !('requestPointerLock' in el); this._quiet = false; this._escT = -1e9;
    const center = () => { this.mouse.x = innerWidth / 2; this.mouse.y = innerHeight / 2; };
    this.center = center;
    this.lock = () => {
      if (this.noLock || this.locked || this._pending || this.mode !== 'desk' || !this.canLock()) return;
      this._pending = true; setTimeout(() => { this._pending = false; }, 800);
      try { el.requestPointerLock()?.catch?.(() => {}); } catch (e) { this.noLock = true; }
    };
    this.unlock = () => { if (!this.locked) return; this._quiet = true; document.exitPointerLock(); };
    document.addEventListener('pointerlockchange', () => {
      const now = document.pointerLockElement === el; this._pending = false;
      if (now) { center(); this.look = null; this._lockFails = 0; }
      else if (this.locked && !this._quiet) { this._escT = performance.now(); this.on.unlocked?.(); }   // Esc hat den Zeiger freigegeben
      this.locked = now; this._quiet = false;
      document.body.classList.toggle('mlock', now);
    });
    // Abgelehnt (z. B. kurz nach Esc sperrt der Browser kurz): erst nach drei Fehlschlägen in Folge auf die alte Steuerung wechseln
    this._lockFails = 0;
    document.addEventListener('pointerlockerror', () => { this._pending = false; if (++this._lockFails >= 3) this.noLock = true; });
    addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.code === 'Tab') { e.preventDefault(); if (!this.keys.Tab) this.on.list?.(); }
      if (e.code === 'Escape' && performance.now() - this._escT > 400) this.on.menu?.();
      if (e.code === 'Space') { e.preventDefault(); if (!this.keys.Space) this.on.jump?.(); }
      if (!this.keys[e.code]) this.on.key?.(e.code, e.key);
      this.keys[e.code] = true;
    });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { if (this.mode === 'desk' && Math.abs(e.deltaY) > 1) this.on.rad?.(e.deltaY > 0 ? 1 : -1); }, { passive: true });
    el.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'desk') return;
      // Erster Klick fängt nur den Zeiger, damit dabei nicht aus Versehen gezaubert wird
      if (!this.locked && !this.noLock && this.canLock()) { this.lock(); return; }
      if (!this.locked) { el.setPointerCapture(e.pointerId); this.mouse.x = e.clientX; this.mouse.y = e.clientY; }
      if (!this.locked && (e.button === 2 || e.button === 1)) this.look = { x: e.clientX, y: e.clientY };
      else if (e.button === 0) { if (this.locked) center(); this.mouse.down = true; this.on.trigger?.(true); }
      else if (e.button === 2 && this.locked) this.on.quick?.();   // rechte Maustaste: erster Basiszauber sofort
    });
    el.addEventListener('pointermove', (e) => {
      if (this.mode !== 'desk') return;
      if (this.locked) {
        const mx = e.movementX || 0, my = e.movementY || 0;
        if (Math.abs(mx) > 400 || Math.abs(my) > 400) return;   // Ausreißer mancher Browser beim Fangen
        if (this.lookBlocked()) {   // Rune zeichnen: unsichtbarer Zeiger wandert über den Bildschirm
          this.mouse.x = THREE.MathUtils.clamp(this.mouse.x + mx, 0, innerWidth); this.mouse.y = THREE.MathUtils.clamp(this.mouse.y + my, 0, innerHeight);
        } else { this.turnLook(mx, my); center(); }
        return;
      }
      this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      if (this.look) { this.turnLook(e.clientX - this.look.x, e.clientY - this.look.y); this.look = { x: e.clientX, y: e.clientY }; }
    });
    el.addEventListener('pointerup', (e) => {
      if (this.mode !== 'desk') return;
      if (e.button === 2 || e.button === 1) { this.look = null; return; }
      if (e.button === 0 && this.mouse.down) { this.mouse.down = false; this.on.trigger?.(false); if (this.locked) center(); }
      if (!this.locked) this.lock();   // z. B. nach dem Schließen eines Menüs per Klick: Zeiger gleich wieder fangen
    });
  }
  // Blick drehen (Browser): Pixel der Maus -> Gieren am Körper, Nicken an der Kamera
  turnLook(dx, dy) {
    const k = 0.0024 * this.sens;
    this.dolly.rotation.y -= dx * k;
    this.camera.rotation.x = THREE.MathUtils.clamp(this.camera.rotation.x - dy * k * (this.invY ? -1 : 1), -1.35, 1.35);
  }

  headPos(out = V()) { return this.camera.getWorldPosition(out); }
  headYaw() { const d = V(); this.camera.getWorldDirection(d); return Math.atan2(d.x, d.z); }
  headForward(dist) { const d = V(); this.camera.getWorldDirection(d); d.y = 0; d.normalize(); return this.headPos().addScaledVector(d, dist); }
  // Strahl durch die Maus (Browser)
  mouseRay() { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(this.mouse.x / innerWidth * 2 - 1, -(this.mouse.y / innerHeight) * 2 + 1), this.camera); return r.ray; }

  // Liest Eingaben, bewegt den Spieler. speed in m/s, canSprint ob Ausdauer da ist. Gibt zurück, ob gesprintet wurde.
  update(dt, speed, sprintMul, canSprint, layout, frozen) {
    let mx = 0, mz = 0, turn = 0, hoch = 0, sprint = false, dash = false;
    if (this.mode === 'vr') {
      for (const hand of ['left', 'right']) {
        const gp = this[hand].source?.gamepad; if (!gp) continue;
        const ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0] || 0, ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1] || 0;
        if (hand === 'left') {
          if (Math.hypot(ax, ay) > 0.15) { mx += ax; mz += ay; }
          if (gp.buttons[3]?.pressed) sprint = true;
          const y = !!gp.buttons[5]?.pressed, x = !!gp.buttons[4]?.pressed;
          if (y && !this._btn.y) this.on.list?.(); this._btn.y = y;       // Y: Skilltree
          if (x && !this._btn.x) this.on.menu?.(); this._btn.x = x;       // X: Menü (Pause und Einstellungen)
        } else {
          const a = !!gp.buttons[4]?.pressed, b = !!gp.buttons[5]?.pressed;
          if (a && !this._btn.a) this.on.jump?.(); this._btn.a = a;       // A: Springen (auf dem Besen: steigen)
          if (this.flug) { if (Math.abs(ay) > 0.3 && Math.abs(ay) > Math.abs(ax)) hoch = -Math.sign(ay) * Math.min(1, (Math.abs(ay) - 0.3) / 0.55); else if (a) hoch = 0.85; }
          if (b && !this._btn.b) dash = true; this._btn.b = b;            // B: Dash (nach dem Lesen beider Sticks, damit die Richtung stimmt)
          const st = !!gp.buttons[3]?.pressed; if (st && !this._btn.rs) this.on.map?.(); this._btn.rs = st;   // rechten Stick drücken: Holo-Karte
          if (!this.opt.turn) { if (Math.abs(ax) > 0.2) turn = -ax * 2.2 * dt; }   // weich drehen
          else { if (Math.abs(ax) > 0.65 && this.snapReady) { turn = -Math.sign(ax) * this.opt.turn * Math.PI / 180; this.snapReady = false; }
            if (Math.abs(ax) < 0.3) this.snapReady = true; }
        }
      }
    } else {
      const k = this.keys;
      if (k.KeyW || k.ArrowUp) mz -= 1; if (k.KeyS || k.ArrowDown) mz += 1; if (k.KeyA) mx -= 1; if (k.KeyD) mx += 1;
      if (k.KeyQ || k.ArrowLeft) this.dolly.rotation.y += dt * 2; if (k.KeyE || k.ArrowRight) this.dolly.rotation.y -= dt * 2;
      sprint = !!(k.ShiftLeft || k.ShiftRight); if (this.flug) hoch = (k.Space ? 1 : 0) - (k.KeyX ? 1 : 0);
      // Menü oder Einstellungen offen: Zeiger freigeben, damit man normal klicken kann; sonst beim Zeichnen nicht stören
      if (this.locked && !this.canLock()) this.unlock();
      if (this.locked && !this.lookBlocked()) this.center();
    }
    if (turn) { const c = this.headPos(); this.dolly.position.sub(c).applyAxisAngle(UP, turn).add(c); this.dolly.rotation.y += turn; }
    const l = Math.hypot(mx, mz); { const f = this.camera.getWorldDirection(DV), n = Math.hypot(f.x, f.z) || 1, fx = f.x / n, fz = f.z / n, q = l > 0.2 ? l : 0; this.lauf.set(q ? (-mz * fx - mx * fz) / q : fx, 0, q ? (-mz * fz + mx * fx) / q : fz); } if (dash) this.on.dash?.();
    let sprinting = false, tempo = 0;
    if (this.flug) { tempo = this.flug.schritt(dt, { mx, mz, hoch, sprint: sprint && canSprint, frozen }, layout); sprinting = this.flug?.schub || false; }
    else if (l > 0 && !frozen) {
      if (l > 1) { mx /= l; mz /= l; }
      sprinting = sprint && canSprint && mz < -0.3;
      const fwd = V(); this.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
      const right = V().crossVectors(fwd, UP).normalize();
      const sp = speed * (sprinting ? sprintMul : 1); tempo = sp * Math.min(1, l);
      this.dolly.position.addScaledVector(fwd, -mz * sp * dt).addScaledVector(right, mx * sp * dt);
    }
    const dasht = this.dashT > 0 && !frozen && !this.flug; if (dasht) this.dashSchritt(dt, layout);
    const want = l > 0.3 && !frozen && !this.flug, before = want ? this.headPos() : null;
    if (layout && !this.flug) {
      const head = this.headPos(), p = { x: head.x, z: head.z };
      // Mehrere Stockwerke: colFor(y) liefert die Kollision des Stockwerks, groundAt(x, z, y) den Boden unter den Füßen
      (layout.colFor ? layout.colFor(this.dolly.position.y) : layout.col).resolve(p, layout.koerper || 0.3); layout.schacht?.(p, this.dolly.position.y);
      this.dolly.position.x += p.x - head.x; this.dolly.position.z += p.z - head.z;
      // Fußhöhe ohne Sprung: der Boden wird für sie bestimmt, der Sprung kommt obendrauf
      let by = this.dolly.position.y - this.jumpY;
      const gy = layout.groundAt ? layout.groundAt(p.x, p.z, by) : layout.heightAt(p.x, p.z);
      // Große Höhensprünge (Leiter, Sturz) laufen mit begrenztem Tempo, alles andere folgt dem Boden weich
      // Wer schon stürzt, stürzt weiter: ein Dash oder Sprung mitten im Fall hält ihn nicht in der Luft
      const dy = gy - by, air = !this.sturz && (this.jumpY > 0 || dasht); this.sturz = dy < -0.6 && !air; this.sturzV = this.sturz ? Math.min(9, (this.sturzV || 3.5) + 6 * dt) : 0;
      if (Math.abs(dy) > 0.6) { if (dy > 0 || !air) by += Math.sign(dy) * Math.min(Math.abs(dy), (dy > 0 ? 2.1 : this.sturzV) * dt); }   // in der Luft fällt man noch nicht in die Tiefe: Lücken lassen sich überspringen
      else by += dy * Math.min(1, dt * (dasht ? 22 : 10));
      // Sprung: einfache Wurfbahn
      if (this.jumpY > 0 || this.jumpV > 0) { this.jumpV -= 12.5 * dt; this.jumpY += this.jumpV * dt; if (this.jumpY <= 0) { this.jumpY = 0; this.jumpV = 0; this.on.land?.(); } }
      this.dolly.position.y = by + this.jumpY;
    }
    // Festgeklemmt? Wer laufen will, aber 1,2 s lang nicht vom Fleck kommt und ringsum eingeschlossen ist, wird befreit
    if (layout && before) { this.dolly.updateMatrixWorld(true); const now = this.headPos();
      // Anker: kommt man trotz Laufens 1,2 s lang keine 35 cm von der Stelle (Zittern zwischen Hindernissen zählt nicht), wird geprüft
      const A = this._anchor ||= { x: now.x, z: now.z }; if (Math.hypot(now.x - A.x, now.z - A.z) > 0.35) { A.x = now.x; A.z = now.z; this._stuckT = 0; } else this._stuckT = (this._stuckT || 0) + dt;
      if (this._stuckT > 1.2) { this._stuckT = 0.6; if (this._boxed(layout, now.x, now.z)) this.unstuck(layout); } }
    // Stabspitze, Zielrichtung, Handpositionen
    this.dolly.updateMatrixWorld(true);
    this.wand.localToWorld(this.tip.copy(this.wandTipLocal));
    if (this.mode === 'vr') {
      if (this.right.ctrl) { this.aimDir.set(0, 0, -1).applyQuaternion(this.right.ctrl.getWorldQuaternion(new THREE.Quaternion())).normalize(); this.right.ctrl.getWorldPosition(this.rightPos); }
      if (this.left.grip) this.left.grip.getWorldPosition(this.leftPos);
    } else {
      // Browser: Ziel ist der Punkt, den der Strahl durch Zeiger/Fadenkreuz am Boden trifft (höchstens 40 m) – so fliegt der Zauber genau dorthin
      const ray = this.mouseRay(), o = ray.origin, d = ray.direction; let t = 18;
      if (layout?.heightAt) { for (t = 1.5; t < 40;) { const luft = o.y + d.y * t - layout.heightAt(o.x + d.x * t, o.z + d.z * t); if (luft < 0) break; t += Math.max(0.5, Math.min(3, luft * 0.8)); } t = Math.max(3, t); }
      const goal = o.clone().addScaledVector(d, t);
      // Stab zeigt sanft auf das Ziel (wie eine Hand, die zielt); Grundhaltung leicht schräg
      this.schwinge(dt, frozen ? 0 : tempo); const S = this.schwung, B = this.bracerDesk?.[0] || [-0.26, -0.2, -0.5]; this.wand.position.set(0.2, -0.2, -0.42).add(S.r); this.bracer.position.set(...B).add(S.l);
      this.wand.lookAt(goal); this.wand.rotateY(Math.PI); this.wand.rotateX(0.12 - 0.30 * S.st); this.wand.rotateZ(-0.05 * S.vy * (1 - S.malt));
      this.wand.updateMatrixWorld(true); this.wand.localToWorld(this.tip.copy(this.wandTipLocal));
      this.aimDir.copy(goal).sub(this.tip).normalize();
    }
    return sprinting;
  }

  // Ist der Platz frei? (keine Kollision, begehbar, kein Abgrund)
  _free(layout, x, z) {
    const col = layout.colFor ? layout.colFor(this.dolly.position.y) : layout.col, p = { x, z }; col.resolve(p, layout.koerper || 0.3);
    return Math.hypot(p.x - x, p.z - z) < 0.06 && (!layout.walkAt || layout.walkAt(x, z)) && !(layout.pitAt && layout.pitAt(x, z));
  }
  // Eingeklemmt? Dann ist von hier aus in (fast) keine Richtung ein halber Meter frei
  _boxed(layout, x, z) { let n = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; if (this._free(layout, x + Math.cos(a) * 0.5, z + Math.sin(a) * 0.5)) n++; } return n < 2; }
  // Befreien: setzt den Spieler auf den nächsten freien Platz, von dem aus man wieder laufen kann. Gibt zurück, ob es einen gab
  unstuck(layout) {
    if (!layout) return false; const h = this.headPos();
    for (let r = 0.7; r < 9; r += 0.35) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 + r, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r;
      if (!this._free(layout, x, z) || this._boxed(layout, x, z)) continue;
      this.dolly.position.x += x - h.x; this.dolly.position.z += z - h.z; this._stuckT = 0; this._anchor = null; this.on.freed?.(); return true; }
    return false;
  }

  // Dash: los in Laufrichtung (steht man still, in Blickrichtung). Die Strecke wird in kleinen Schritten zurückgelegt, damit man durch keine Wand gerät; vor steilen Stufen endet sie
  dash(weg, dauer) { if (this.dashT > 0) return false; this.dashD = { x: this.lauf.x, z: this.lauf.z, v: weg / dauer, T: dauer }; this.dashT = dauer; return true; }
  dashSchritt(dt, layout) {
    const D = this.dashD, t = Math.min(dt, this.dashT), u = 1 - (this.dashT - t / 2) / D.T, s = D.v * (1.5 - u) * t; this.dashT -= dt; const n = Math.max(1, Math.ceil(s / 0.14)), e = s / n;
    this.dolly.updateMatrixWorld(true); const h = this.headPos(), col = layout ? (layout.colFor ? layout.colFor(this.dolly.position.y) : layout.col) : null, by = this.dolly.position.y - this.jumpY, hoch = (x, z) => layout ? (layout.groundAt ? layout.groundAt(x, z, by) : layout.heightAt(x, z)) : 0; let x = h.x, z = h.z, y = hoch(x, z);
    for (let i = 0; i < n; i++) { const p = { x: x + D.x * e, z: z + D.z * e }; col?.resolve(p, layout?.koerper || 0.3); layout?.schacht?.(p, by); const ny = hoch(p.x, p.z); if (ny - y > e * 1.6 + 0.12 || (p.x - x) * D.x + (p.z - z) * D.z < e * 0.15) { this.dashT = Math.min(this.dashT, 0.04); break; } x = p.x; z = p.z; y = ny; }
    this.dolly.position.x += x - h.x; this.dolly.position.z += z - h.z;
  }

  // Abspringen (nur vom Boden aus). Gibt zurück, ob der Sprung begonnen hat
  // doppelt: in der Luft darf man einmal nachspringen (Fähigkeit)
  jump(v = 5.0, doppelt = false) { if (this.sturz || this.flug) return false; if (this.jumpY > 0 || this.jumpV > 0) { if (!doppelt || this.nachsprung || this.jumpV > 3.5) return false; this.nachsprung = true; this.jumpV = v; return true; } this.jumpV = v; this.nachsprung = false; return true; }
  get baseY() { return this.dolly.position.y - this.jumpY; }

  // Kopf (nicht die Spielfläche) auf einen Punkt setzen
  // y (optional): Höhe des Stockwerks, sonst der Boden der Ebene
  // yaw: wohin man danach blickt (in VR wird die Drehung des Kopfes im Raum abgezogen); null: Drehung beibehalten
  teleport(x, z, yaw, layout, y) {
    this.jumpY = 0; this.jumpV = 0; this.dashT = 0; this.sturz = false;
    if (yaw != null && this.mode === 'vr') { const q = this.camera.quaternion, f = V(0, 0, -1).applyQuaternion(q); if (Math.hypot(f.x, f.z) < 0.35) f.set(0, -Math.sign(f.y), 0).applyQuaternion(q); yaw -= Math.atan2(-f.x, -f.z); }   // steil nach oben oder unten: der Scheitel zeigt, wohin man steht
    this.dolly.rotation.set(0, yaw ?? this.dolly.rotation.y, 0); this.dolly.position.set(x, y ?? (layout ? layout.heightAt(x, z) : 0), z);
    this.dolly.updateMatrixWorld(true);
    const h = this.headPos(); this.dolly.position.x += x - h.x; this.dolly.position.z += z - h.z;
    if (this.mode === 'desk') this.camera.rotation.set(0, 0, 0); this.flug?.umgesetzt();
  }
}
