// Plastische Anzeigen aus dem Sternenwerk: Armschiene mit Glasröhren, Schwingen für Ansagen, Lebensbalken und Zeigerstern.
// Alles hier ist nur Bild: Werte und Zeiten kommen von main.js und view.js. Ohne Kit (werkDa() ist falsch) bleiben dort die flachen Fassungen.
import * as THREE from 'three';
import { WerkStueck, vorneText } from './sternenwerk.js';

const TAU = Math.PI * 2, klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const feder = (s, ziel, k, d, dt) => { s.v += (ziel - s.x) * k * dt; s.v *= Math.exp(-d * dt); s.x += s.v * dt; return s.x; };
const hoch = new THREE.Vector3(), quer = new THREE.Vector3(), ort = new THREE.Vector3();

// ---------------------------------------------------------------- Armschiene: Leben, Ausdauer, Mana als Flüssigkeit. Sie schwappt mit der Hand, das Herz schlägt bei wenig Leben schneller.
export class Schiene {
  constructor(arm) {
    this.herz = 0; this.stoss = 0; this.f = [{ x: 0, v: 0 }, { x: 0, v: 0 }, { x: 0, v: 0 }]; this.k = { x: 0, v: 0 }; this.unruhe = 0; this.alt = new THREE.Vector3(); this.hp = null; this.voll = [0, 0, 0];
    this.W = new WerkStueck('Schiene', { welt: true, teil: (i, n, t, o) => { if (n === 'Herz') o[6] *= 1 + 0.20 * this.herz + 0.25 * this.stoss; else if (n === 'Blitz') o[6] *= 1 + 0.3 * this.voll[1]; else if (n === 'Tropfen') o[6] *= 1 + 0.3 * this.voll[2]; } });
    const m = this.mesh = this.W.mesh; m.rotation.x = -Math.PI / 2; m.position.y = 0.0345; this.W.U.uStand.value.w = 0.064 / 0.0132; arm.add(m);
  }
  update(dt, t, s) {
    if (!this.mesh.parent.visible) { this.alt.set(0, 0, 0); return; } dt = Math.min(dt, 0.04); const U = this.W.U, w = [s.hp / s.maxHp, s.stamina / (s.maxStamina || 100), s.mana / s.maxMana];
    if (this.hp != null && s.hp < this.hp - 0.5) this.stoss = 1; this.hp = s.hp; this.stoss = Math.max(0, this.stoss - dt * 2.6);
    this.f.forEach((f, i) => { const vor = f.x; feder(f, klemm(w[i]), 90, 13, dt); this.unruhe = Math.min(0.5, this.unruhe + Math.abs(f.x - vor) * 2.4); this.voll[i] = Math.max(0, this.voll[i] - dt * 2.2); if (vor < 0.985 && f.x >= 0.985 && w[i] >= 1) this.voll[i] = 1; });
    U.uStand.value.set(klemm(this.f[0].x), klemm(this.f[1].x), klemm(this.f[2].x), U.uStand.value.w);
    // Neigung: Schwerkraft im Raum der Schiene, dazu Trägheit aus der Bewegung der Hand
    const E = this.mesh.matrixWorld.elements; quer.set(E[0], E[1], E[2]).normalize(); ort.set(E[12], E[13], E[14]); if (this.alt.lengthSq() === 0) this.alt.copy(ort); const v = hoch.copy(ort).sub(this.alt).divideScalar(Math.max(dt, 0.004)); this.alt.copy(ort); const tempo = Math.min(4, v.length());
    feder(this.k, klemm(-quer.y * 1.2 - v.dot(quer) * 0.35, -1, 1), 55, 3.2, dt); this.unruhe += (Math.min(0.34, tempo * 0.09) - this.unruhe) * Math.min(1, dt * 2.4); U.uNeig.value.set(this.k.x, this.unruhe, 0, 0);
    // Herzschlag: zwei Schläge, bei wenig Leben schnell und hell
    const takt = s.low ? 1.9 : 0.85, h = (t * takt) % 1; this.herz = Math.exp(-Math.pow((h - 0.10) / 0.055, 2)) + 0.6 * Math.exp(-Math.pow((h - 0.30) / 0.065, 2)); if (!s.low) this.herz *= 0.35;
    U.uPuls.value = 1 + (s.low ? 0.9 * this.herz : 0) + 1.2 * this.stoss; this.W.stelle(t);
  }
}

// ---------------------------------------------------------------- Ansage: Das Medaillon springt auf, die Schwingen klappen Feder für Feder aus, danach erscheint die Schrift
export class Ansage {
  constructor(panel) {
    this.panel = panel; this.a = { x: 0, v: 0 }; this.b = { x: 0, v: 0 }; this.zeit = 0;
    this.W = new WerkStueck('Schwingen', { vorn: true, order: 2098, teil: (i, n, t, o) => this.teil(n, o) }); this.mesh = this.W.mesh; this.mesh.position.z = 0.002; panel.mesh.add(this.mesh); panel.mesh.scale.setScalar(1.15); const m = panel.mesh.material; m.depthTest = true; vorneText(m); m.needsUpdate = true;
  }
  teil(n, o) {
    const m = /^(Feder|Deck)([RL])(\d)$/.exec(n); if (m) { const v = m[2] === 'R' ? 1 : -1, i = +m[3], deck = m[1] === 'Deck', w = deck ? 10 + i * 17 : 4 + i * 11.5, z = klemm(this.a.x * 1.7 - (6 - i) * 0.10 - (deck ? 0 : 0.08), 0, 1.25), q = 1 - z; o[5] += v * q * (88 - w) * Math.PI / 180; o[6] *= 0.18 + 0.82 * Math.min(1, z * 1.15); return; }
    if (n.startsWith('Leiste')) { o[6] *= klemm(this.b.x, 0.001, 1.2); return; } if (n.startsWith('Kranz')) { o[5] += (1 - this.a.x) * 3 * (n === 'Kranz' ? 1 : -1); return; } if (n === 'Tropfen') o[6] *= klemm(this.b.x, 0.001, 1.2);
  }
  zeige(farbe) { this.a.x = this.b.x = 0; this.a.v = this.b.v = 0; this.zeit = 0; const c = new THREE.Color(farbe || '#58c8ff'), h = Math.max(c.r, c.g, c.b, 0.01); this.W.U.uTon.value.set(c.r / h, c.g / h, c.b / h).addScalar(0.10); this.W.U.uStein.value.set(c.r / h, c.g / h, c.b / h).addScalar(0.06).multiplyScalar(0.6); }
  // rest: Sekunden bis zum Ende
  update(dt, t, rest) {
    dt = Math.min(dt, 0.033); this.zeit += dt; const zu = rest < 0.42; feder(this.a, zu ? 0 : 1, zu ? 150 : 120, zu ? 20 : 12, dt); feder(this.b, zu ? 0 : this.zeit > 0.12 ? 1 : 0, 170, zu ? 24 : 15, dt); const s = klemm(this.zeit / 0.16) * klemm(rest / 0.16 + 0.02); this.mesh.scale.setScalar(Math.max(0.01, s)); this.W.U.uAuf.value = klemm(this.a.x, 0, 1.2); this.W.stelle(t + 3);
    this.panel.mesh.material.opacity = klemm((this.zeit - 0.16) / 0.26) * klemm((rest - 0.10) / 0.30);
  }
}

// ---------------------------------------------------------------- Lebensbalken: Glasröhre; was ein Treffer kostet, glüht kurz nach. Beim Boss sitzt bei halbem Leben ein Phasenring mit Stein.
const LANG = { Bossbalken: 3.0, Minibalken: 2.0, Kleinbalken: 1.0 }, DICK = { Bossbalken: 0.108, Minibalken: 0.078, Kleinbalken: 0.034 };
function schild(name, w, h, farbe) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); let k = c.height * 0.66; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${k}px Cinzel, Georgia, serif`; const b = g.measureText(name).width; if (b > 960) { k *= 960 / b; g.font = `700 ${k}px Cinzel, Georgia, serif`; }
  const y = c.height * 0.54, a = g.createLinearGradient(0, y - k * 0.45, 0, y + k * 0.42); a.addColorStop(0, farbe[0]); a.addColorStop(0.5, farbe[1]); a.addColorStop(0.52, farbe[2]); a.addColorStop(1, farbe[1]); g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = a; g.fillText(name, 512, y); g.shadowBlur = 0; g.shadowOffsetY = 0; g.fillText(name, 512, y);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.raycast = () => {}; m.renderOrder = 953; m.userData.dispose = () => { tex.dispose(); m.geometry.dispose(); m.material.dispose(); }; return m;
}
export class Balken {
  // art: Bossbalken, Minibalken oder Kleinbalken · w: Breite der Röhre in Metern · phasen: mit Strich bei halbem Leben
  constructor(art, w, name = '', phasen = 0) {
    this.art = art; this.phasen = phasen; this.x = 1; this.nach = 1; this.warte = 0; this.ruck = 0; this.zwei = false; this.blitz = 0; this.an = 0; this.t = Math.random() * 20;
    this.W = new WerkStueck(art, { teil: art === 'Bossbalken' ? (i, n, t, o) => { if (n === 'Strich') { o[6] *= this.phasen ? 1 + 0.55 * this.blitz * Math.abs(Math.sin(this.blitz * 7)) + 0.02 * this.an * Math.sin(t * 6) : 0.001; } } : null }); const k = w / LANG[art], m = this.W.mesh; m.scale.setScalar(k); if (art === 'Kleinbalken') m.scale.set(k, k * 1.35, k * 1.35);
    this.bar = new THREE.Group(); this.bar.add(m); this.mesh = m; const U = this.W.U; U.uStand.value.set(1, 1, 0, LANG[art] / (DICK[art] * 2) / (art === 'Kleinbalken' ? 1.35 : 1)); U.uStein.value.set(0.55, 0.85, 1); if (art === 'Minibalken') U.uFA.value.set(0xff5a3a);
    if (name) { const s = art === 'Bossbalken' ? schild(name, 1.84, 0.235, ['#fff6d8', '#ffdf8a', '#e0a040']) : schild(name, 1.40, 0.18, ['#ffffff', '#dfeaff', '#98b4dc']); s.position.set(0, art === 'Bossbalken' ? 0.412 : 0.308, 0.006); m.add(s); }
    m.userData.dispose = () => this.W.weg();
  }
  update(dt, hp) {
    this.t += dt; const U = this.W.U; hp = klemm(hp); if (hp < this.x - 0.0005) { this.warte = 0.45; this.ruck = Math.min(1, this.ruck + 0.35 + (this.x - hp) * 6); } if (hp > this.nach) this.nach = hp;
    this.x += (hp - this.x) * Math.min(1, dt * 18); if (this.warte > 0) this.warte -= dt; else this.nach += (hp - this.nach) * Math.min(1, dt * 4.5); if (this.nach - hp < 0.002) this.nach = hp; this.ruck = Math.max(0, this.ruck - dt * 3.2);
    U.uStand.value.x = this.x < 0.002 ? 0 : this.x; U.uStand.value.y = Math.max(this.x, this.nach); U.uNeig.value.y = 0.03 + 0.40 * this.ruck; U.uPuls.value = 1 + 0.5 * this.ruck;
    if (this.phasen) {   // unter dem Strich: Stein und Flüssigkeit glühen, der Balken pulst
      const zwei = hp <= 0.5; if (zwei !== this.zwei) { this.zwei = zwei; if (zwei) this.blitz = 1; } this.blitz = Math.max(0, this.blitz - dt * 0.7); this.an += ((zwei ? 1 : 0) - this.an) * Math.min(1, dt * 4); const a = this.an, p = 0.85 + 0.15 * Math.sin(this.t * 5);
      U.uStein.value.set(0.55 + 0.6 * a, 0.85 - 0.55 * a * p, 1 - 0.86 * a); U.uFA.value.setRGB(1, 0.043 + 0.05 * a * p, 0.085 - 0.075 * a); U.uPuls.value *= 1 + a * (0.12 + 0.12 * Math.sin(this.t * 5)) + this.blitz * 0.8;
    }
    if (this.W.n > 1 || !this.gestellt) { this.gestellt = true; this.W.stelle(this.t); }
  }
}

// ---------------------------------------------------------------- Zeigerstern auf Tafeln und Menüs
export class Zeiger {
  constructor() { this.W = new WerkStueck('Zeiger', { vorn: true, order: 2300 }); this.mesh = this.W.mesh; this.mesh.visible = false; this.k = { x: 0, v: 0 }; this.druck = 0; this.W.U.uTief.value = -0.0004; }
  tupf() { this.druck = 1; }
  update(dt, t, kamera) { const m = this.mesh; if (!m.visible) { this.k.x = 0.2; this.k.v = 0; return; } this.druck = Math.max(0, this.druck - dt * 6); feder(this.k, 1, 320, 16, Math.min(dt, 0.033)); kamera.getWorldQuaternion(m.quaternion); m.scale.setScalar(0.0165 * this.k.x * (1 - 0.35 * this.druck)); this.W.stelle(t); }
}
