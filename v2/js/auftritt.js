// Auftritt der Gegner, die mitten im Spiel dazukommen (Hinterhalt, Wellen an Schrein und Siegel, Wespennest, Streuner in der Nähe). Bisher standen sie im nächsten Bild einfach da.
//   Läufer   Ebene 1: Dornenranken brechen als geschlossene Knospe aus der Erde, klappen auf, das Tier springt heraus. Ebene 2: Eisdornen sprengen den Schnee. Ebene 4: Sprung aus dem Sand
//   Flieger  Laub, Flocken oder Sand wirbeln zusammen und verdichten sich zur Gestalt
//   Aufmerken  Wer den Spieler bemerkt (oder vor ihm flieht), duckt sich, fährt hoch und setzt wieder auf, im Rudel leicht versetzt. Bisher: aus dem Stand ins Rennen
//   Gräber   Mumien, Skorpione und Skelette haben eine eigene Bewegung; unter ihnen reißt jetzt der Boden auf
// Nur Bild: Ort, Laufweg und Angriffe rechnet weiter die Simulation. Alles hängt am Modell unter v.root und ist nach 0,95 s wieder genau in Ruhelage.
// Aufruf in view.js: neu(v) am Ende von createEnemy, update(dt) nach der Schleife über die Gegner. Die Netze stehen von Anfang an in der Ebene, damit sie beim Laden mit übersetzt werden.
import * as THREE from 'three';
import { RFT } from './rfmove.js';
import { istLeicht } from './himmel.js';
import { sfx } from './audio.js';
import { BODEN, stoff, zufall, einschlag, lager } from './wucht.js';

const N = 10, NAH = 24, T0 = 0.20, T1 = 0.70, T2 = 0.95, C = (...a) => new THREE.Color(...a), klemm = THREE.MathUtils.clamp, weich = THREE.MathUtils.smoothstep;
const ART = {   // Farben der Blätter/Flocken (a, b), der Ranken oder Dornen (r, s) und des Saums, mit dem sich Flieger verdichten
  1: { art: 0, a: C(0.10, 0.26, 0.035), b: C(0.42, 0.20, 0.03), r: C(0.085, 0.052, 0.022), s: C(0.085, 0.19, 0.028), saum: C(0.55, 1.0, 0.25), dorn: true },
  2: { art: 1, a: C(0.86, 0.94, 1.0), b: C(0.42, 0.72, 0.98), r: C(0.20, 0.46, 0.72), s: C(0.72, 0.90, 1.0), saum: C(0.45, 0.80, 1.0), dorn: true },
  4: { art: 2, a: C(0.70, 0.50, 0.26), b: C(0.88, 0.70, 0.42), r: C(0, 0, 0), s: C(0, 0, 0), saum: C(1.0, 0.72, 0.30), dorn: false },
};
const UNI = 'uniform float uT, uArt, uE; uniform vec4 uO[10], uG[10]; uniform vec3 uA, uB, uR, uS; varying vec2 vU; varying vec4 vS; varying float vA;';

export class Auftritte {
  constructor(view) {
    this.view = view; this.L = []; this.steigt = []; this.zustand = new WeakMap(); this.i = 0; this.bis = -99; this.da = view.ctx.ebene >= 1 && view.ctx.ebene <= 5; if (this.da) lager(view);   // auch die Netze der Einschläge gleich beim Laden anlegen
    const d = this.d = ART[view.ctx.ebene]; if (!d) return;
    const leicht = istLeicht(), G = this.g = new THREE.Group(); G.name = 'auftritte'; (view.world.group || view.scene).add(G); G.visible = false;
    const U = this.U = { uT: RFT, uArt: { value: d.art }, uE: { value: (BODEN[view.ctx.ebene].licht || [0])[0] }, uO: { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, -99)) }, uG: { value: Array.from({ length: N }, () => new THREE.Vector4(1, 1, 0, 0)) }, uA: { value: d.a }, uB: { value: d.b }, uR: { value: d.r }, uS: { value: d.s } };
    const viele = (geo, je) => { const q = new THREE.InstancedBufferGeometry(), n = N * je, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.floor(i / je); q.index = geo.index; q.setAttribute('position', geo.attributes.position); q.setAttribute('aS', new THREE.InstancedBufferAttribute(zufall(n), 4)); q.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 1)); q.instanceCount = n; return q; };
    const netz = (geo, m, r) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = r; o.castShadow = o.receiveShadow = false; G.add(o); return o; };
    // ---- Laub, Flocken, Sandkörner: Läufer schleudern sie hoch, um Flieger ziehen sie sich spiralig zusammen und platzen dann ab
    const laub = stoff('Auftrittlaub', U, { hart: true, kopf: `attribute vec4 aS; attribute float aI; ${UNI}`, normale: `int nr = int(aI + 0.5); vec4 O = uO[nr], Gr = uG[nr]; float al = uT - O.w - 0.16 * aS.w * (1.0 - Gr.z) - 0.10 * (1.0 - Gr.z), w = aS.x * 6.28318, k = clamp(al / 0.75, 0.0, 1.0), ab = max(al - 0.62 * Gr.z, 0.0);
        float wild = uT * (3.0 + 5.0 * aS.z) + aS.y * 40.0; vec3 e = vec3(cos(wild), sin(wild * 0.73), sin(wild)), xa = normalize(cross(e, vec3(0.21, 0.93, 0.31))), ya = cross(e, xa); vec3 objectNormal = normalize(ya - xa * sign(position.x) * 0.45);`,
      ort: `float raus = 1.0 - exp(-2.6 * ab), v0 = Gr.y * (1.1 + 3.4 * aS.z), oben = v0 * raus * 0.62 - 1.15 * ab * ab * (0.55 + aS.y) , flatter = min(ab, 1.0) * 0.16; vec3 P;
        float innen = Gr.x * (0.35 + 0.35 * aS.y), rr = innen + Gr.x * 2.2 * (1.0 - k) * (1.0 - k), wz = w + Gr.w * (7.5 * k * k + 2.0 * k); P = vec3(cos(wz) * rr, Gr.y * (0.06 + 1.05 * aS.z) * (0.35 + 0.65 * k), sin(wz) * rr);
        vec3 S0 = mix(vec3(cos(w) * innen, 0.05, sin(w) * innen), P, Gr.z); float wr = mix(w, wz, Gr.z); P = S0 + vec3(cos(wr), 0.0, sin(wr)) * raus * Gr.x * (0.5 + 1.9 * aS.y) + vec3(sin(uT * 4.1 + aS.y * 30.0), 0.0, cos(uT * 3.7 + aS.x * 30.0)) * flatter; P.y = max(P.y + oben * (0.4 + 0.6 * (1.0 - Gr.z)), 0.025 + 0.03 * aS.w);
        float da = step(0.0, al) * smoothstep(0.0, 0.08, al) * (1.0 - smoothstep(1.7 + 0.5 * aS.y, 2.5, al)), gr = (uArt < 0.5 ? 0.070 + 0.060 * aS.w : uArt < 1.5 ? 0.042 + 0.046 * aS.w : 0.016 + 0.022 * aS.w) * da; float lang = uArt < 0.5 ? 1.0 : uArt < 1.5 ? 1.0 : 1.5;
        vec3 transformed = O.xyz + P + (xa * position.x * (uArt < 0.5 ? 0.62 : 1.0) + e * position.y * lang + ya * abs(position.x) * (uArt < 0.5 ? 0.28 : 0.0)) * gr; vU = position.xy; vS = aS; vA = da;`,
      farbe: `{ vec3 c; float x = abs(vU.x), y = vU.y; if (uArt < 0.5) { float rand = 0.86 * sqrt(max(0.0, 1.0 - y * y)) * (1.0 - 0.32 * y) - 0.05 * abs(sin(y * 21.0)); if (x > rand) discard; float rippe = smoothstep(0.075, 0.02, x) + 0.55 * smoothstep(0.16, 0.05, abs(fract((y + x * 0.75) * 3.6) - 0.5)); c = mix(uA, uB, step(0.62, vS.y) * 0.9) * (0.62 + 0.75 * vS.w); c = mix(c, c * 1.9 + 0.02, rippe * 0.45); }
        else if (uArt < 1.5) { float r = length(vU), aw = atan(vU.y, vU.x) / 1.0471976, sekt = abs(fract(aw) - 0.5) * 1.0471976, quer = r * sin(0.5235988 - sekt), laengs = r * cos(0.5235988 - sekt), arm = step(quer, 0.085) * step(laengs, 0.98), ast = step(abs(fract(laengs * 3.4 - quer * 2.4) - 0.5), 0.16) * step(quer, 0.34 * (1.05 - laengs)) * step(0.2, laengs), kern = step(r, 0.24); if (max(max(arm, ast), kern) < 0.5) discard; c = mix(uA, uB, 0.25 + vS.y * 0.6); glutfarbe = c * 0.16; }
        else { if (length(vU) > 1.0) discard; c = mix(uA, uB, vS.w) * (0.7 + 0.5 * vS.y); } diffuseColor = vec4(c, 1.0); }` }); laub.side = THREE.DoubleSide; netz(viele(new THREE.PlaneGeometry(2, 2, 2, 1), leicht ? 26 : 64), laub, 0);
    // ---- Dornenranken (Ebene 1) und Eisdornen (Ebene 2): stehen erst als Knospe zusammen, klappen beim Sprung nach außen und versinken wieder
    if (d.dorn) {
      const je = leicht ? 5 : 7, h = leicht ? 13 : 22, s = leicht ? 6 : 8, geo = new THREE.CylinderGeometry(1, 1, 1, s, h, true).translate(0, 0.5, 0);
      const ranke = stoff('Auftrittranken', U, { hart: true, kopf: `attribute vec4 aS; attribute float aI; ${UNI} vec3 bahn(float s, float w, float R, float H, float auf, float dr) { float r, y, ww; if (uArt < 0.5) { ww = w + dr * (0.95 * s + 0.5 * s * s) * (1.0 - 0.45 * auf); r = R * (1.0 - 0.93 * s * s * (1.0 - auf) + auf * (0.20 + 2.1 * s - 0.75 * s * s * s)); y = H * (s - auf * (0.42 * s + 0.50 * s * s * s)); } else { ww = w; r = R * (1.0 - 0.80 * s * (1.0 - auf) + auf * 0.95 * s); y = H * s * (1.0 - 0.28 * auf); } return vec3(cos(ww) * r, y, sin(ww) * r); }`,
        normale: `int nr = int(aI + 0.5); vec4 O = uO[nr], Gr = uG[nr]; float al = uT - O.w - 0.05 * aS.w, s = position.y, w = (floor(mod(float(gl_InstanceID), ${je.toFixed(1)})) + 0.55 * aS.x) / ${je.toFixed(1)} * 6.28318, dr = Gr.w * (0.8 + 0.7 * aS.y), k = clamp(al / 0.24, 0.0, 1.0), hoch = k * k * (3.0 - 2.0 * k) * (1.0 + 0.18 * sin(k * 3.14159)), weg = smoothstep(0.80 + 0.45 * aS.z, 1.55 + 0.4 * aS.z, al), q = clamp((al - 0.19) / 0.20, 0.0, 1.0), auf = q * q * (3.0 - 2.0 * q) + 0.16 * exp(-max(al - 0.39, 0.0) * 5.0) * sin(max(al - 0.39, 0.0) * 19.0) * step(0.39, al);
          float H = Gr.y * (0.85 + 0.5 * aS.z) * (uArt < 0.5 ? 1.45 : 1.15), R = Gr.x * (0.82 + 0.25 * aS.y); vec3 M = bahn(s, w, R, H, auf, dr), Tg = normalize(bahn(s + 0.02, w, R, H, auf, dr) - bahn(s - 0.02, w, R, H, auf, dr)), Na = normalize(cross(Tg, vec3(sin(w), 0.13, -cos(w)))), Bi = cross(Tg, Na);
          float ring = floor(s * ${h.toFixed(1)} + 0.5), eck = floor(atan(position.z, position.x) / 6.28318 * ${s.toFixed(1)} + 0.5), dorn = uArt < 0.5 ? step(0.5, mod(ring, 2.0)) * step(abs(mod(eck + ring * 1.5 + 20.0, ${s.toFixed(1)}) - 1.0), 0.6) : 0.0; vec3 objectNormal = normalize(Na * position.x + Bi * position.z);`,
        ort: `float dick = uArt < 0.5 ? (0.034 + 0.016 * aS.w) * (1.0 - 0.90 * s) * (1.0 + ${leicht ? '1.5' : '2.6'} * dorn) : (0.105 + 0.06 * aS.w) * (1.0 - s * 0.98) * (1.0 + 0.22 * sin(s * 19.0 + aS.x * 30.0) + 0.16 * sin(eck * 2.6 + aS.y * 20.0)); dick *= (0.6 + 0.5 * Gr.x) * step(0.0, al) * (1.0 - Gr.z); float tief = H * 1.35 * (1.0 - hoch * (1.0 - weg)); vec3 transformed = O.xyz + M + objectNormal * dick - vec3(0.0, tief + 0.06, 0.0); vU = vec2(eck, s); vS = vec4(aS.xyz, dorn); vA = step(0.0, al) * (1.0 - Gr.z);`,
        farbe: `{ if (vA < 0.5) discard; vec3 c; float n = n2(vec2(vU.x * 1.7 + vS.x * 9.0, vU.y * 26.0)); if (uArt < 0.5) { c = mix(uR, uS, smoothstep(0.25, 0.95, vU.y + (n - 0.5) * 0.5)) * (0.55 + 0.95 * n); c = mix(c, vec3(0.30, 0.19, 0.08), vS.w * 0.6); } else { float ader = smoothstep(0.62, 0.9, n2(vec2(vU.x * 2.3, vU.y * 8.0) + vS.xy * 7.0)); c = mix(uR, uS, smoothstep(0.05, 0.95, vU.y) * 0.75 + ader * 0.35); glutfarbe = c * (0.10 + 0.22 * vU.y); } diffuseColor = vec4(c, 1.0); }` }); if (d.art === 1) { ranke.flatShading = true; ranke.roughness = 0.22; } netz(viele(geo, je), ranke, 0);
    }
  }
  // Neuer Gegner: Bosse und Minibosse bleiben, wie sie sind. Wer sich mit eigener Bewegung ausgräbt (look.spawn: Mumie, Skorpion; look.rise: Skelette), bekommt nur den aufbrechenden Boden
  neu(v) {
    const V = this.view, d = v.def, k = v.look; if (!this.da || V.time <= 3 || d.boss || d.mini || !v.mats) return; const p = v.root.position, c = V.ctx.camera.getWorldPosition(this.auge ||= new THREE.Vector3()); if (Math.hypot(p.x - c.x, p.z - c.z) > NAH) return;
    if (k.spawn || k.rise) { this.steigt.push({ v, t: 0 }); return; } if (!this.d) return;
    const flug = !!(d.fly || k.lift), nr = this.i; this.i = (nr + 1) % N; const y = V.L.heightAt(p.x, p.z), h = klemm(v.h, 0.5, 2.4), R = klemm(d.radius * 1.35, 0.45, 1.3);
    this.U.uO.value[nr].set(p.x, flug ? Math.max(y, p.y + (v.model.position.y || 0) - 0.25) : y, p.z, RFT.value); this.U.uG.value[nr].set(R, h, flug ? 1 : 0, nr % 2 ? 1 : -1); this.g.visible = true; this.bis = RFT.value + 2.7;
    const e = { v, nr, t: 0, flug, h, y0: v.model.position.y, shs: v.shs, gelandet: false }; this.L.push(e); if (flug) for (const m of v.mats) m.userData.dis?.uDisCol.value.copy(this.d.saum); else einschlag(V, p.x, p.z, R * 1.45, { kraft: 0.9, nurFrei: true }); this.stelle(e);
  }
  // Aufrechte kippen beim Sprung um die Füße nach hinten: 0,40 nach vorn hält den Kopf in der Mitte des Kranzes, sonst kommt er daneben aus heilem Boden
  stelle(e) {
    const { v, t } = e, m = v.model, s = v.look.s; if (e.merk) return this.schreck(e);
    if (e.flug) { if (t < 0.8) { const o = this.U.uO.value[e.nr]; o.x = v.root.position.x; o.z = v.root.position.z; } const k = klemm((t - 0.18) / 0.62, 0, 1), a = 1 - k; for (const q of v.mats) if (q.userData.dis) q.userData.dis.uDis.value = Math.min(1, a * 1.02); m.position.y = e.y0 - 0.35 * a * a; m.rotation.y = 2.6 * a * a; const g = 0.55 + 0.45 * (1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2); m.scale.setScalar(s * g); v.shs = e.shs * k; return; }
    const q = klemm((t - T0) / (T1 - T0), 0, 1), l = klemm((t - T1) / (T2 - T1), 0, 1), druck = Math.sin(l * Math.PI) * (1 - l * 0.45); m.position.y = e.y0 - (e.h * 1.15 + 0.2) * (1 - q) + 4 * (0.80 * e.h + 0.48) * q * (1 - q) - 0.05 * e.h * druck; m.position.z = (v.hang?.steht ? -0.75 : 0.40) * (1 - q) * e.h;
    const nick = (-0.95 + 1.5 * q) * weich(t, T0 - 0.05, T0 + 0.08) * (1 - weich(l, 0, 0.7)), hx = v.hang?.steht ? v.hang.x : 0; m.rotation.x = hx + nick * (v.hang?.steht ? 1 : 0.55); m.scale.set(s * (1 + 0.10 * druck), s * (1 - 0.17 * druck + 0.10 * Math.sin(q * Math.PI)), s * (1 + 0.07 * druck)); v.shs = e.shs * (0.15 + 0.85 * q);
    if (q >= 1 && !e.gelandet) { e.gelandet = true; v.model.userData.schwung?.stoss(0.5); if (this.auge && Math.hypot(v.root.position.x - this.auge.x, v.root.position.z - this.auge.z) < 16) sfx('umfallk'); }
  }
  // Aufmerken: Vierbeiner steigen vorn hoch, Aufrechte fahren zurück, Flieger zucken nach oben
  schreck(e) {
    const { v, t } = e, m = v.model, s = v.look.s, steht = v.hang?.steht; if (t < 0) return; const a = weich(t, 0, 0.08) * (1 - weich(t, 0.08, 0.17)), q = klemm((t - 0.10) / 0.25, 0, 1), b = Math.sin(q * Math.PI), l = klemm((t - 0.35) / 0.15, 0, 1), c = Math.sin(l * Math.PI) * (1 - 0.4 * l);
    m.position.y = e.y0 + (e.flug ? 0.26 : steht ? 0.20 : 0.10) * Math.min(1.6, v.h) * b - 0.04 * v.h * (a + 0.6 * c); m.rotation.x = (steht ? v.hang.x : 0) + 0.10 * a - (e.flug ? 0.30 : steht ? 0.34 : 0.17) * b + 0.07 * c; const y = 1 - 0.11 * a + 0.09 * b - 0.09 * c, w = 1 + 0.06 * a - 0.04 * b + 0.05 * c; m.scale.set(s * w, s * y, s * w);
  }
  fertig(e) { const { v } = e, m = v.model; m.scale.setScalar(v.look.s); if (e.merk) { if (!v.die) { m.position.y = e.y0; m.rotation.x = v.hang?.steht ? v.hang.x : 0; } return; } v.shs = e.shs; if (e.flug) { m.rotation.y = 0; for (const q of v.mats) if (q.userData.dis) q.userData.dis.uDis.value = 0; } if (!v.die) { m.position.y = e.y0; m.position.z = 0; m.rotation.x = v.hang?.steht ? v.hang.x : 0; } }
  // Mitten im Auftritt besiegt: aus der Luft (oder aus dem Loch) auf den Boden, während die Sterbebewegung läuft; ihre Ausgangshöhe steht in die.y0
  sturz(e, dt) {
    const d = e.v.die, m = e.v.model; if (!e.fall) { e.fall = { y: d.y0, z: m.position.z, t: 0 }; this.fertig(e); } e.fall.t += dt; const k = Math.min(1, e.fall.t / 0.3); d.y0 = e.y0 + (e.fall.y - e.y0) * (1 - k * k); m.position.y = d.y0; m.position.z = e.fall.z * (1 - k); return k < 1;
  }
  update(dt) {
    if (this.da) this.view.ctx.camera.getWorldPosition(this.auge ||= new THREE.Vector3());
    if (this.steigt.length) this.steigt = this.steigt.filter(e => { const { v } = e; if (v.spawnClip || (v.look.rise && v.st === 2 && v.atk === 1)) { einschlag(this.view, v.tx, v.tz, klemm(v.def.radius * 2.0, 0.8, 1.4), { kraft: 0.9, nurFrei: true }); return false; } return (e.t += dt) < 0.4; });
    if (!this.da) return; if (this.g?.visible && RFT.value > this.bis) this.g.visible = false;
    for (const v of this.view.enemies.values()) {
      const alt = this.zustand.get(v); if (alt === v.st) continue; this.zustand.set(v, v.st); if (alt !== 8 || (v.st !== 1 && v.st !== 9) || v.die || v.dead || v.def.boss || v.def.mini || !v.root.visible || v.holdT > 0 || !this.auge) continue;
      if (Math.hypot(v.root.position.x - this.auge.x, v.root.position.z - this.auge.z) > 28 || this.L.some(e => e.v === v)) continue; this.L.push({ v, merk: true, t: -0.18 * Math.random(), flug: !!(v.def.fly || v.look.lift), h: v.h, y0: v.model.position.y, shs: v.shs });
    }
    if (this.L.length) this.L = this.L.filter(e => { e.t += dt; if (e.v.die) return this.sturz(e, dt); if (e.v.gone != null || e.t >= (e.merk ? 0.5 : T2)) { this.fertig(e); return false; } this.stelle(e); return true; });
  }
}
