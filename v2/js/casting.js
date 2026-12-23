import * as art from '../../sternensiegel/atelier.js';
// Zaubern mit Einrasten: Abzug halten und Rune zeichnen -> erkannt = eingerastet -> zielen -> loslassen wirkt.
import * as THREE from 'three';
import { GLOW } from './fx.js';
import { Leuchtspur } from './spur.js';
import { matchRunes, prefixScore, RUNES } from './runes.js';
import { SPELLS, zeitK } from './spells.js';
import { upOf } from './progress.js';
import { sfx } from './audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Schwellen fürs Einrasten (strenger seit der Spiralen-Rückmeldung): Mindestgüte, Abstand zur zweitbesten Rune und wie lange
// die Stabspitze am Ende stillstehen muss. Kann die Zeichnung noch der Anfang einer anderen ausgerüsteten Rune sein, rastet
// sie erst nach längerem Verweilen ein (oder beim Loslassen, dann zählt die fertige Zeichnung).
const LOCK_SCORE = 0.83, LOCK_MARGIN = 0.045, BASE_SCORE = 0.7, BASE_MARGIN = 0.025;
const DWELL = { base: 0.14, line: 0.18, rune: 0.24, closed: 0.08, wait: 0.5, waitLine: 0.32 };

export class Casting {
  constructor(game) {
    this.g = game; this.rig = game.rig;
    this.state = 'idle'; // idle | draw | locked
    this.pts3 = []; this.pts2 = []; this.len = 0; this.still = 0; this.evalT = 0; this.locked = null; this.guess = null;
    this.q0 = new THREE.Quaternion();
    // Leuchtspur der Zeichnung (im Raum des Spielers, damit sie beim Laufen mitkommt; am PC vor der Kamera)
    this.spur = new Leuchtspur({ flug: () => this.rig.stab?.flug }).an(this.rig.dolly);   // hängt von Anfang an in der Szene, damit warm.js die Shader vorab übersetzt
    // Ziellinie und Zielpunkt
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 5, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.beam.visible = false; game.scene.add(this.beam);
    this.dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false })); this.dot.scale.setScalar(0.5); this.dot.visible = false; game.scene.add(this.dot);
    // Browser: Zeichnung als 2D-Linie
    this.cv = document.getElementById('draw'); this.c2 = this.cv?.getContext('2d');
  }

  begin() {
    if (this.state !== 'idle' || !this.g.canCast()) return;
    this.state = 'draw'; this.pts3 = []; this.pts2 = []; this.len = 0; this.still = 0; this.anchor = null; this.evalT = 0; this.locked = null; this.guess = null; this.t = 0;
    const qd = this.rig.dolly.getWorldQuaternion(new THREE.Quaternion()).invert();
    this.q0.copy(this.rig.camera.getWorldQuaternion(new THREE.Quaternion())).premultiply(qd);
    this.right = V(1, 0, 0).applyQuaternion(this.q0); this.up = V(0, 1, 0).applyQuaternion(this.q0);
    const vr = this.rig.mode === 'vr', spur = this.g.trail?.()?.id || 'standard';
    if (vr) this.spur.beginne(spur, this.rig.dolly, this.right, this.up, V(0, 1, 0)); else this.spur.beginne(spur, this.rig.camera, V(1, 0, 0), V(0, 1, 0), V(0, 1, 0).applyQuaternion(this.rig.camera.getWorldQuaternion(new THREE.Quaternion()).invert()), false);
    this.rig.pulse('right', 0.15, 30); sfx('draw');
  }

  // Loslassen: eingerastet -> wirken, sonst verpufft
  end() {
    if (this.state === 'locked') { const L = this.locked; this.wirkt(L); this.reset(); this.g.onRune?.(L.res.score); this.g.cast(L.entry, this.rig.tip.clone(), this.rig.aimDir.clone()); return; }
    if (this.state !== 'draw') return;
    // Letzter Versuch beim Loslassen (wer nicht stillhält, bekommt trotzdem seinen Zauber, wenn die Rune klar ist)
    const m = this.evaluate(true);
    if (m) { this.wirkt(m); this.reset(); this.g.onRune?.(m.res.score); this.g.cast(m.entry, this.rig.tip.clone(), this.rig.aimDir.clone()); return; }
    const big = this.rig.mode === 'vr' ? this.len > 0.12 : this.len > 40;
    // Kurzes Antippen des Abzugs löst nichts aus: gezaubert wird nur mit einer gezeichneten Rune (Basiszauber: ein Strich oder ein Winkel)
    if (big) { sfx('fizzle'); this.stieben(14, 0x777777, 1, 0.5); this.g.floatText('?', '#bbbbbb'); }
    this.reset();
  }
  // Funkenstoß an der Stabspitze: feine Funken des Stabs; die großen Glutpunkte der Effekte lägen dicht vor den Augen und verdeckten das Ziel (nur noch ohne neuen Stab)
  stieben(n, farbe, tempo, leben) {
    const f = this.rig.stab?.flug; if (!f) return this.g.fx.emit(this.rig.tip, n, farbe, { speed: tempo, life: leben });
    const c = new THREE.Color(farbe), v = V(); for (let i = 0; i < n; i++) f.neu(this.rig.tip, v.randomDirection().multiplyScalar(tempo * (0.25 + 0.5 * Math.random())), 0.004 + 0.007 * Math.random(), leben * (0.7 + 0.8 * Math.random()), 0.1, i % 3 ? 2 : 1, c);
    f.netz.visible = true;
  }
  // Der Zauber verlässt den Stab: Siegel fliegt voraus, der Stab entlädt sich
  wirkt(m) { if (this.g.blocked(m.entry)) return; const f = SPELLS[m.entry.id].color; this.spur.wirke(f); this.rig.stab?.wirken(f); this.rig.handR?.stoss(1); }
  cancel() { if (this.state !== 'idle') { this.reset(); sfx('fizzle'); } }
  reset() { this.state = 'idle'; this.locked = null; this.spur.verpuffe(); this.beam.visible = false; this.dot.visible = false; this.rig.glimmen(0.1); this.rig.wandGlow.material.color.set(this.rig.wandBase ?? 0xb48cff); this.drawMouse(null); }

  evaluate(final) {
    const eq = this.g.equipped().filter(e => e);
    const minLen = this.rig.mode === 'vr' ? 0.14 : 45;
    if (this.len < minLen || this.pts2.length < 4) return null;
    const ids = [...new Set(eq.map(e => SPELLS[e.id].rune))];
    const res = matchRunes(this.pts2, ids);
    this.guess = res;
    if (!res.id) return null;
    // Basiszauber (die beiden eigenen des Magiers) sind bewusst nachsichtig: sie müssen im Getümmel sicher gelingen.
    // Gefundene Zauber verlangen weiterhin eine sauber gezeichnete Rune.
    const isBase = eq.some(e => e.key[0] === 'b' && SPELLS[e.id].rune === res.id);
    // Je eindeutiger (großer Abstand zur zweitbesten Rune), desto weniger Formtreue wird verlangt – höchstens 0,07 weniger
    const ease = Math.min(0.07, Math.max(0, res.margin - 0.2) * 0.35);
    if (res.score < (isBase ? BASE_SCORE : LOCK_SCORE) - ease || res.margin < (isBase ? BASE_MARGIN : LOCK_MARGIN)) return null;
    const rune = RUNES[res.id], entry = eq.find(e => SPELLS[e.id].rune === res.id);
    if (!final) {
      // Noch am Zeichnen? Passt die Zeichnung fast so gut zum Anfang einer anderen ausgerüsteten Rune (z. B. die erste Windung
      // einer Spirale zum Kreis), wird weitergezeichnet statt eingerastet
      const longer = ids.some(id => id !== res.id && prefixScore(this.pts2, id) > res.score - 0.05);
      const need = longer ? (rune.line != null ? DWELL.waitLine : DWELL.wait)
        : (rune.closed && res.closed && res.score > 0.88 ? DWELL.closed : isBase ? DWELL.base : rune.line != null ? DWELL.line : DWELL.rune) * zeitK(upOf(entry.id));   // Verbesserung „Zauberzeit“
      if (this.still < need) return null;
    }
    return { entry, res };
  }

  update(dt) {
    const rig = this.rig, vr = rig.mode === 'vr';
    if (this.state === 'draw') {
      this.t += dt;
      // Punkt aufnehmen
      let moved = 0;
      if (vr) {
        const p = rig.dolly.worldToLocal(rig.tip.clone()), last = this.pts3[this.pts3.length - 1];
        moved = last ? last.distanceTo(p) : 1;
        if (!last || moved > 0.004) {
          if (last) this.len += moved;
          this.pts3.push(p); this.pts2.push({ x: p.dot(this.right), y: p.dot(this.up) });
          this.spur.punkt(p);
          if (this.pts3.length % 6 === 0) rig.pulse('right', 0.05, 10);
        } else this.spur.kopf(p);
        // Einrasten durch Verweilen: bleibt die Stabspitze kurz in einer kleinen Kugel (3,5 cm), gilt die Rune als fertig.
        // Gemessen wird relativ zum eigenen Körper (Laufen, Drehen und Springen zählen nicht) und unabhängig von der Bildrate;
        // leichtes Zittern der Hand in Bewegung setzt die Zeit nicht mehr zurück.
        if (!this.anchor || this.anchor.distanceTo(p) > 0.035) { (this.anchor ||= p.clone()).copy(p); this.still = 0; } else this.still += dt;
      } else {
        const m = rig.mouse, last = this.pts2[this.pts2.length - 1];
        moved = last ? Math.hypot(m.x - last.x, -m.y - last.y) : 99;
        if (!last || moved > 2) { if (last) this.len += moved; this.pts2.push({ x: m.x, y: -m.y }); if (moved > 6) this.still = 0; this.spur.punkt(this.vorKamera(m)); this.drawMouse(this.pts2); } else this.still += dt;
      }
      rig.glimmen(0.16 + Math.sin(this.t * 30) * 0.02);
      this.evalT -= dt;
      if (this.evalT <= 0) {
        this.evalT = 0.05;
        const m = this.evaluate(false);
        if (m) this.lock(m);
      }
    } else if (this.state === 'locked') {
      // Zielen: Linie vom Stab bis zum Auftreffpunkt
      const o = rig.tip, d = rig.aimDir, H = this.g.layout.heightAt;
      let t = 0.5; for (; t < 45; t += 0.6) if (o.y + d.y * t < H(o.x + d.x * t, o.z + d.z * t) + 0.05) break;
      const hit = this.g.aimAssist(o, d, t);
      const end = hit || o.clone().addScaledVector(d, t);
      const dir = end.clone().sub(o), len = dir.length();
      this.beam.position.copy(o); this.beam.scale.set(1, len, 1); this.beam.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
      this.dot.position.copy(end); this.dot.scale.setScalar(0.25 + len * 0.02 + Math.sin(performance.now() / 90) * 0.04);
      rig.glimmen(0.26 + Math.sin(performance.now() / 60) * 0.03);
      if (!this.g.canCast()) this.reset();
    }
  }

  lock(m) {
    const sp = SPELLS[m.entry.id];
    const why = this.g.blocked(m.entry);
    if (why) { this.g.floatText(why, '#ffb060'); sfx('locked'); this.reset(); return; }
    this.state = 'locked'; this.locked = m;
    this.spur.raste(sp.color); this.beam.material.color.set(sp.color); this.dot.material.color.set(sp.color); this.beam.visible = true; this.dot.visible = true;
    this.rig.wandGlow.material.color.set(sp.color);
    this.rig.pulse('right', 0.7, 60); sfx('lock');
    this.stieben(18, sp.color, 1.4, 0.4);
    this.g.floatText(sp.name, '#' + new THREE.Color(sp.color).getHexString());
    this.drawMouse(null);
  }

  // Zustand für den Stab: 0 Ruhe, 1 Zeichnen, 2 eingerastet; dazu die Zauberfarbe
  get stufe() { return this.state === 'locked' ? 2 : this.state === 'draw' ? 1 : 0; }
  get farbe() { return this.locked ? SPELLS[this.locked.entry.id].color : null; }

  // Mauspunkt → Punkt einen Meter vor der Kamera (im Raum der Kamera)
  vorKamera(m) { const c = this.rig.camera, h = Math.tan(THREE.MathUtils.degToRad(c.fov / 2)) / (c.zoom || 1); return V((m.x / innerWidth * 2 - 1) * h * c.aspect, -(m.y / innerHeight * 2 - 1) * h, -1); }

  // Browser: Anfang und Stift der Zeichnung (das Band selbst zeichnet spur.js im Raum)
  drawMouse(pts) {
    const c = this.c2; if (!c) return;
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
    if (!pts || pts.length < 2) return;
    art.jewel(c,pts[0].x,-pts[0].y,7,'#ffde94'); art.icon(c,'Stern',pts.at(-1).x,-pts.at(-1).y,21,'#b4fff8');
  }
}
