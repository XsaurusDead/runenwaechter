// Bosskampf: gemeinsames Angriffssystem für Bosse und Minibosse. Hier rechnet nur der Spielleiter; gezeichnet wird in bosswerk.js.
// Ein Kampfplan (siehe bosse.js) nennt Thema, Arena und Angriffe. Jeder Angriff gehört zu Phase 1 oder 2, hat Reichweite, Abklingzeit
// und Gewicht. Bei halbem Leben kommt die Wende: kurz unverwundbar, Ausbruch, danach kennt der Boss zusätzlich alle Angriffe der Phase 2.
// Grundregeln: jeder Flächenangriff kündigt sich am Boden an, nie zweimal derselbe Angriff hintereinander, kurze Atempausen.
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
export const TAU = Math.PI * 2;
const winkel = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
export const lebt = (sim, e) => !sim.done && !sim.over && e.st !== 5 && sim.enemies.includes(e);

// Laufende Flächen (Wellen, Strahlen, Wirbel, Wände, Zonen): je Schritt der Simulation einmal, aus sim.update
export function schritt(sim, dt, players) {
  // geglättete Laufrichtung der Spieler (für den Vorhalt)
  for (const p of players) { const q = sim.tempo[p.id]; if (!q) { sim.tempo[p.id] = { x: 0, z: 0, px: p.head.x, pz: p.head.z }; continue; }
    const vx = (p.head.x - q.px) / Math.max(dt, 1e-3), vz = (p.head.z - q.pz) / Math.max(dt, 1e-3), n = Math.hypot(vx, vz), c = n > 6 ? 6 / n : 1, k = Math.min(1, dt * 5); q.x += (vx * c - q.x) * k; q.z += (vz * c - q.z) * k; q.px = p.head.x; q.pz = p.head.z; }
  if (!sim.bw.length) return;
  sim.bw = sim.bw.filter(w => {
    if (!lebt(sim, w.e)) return false;
    w.t += dt; if (w.t < 0) return true;
    w.fn(dt, w.t, players); return w.t < w.d;
  });
}

export class Kampf {
  constructor(sim, e, plan) { sim.bw ||= []; sim.tempo ||= {}; this.sim = sim; this.e = e; this.plan = plan; this.cd = {}; this.nutz = {}; this.zwei = false; this.pause = plan.start ?? 1.2; this.letzt = null; this.weit = 0; this.starr = 0; this.gedacht = -99; }
  get dmg() { return this.e.def.dmg; }
  get name() { return this.e.def.name; }
  rnd(a = 1, b = null) { return b == null ? this.sim.rng() * a : a + this.sim.rng() * (b - a); }
  // ---------------------------------------------------------------- Meldungen und Zeit
  fx(a, o = {}) { this.sim.io.emit({ t: 'fx', k: 'bw', a, s: o.s || this.plan.thema, id: this.e.id, ...o }); }
  spaeter(t, fn) { this.sim.later(t, () => { if (lebt(this.sim, this.e)) fn(); }); }
  laufe(d, fn, vor = 0) { this.sim.bw.push({ e: this.e, t: -vor, d, fn }); }
  sage(titel, text) { this.sim.io.emit({ t: 'ann', l: text ? [titel, { t: text, c: this.plan.farbe || '#ffe2a0' }] : [titel], d: text ? 3.4 : 2.2 }); }
  // Einmal je Kampf ein Hinweis an alle (z. B. „spring über die Welle“)
  hinweis(id, m) { const h = this.sim.bwHinweis ||= {}; if (h[id]) return; h[id] = 1; for (const p of this.sim.alive()) this.sim.io.sendTo(p.id, { t: 'hint', m }); }
  spieler() { return this.sim.alive(); }
  // ---------------------------------------------------------------- Treffer
  treffe(drin, k, o = {}) {
    let n = 0;
    for (const p of this.spieler()) {
      if (o.einmal && (o.einmal.get(p.id) || 0) > this.sim.time) continue;
      if (!drin(p.head.x, p.head.z, p)) continue;
      if (o.einmal) o.einmal.set(p.id, this.sim.time + (o.ab ?? 0.7));
      if (this.sim.hurtPlayer(p, this.dmg * k, o.src || this.name, { slow: o.slow || 0, melee: !!o.melee })) n++;
    }
    return n;
  }
  frei(x, z) { return this.plan.frei ? this.plan.frei(this.sim, x, z, this.e) : true; }
  mitte() { return this.plan.mitte(this.sim, this.e); }
  // Punkt in der Arena in der Nähe von (x, z)
  nahe(x, z, streu, min = 0) {
    for (let i = 0; i < 12; i++) { const a = this.rnd(TAU), d = min + Math.sqrt(this.rnd()) * (streu - min), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (this.frei(px, pz)) return [px, pz]; }
    const m = this.mitte(); return [x + (m.x - x) * 0.4, z + (m.z - z) * 0.4];
  }
  // Wohin der Spieler läuft (für Vorhalt); t = Zeit bis zum Einschlag
  voraus(p, t) { const v = this.sim.tempo[p.id]; return v ? [p.head.x + v.x * t, p.head.z + v.z * t] : [p.head.x, p.head.z]; }
  // ---------------------------------------------------------------- Bausteine
  // Kreis oder Ring (innen = sichere Mitte): kündigt sich d Sekunden an. art: stachel, schlag, ausbruch, kaefig, hand …
  kreis(x, z, r, d, k, o = {}) {
    this.fx('kreis', { x: r2(x), z: r2(z), r: r2(r), i: r2(o.innen || 0), d: r2(d), w: o.art || 'stachel', ...(o.s && { s: o.s }) });
    this.spaeter(d, () => { this.treffe((px, pz) => { const q = Math.hypot(px - x, pz - z); return q < r && q > (o.innen || 0); }, k, o); o.dann?.(x, z); });
  }
  // Kegel vor dem Boss (dreh = Math.PI: hinter ihm); mit dauer bleibt er stehen und trifft im Takt (Atem)
  kegel(range, halb, d, k, o = {}) {
    const e = this.e, dr = o.dreh || 0; this.fx('kegel', { x: r2(e.x), z: r2(e.z), g: r3(e.rot + dr), r: range, h: r3(halb), d: r2(d), w: o.art || 'stachel', l: r2(o.dauer || 0) });
    const drin = (px, pz) => { const dx = px - e.x, dz = pz - e.z, q = Math.hypot(dx, dz); return q < range && q > 0.4 && (dx * Math.sin(e.rot + dr) + dz * Math.cos(e.rot + dr)) / q > Math.cos(halb); };
    if (!o.dauer) return this.spaeter(d, () => this.treffe(drin, k, o));
    const einmal = new Map(); this.laufe(o.dauer, () => this.treffe(drin, k, { ...o, einmal, ab: o.takt || 0.3 }), d);
  }
  // Reihe von Stacheln, die in Richtung g davonläuft
  linie(x, z, g, l, w, d, k, o = {}) {
    const v = o.v || 20, sx = Math.sin(g), sz = Math.cos(g), n = Math.max(1, Math.round(l / 1.6)), einmal = new Map();
    this.fx('linie', { x: r2(x), z: r2(z), g: r3(g), l: r2(l), b: r2(w), d: r2(d), v, w: o.art || 'stachel' });
    for (let i = 0; i < n; i++) this.spaeter(d + i * l / n / v, () => { const a = i * l / n, b = a + l / n + 0.3; this.treffe((px, pz) => { const q = (px - x) * sx + (pz - z) * sz, s = (px - x) * sz - (pz - z) * sx; return q > a && q < b && Math.abs(s) < w / 2 + 0.15; }, k, { ...o, einmal, ab: 1.2 }); });
  }
  // Flammensichel: rast flach über den Boden (2·b breit), wer springt oder zur Seite geht, bleibt verschont
  sichel(x, z, g, l, { v = 12, b = 1.5, k = 0.8, h = 0.35, src, einmal = new Map() } = {}) {
    const sx = Math.sin(g), sz = Math.cos(g); this.fx('sichel', { x: r2(x), z: r2(z), g: r3(g), l: r2(l), b: r2(b), v });
    this.laufe(l / v, (dt, t) => this.treffe((px, pz, p) => { const q = (px - x) * sx + (pz - z) * sz, s = (px - x) * sz - (pz - z) * sx; return Math.abs(q - v * t) < 0.55 && Math.abs(s) < b && (p.jy || 0) < h; }, k, { src, einmal, ab: 2 }));
  }
  // Bodenwelle: läuft als Ring nach außen, wer springt (oder in einer Lücke steht), bleibt verschont
  welle(x, z, max, k, o = {}) {
    const v = o.v || 8, d = o.d || 0, L = o.luecken || [], lw = o.lw || 0.32, hit = new Set();
    this.fx('welle', { x: r2(x), z: r2(z), r: r2(max), v, d: r2(d), lu: L.map(r3), lw });
    this.hinweis('welle', L.length ? 'Bodenwelle! Spring darüber oder lauf durch die Lücke (A am rechten Controller, im Browser Leertaste).' : 'Bodenwelle! Spring darüber (A am rechten Controller, im Browser Leertaste).');
    this.laufe(max / v, (dt, t, players) => { const R = 0.6 + v * t;
      for (const p of players) { if (hit.has(p.id)) continue; const dx = p.head.x - x, dz = p.head.z - z, q = Math.hypot(dx, dz); if (Math.abs(q - R) > 0.45 || (p.jy || 0) > 0.22) continue; const a = Math.atan2(dx, dz); if (L.some(g => Math.abs(winkel(a - g)) < lw)) continue; hit.add(p.id); this.sim.hurtPlayer(p, this.dmg * k, o.src || this.name, { slow: o.slow || 0 }); } }, d);
  }
  // Drehende Strahlen aus dem Boss heraus (n Arme, v rad/s)
  strahl({ n = 1, v = 0.8, dauer = 3, l = 14, w = 0.8, k = 0.5, d = 1, g = null, src, slow, h = 1.2, deckung = false }) {
    const e = this.e, g0 = g ?? e.rot, einmal = new Map();
    this.fx('strahl', { x: r2(e.x), z: r2(e.z), n, v: r3(v), g: r3(g0), l, b: w, d: r2(d), zeit: r2(dauer), h });
    this.laufe(dauer, (dt, t) => { const a = g0 + v * t; if (n === 1) e.rot = winkel(a);
      this.treffe((px, pz, p) => { if ((p.jy || 0) > h) return false; const dx = px - e.x, dz = pz - e.z; for (let i = 0; i < n; i++) { const b = a + i * TAU / n, q = dx * Math.sin(b) + dz * Math.cos(b), s = dx * Math.cos(b) - dz * Math.sin(b); if (q > 0.5 && q < l && Math.abs(s) < w) return !(deckung && this.sim.col.blocked(e.x, e.z, px, pz, 0.1)); } return false; }, k, { src, slow, einmal, ab: 0.75 }); }, d);
  }
  // Wandernder Wirbel: gerade (vx, vz) oder als Spirale um (x, z) mit Radius r0 + vr·t und Winkel a0 + va·t
  wirbel(o) {
    const { x, z, r = 1.5, dauer = 4, d = 0.9, k = 0.4 } = o, einmal = new Map(), sp = o.va != null, f = {};
    for (const n of ['vx', 'vz', 'r0', 'vr', 'a0', 'va']) if (o[n] != null) f[n] = r3(o[n]);
    this.fx('wirbel', { x: r2(x), z: r2(z), r, d: r2(d), l: r2(dauer), ...f });
    this.laufe(dauer, (dt, t) => { const R = (o.r0 || 0) + (o.vr || 0) * t, a = (o.a0 || 0) + (o.va || 0) * t, wx = sp ? x + Math.cos(a) * R : x + o.vx * t, wz = sp ? z + Math.sin(a) * R : z + o.vz * t; this.treffe((px, pz) => Math.hypot(px - wx, pz - wz) < r, k, { src: o.src, slow: o.slow ?? 0.7, einmal, ab: 0.7 }); }, d);
  }
  // Wand quer durch die Arena mit Lücken (lu = seitliche Lage der Lücke, lw = halbe Breite)
  wand({ g, v = 5.5, luecken = [0], lw = 1.5, k = 0.9, d = 1.1, src, slow }) {
    const m = this.mitte(), R = m.r, sx = Math.sin(g), sz = Math.cos(g), x = m.x - sx * R, z = m.z - sz * R, einmal = new Map();
    this.fx('wand', { x: r2(x), z: r2(z), g: r3(g), b: r2(R), l: r2(R * 2), v, lu: luecken.map(r2), lw, d: r2(d) });
    this.hinweis('wand', 'Eine Wand rollt heran! Lauf durch die Lücke.');
    this.laufe(R * 2 / v, (dt, t) => this.treffe((px, pz) => { const q = (px - x) * sx + (pz - z) * sz, s = (px - x) * sz - (pz - z) * sx; return Math.abs(q - v * t) < 0.6 && Math.abs(s) < R && !luecken.some(l => Math.abs(s - l) < lw); }, k, { src, slow, einmal, ab: 1.5 }), d);
  }
  // Etwas rast auf einer Bahn durch die Arena (Geisterlore; mit von = [x, y, z] ein Feuergeist, der sich dort löst): ab (x, z) in Richtung g, l lang, 2·b breit
  zug(x, z, g, l, { v = 12, b = 1.1, d = 1.1, k = 1, src, art = 'lore', von = null, zurueck = null } = {}) {
    const sx = Math.sin(g), sz = Math.cos(g), einmal = new Map(); this.fx('bahn', { x: r2(x), z: r2(z), g: r3(g), l: r2(l), b: r2(b * 2), d: r2(d) }); this.fx(von ? 'geist' : 'zug', { x: r2(x), z: r2(z), g: r3(g), l: r2(l), v, d: r2(d), w: art, ...(von && { von: von.map(r2), u: zurueck ? 1 : 0 }) });
    this.laufe(l / v, (dt, t) => this.treffe((px, pz) => { const q = (px - x) * sx + (pz - z) * sz, s = (px - x) * sz - (pz - z) * sx; return Math.abs(q - v * t) < 1.3 && Math.abs(s) < b; }, k, { src, einmal, ab: 2 }), d);
  }
  // Bleibende Zone am Boden (Sporen, Glut, Frost)
  zone(x, z, r, dauer, k, o = {}) {
    const d = o.d || 0, einmal = new Map(); this.fx('zone', { x: r2(x), z: r2(z), r: r2(r), l: r2(dauer), d: r2(d), ...(o.s && { s: o.s }), ...(o.w && { w: o.w }) });
    this.laufe(dauer, () => this.treffe((px, pz) => Math.hypot(px - x, pz - z) < r, k, { ...o, einmal, ab: 0.5 }), d);
  }
  // Einschläge von oben: erst auf die Spieler (mit Vorhalt), dann verstreut
  regen(n, { r = 2.3, d = 1.2, takt = 0.3, streu = 7, k = 0.8, src, slow, dann } = {}) {
    const P = this.spieler(), T = this.e.target;
    for (let i = 0; i < n; i++) {
      const p = P[i % Math.max(1, P.length)] || T; if (!p) return;
      this.spaeter(i * takt, () => { const [x, z] = i % 3 === 0 ? this.voraus(p, d * 0.35) : this.nahe(p.head.x, p.head.z, streu, 2); this.fx('regen', { x: r2(x), z: r2(z), r, d: r2(d) }); this.spaeter(d, () => { this.treffe((px, pz) => Math.hypot(px - x, pz - z) < r, k, { src, slow }); dann?.(x, z); }); });
    }
  }
  // Gerade Geschosse im Fächer auf T; vor/hoch = Mündung vor und über dem Boss
  faecher(kind, n, streu, v, k, { hoch = 1.6, vor = 1.2, life = 4, slow = 0, lead = 0, off = 0, T = this.e.target } = {}) {
    const e = this.e; if (!T) return; const ox = e.x + Math.sin(e.rot) * vor, oz = e.z + Math.cos(e.rot) * vor, oy = e.y + hoch, [tx, tz] = lead ? this.voraus(T, lead) : [T.head.x, T.head.z];
    const dx = tx - ox, dy = T.head.y - 0.3 - oy, dz = tz - oz, l = Math.hypot(dx, dy, dz) || 1;
    for (let i = 0; i < n; i++) { const a = off + (n > 1 ? (i / (n - 1) - 0.5) * streu : 0), c = Math.cos(a), s = Math.sin(a); this.sim.shoot(kind, ox, oy, oz, (dx * c - dz * s) / l * v, dy / l * v, (dx * s + dz * c) / l * v, { dmg: this.dmg * k, src: this.name, life, slow }); }
  }
  // Geschosse rundum in Brusthöhe
  kranz(kind, n, v, k, { a0 = 0, hoch = 1.1, life = 3, slow = 0 } = {}) { const e = this.e, R = e.def.radius + 0.4; for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; this.sim.shoot(kind, e.x + Math.sin(a) * R, e.y + hoch, e.z + Math.cos(a) * R, Math.sin(a) * v, 0, Math.cos(a) * v, { dmg: this.dmg * k, src: this.name, life, slow }); } }
  // Wurf im Bogen nach (x, z), Flugzeit t
  wurf(kind, x, z, t, k, { hoch = 2.4, vor = 0.8, slow = 0, g = 9.8 } = {}) { const e = this.e, ox = e.x + Math.sin(e.rot) * vor, oz = e.z + Math.cos(e.rot) * vor, oy = e.y + hoch, ty = this.sim.H(x, z) + 0.25; this.sim.shoot(kind, ox, oy, oz, (x - ox) / t, (ty - oy) / t + 0.5 * g * t, (z - oz) / t, { dmg: this.dmg * k, src: this.name, life: t + 1, slow }); }
  // ---------------------------------------------------------------- Bewegungsangriffe
  hol(d, fn) { this.sim.setWind(this.e, d, () => { if (lebt(this.sim, this.e)) fn(); }); }
  // Nahkampf nach vorn: Reichweite r, halber Öffnungswinkel über Skalarprodukt (cos)
  hieb(r, k, { cos = 0.05, slow = 0, seite = 1, hoch = 1.5 } = {}) {
    const e = this.e; this.treffe((px, pz) => { const dx = px - e.x, dz = pz - e.z, q = Math.hypot(dx, dz) || 1; return q < r && (dx * Math.sin(e.rot) + dz * Math.cos(e.rot)) / q > cos; }, k, { melee: true, slow });
    this.fx('hieb', { x: r2(e.x), y: r2(e.y + hoch), z: r2(e.z), g: r3(e.rot), r: r2(r), o: seite });
  }
  // Sprung (n Sätze hintereinander) auf den Spieler; w = Ausholzeit, t = Flugzeit
  sprung({ n = 1, w = 0.7, t = 0.7, h = 3, r = 3.6, k = 1.2, welle = 0, dann = null, atk = null }) {
    const { e, sim } = this, T = e.target; if (!T) return; if (atk != null) e.atk = atk;
    let [tx, tz] = n > 1 ? this.voraus(T, 0.25) : [T.head.x, T.head.z]; if (!this.frei(tx, tz)) [tx, tz] = this.nahe(tx, tz, 3);
    this.fx('kreis', { x: r2(tx), z: r2(tz), r, i: 0, d: r2(w + t), w: 'schlag' });
    this.hol(w, () => { const fx = e.x, fz = e.z; let q = 0; sim.setActive(e, t, (dt) => { q = Math.min(1, q + dt / t); e.x = fx + (tx - fx) * q; e.z = fz + (tz - fz) * q; e.jump = Math.sin(q * Math.PI) * h; }, () => { e.jump = 0; this.treffe((px, pz) => Math.hypot(px - e.x, pz - e.z) < r, k, { melee: true }); if (welle) this.welle(e.x, e.z, welle, k * 0.6); if (n > 1) this.sprung({ n: n - 1, w, t, h, r, k, welle, dann, atk }); else dann?.(); }); });
  }
  // Sturmlauf: Bahn am Boden, dann rennt der Boss sie entlang. halt() = true bricht ab (Baum, Fels), dann(prall) erfährt es
  sturm({ w = 0.9, v = 14, l = 16, b = 1.5, k = 1.1, n = 1, dann = null, spur = null, halt = null, atk = null }) {
    const { e, sim } = this, T = e.target; if (!T) return; if (atk != null) e.atk = atk;
    const g = Math.atan2(T.head.x - e.x, T.head.z - e.z); e.rot = g; e.lockFace = true; let L = 3; for (; L < l; L += 0.5) if (!this.frei(e.x + Math.sin(g) * L, e.z + Math.cos(g) * L)) break;
    this.fx('bahn', { x: r2(e.x), z: r2(e.z), g: r3(g), l: r2(L), b: b * 2, d: r2(w) });
    this.hol(w, () => { const einmal = new Map(), dauer = L / v; let s = 0, prall = false; this.fx('sturm', { l: r2(dauer), b });
      sim.setActive(e, dauer, (dt) => { e.x += Math.sin(g) * v * dt; e.z += Math.cos(g) * v * dt; e.rot = g; e.mv = 1; e.run = 1; s += v * dt; this.treffe((px, pz) => Math.hypot(px - e.x, pz - e.z) < e.def.radius + b * 0.7, k, { melee: true, einmal, ab: 2 }); if (spur && s > 1.8) { s = 0; spur(e.x, e.z); } if (halt?.()) { prall = true; e.stT = 0; } },
        () => { e.lockFace = false; if (n > 1) this.sturm({ w, v, l, b, k, n: n - 1, dann, spur, halt, atk }); else dann?.(prall); }); });
  }
  // Diener rufen (höchstens max gleichzeitig)
  ruf(mobs, { r0 = 5, r1 = 9, max = 4, um = null, wie = null } = {}) {
    const { sim, e } = this, m = this.mitte(), da = sim.enemies.filter(o => o !== e && o.st !== 5 && o.herr === e.id).length, L = sim.scaleMobs(mobs).slice(0, Math.max(0, max - da));
    for (const key of L) { const [x, z] = this.nahe(um?.x ?? e.x, um?.z ?? e.z, r1, r0), w = sim.spawn(key, x, z, { camp: e.camp, home: { x: m.x, z: m.z } }); w.herr = e.id; w.st = 1; w.target = e.target; w.tgtT = 4; wie?.(w); this.fx('ruf', { x: r2(w.x), z: r2(w.z), r: 1.3 }); }
  }
  // Beben: n Ringe nacheinander, jeder weiter außen; dazwischen ist es sicher
  beben(n, b, k, { d = 0.9, takt = 0.55, x = this.e.x, z = this.e.z, art = 'schlag', umgekehrt = false } = {}) { for (let i = 0; i < n; i++) { const j = umgekehrt ? n - 1 - i : i; this.kreis(x, z, (j + 1) * b, d + i * takt, k, { innen: j * b, art }); } }
  // Zange um den Spieler: erst der äußere Ring, dann bricht die Mitte auf
  zange(p, k, { r = 4.6, innen = 1.7, d = 1.0, nach = 0.85, art = 'kaefig', slow = 1.2 } = {}) { const x = p.head.x, z = p.head.z; this.kreis(x, z, r, d, k, { innen, art, slow }); this.kreis(x, z, innen + 0.35, d + nach, k * 1.1, { art: 'stachel', slow }); }
  // ---------------------------------------------------------------- Ablauf
  wende(T) {
    const { sim, e, plan } = this, w = plan.wende; this.zwei = true; this.pause = 0.5; this.letzt = null; e.atk = w.atk; e.invul = true; e.lockFace = false; e.jump = 0;
    this.fx('wende', { x: r2(e.x), z: r2(e.z), d: r2(w.w), r: w.r || 6 }); this.sage(w.titel, w.text); sim.io.emit({ t: 'boss', st: 'phase', id: e.id });
    sim.setWind(e, w.w, () => { this.treffe((px, pz) => Math.hypot(px - e.x, pz - e.z) < (w.r || 6), 0.7, { slow: 1 }); w.fn?.(this, T); sim.setActive(e, w.t || 0.7, () => {}, () => { e.invul = false; }); });
  }
  denke(T, d, ux, uz, dt, sp) {
    const { sim, e, plan } = this; if (e.burrow) return;
    // Auftakt (Schrei) beim ersten Anblick und wieder, wenn er heimgekehrt und geheilt ist
    const neu = sim.time - this.gedacht > 6 && e.hp >= e.maxHp; this.gedacht = sim.time; if (neu && plan.auftakt) { const a = plan.auftakt; this.cd = {}; this.pause = 0.4; e.atk = a.atk; e.rot = Math.atan2(T.head.x - e.x, T.head.z - e.z); return this.hol(a.w, () => a.fn(this)); }
    if (this.starr > sim.time) return;   // benommen
    if (e.hp >= e.maxHp && this.zwei) { this.zwei = false; this.cd = {}; }   // heimgekehrt und geheilt: der Kampf beginnt von vorn
    e.invul = false; sim.face(e, T.head.x, T.head.z, dt, this.zwei ? 5.5 : 4.5); this.pause -= dt; this.weit = d > 13 ? this.weit + dt : 0;
    if (plan.wende && !this.zwei && e.hp <= e.maxHp * 0.5) return this.wende(T);
    const frei = plan.sicht ? plan.sicht(sim, e, T) : true;
    if (this.pause <= 0) { const a = this.waehle(d, frei, T); if (a) return this.greife(a, T, d); }
    if (d > (plan.nah ?? 2.4)) { const [mx, mz] = !frei && plan.weg ? plan.weg(sim, e, T, ux, uz) : [ux, uz]; const lauf = d > 6; sim.move(e, mx, mz, sp * (lauf ? 1 : 0.72) * (this.zwei ? 1.18 : 1), dt, lauf ? 1 : 0); }
  }
  waehle(d, frei, T) {
    if (this.nur) return this.plan.angriffe.find(a => a.id === this.nur);   // nur zum Prüfen: immer derselbe Angriff
    const t = this.sim.time; let sum = 0; const L = [];
    for (const a of this.plan.angriffe) {
      if (a.p === 2 && !this.zwei || (this.cd[a.id] || 0) > t || d < a.d[0] || d > a.d[1] || !frei && !a.blind || a.wenn && !a.wenn(this, T)) continue;
      // frisch gelernte und lange nicht benutzte Angriffe sind wahrscheinlicher, der letzte fast ausgeschlossen
      const g = (a.w || 1) * (a.id === this.letzt ? 0.06 : 1) * (a.p === 2 && !this.nutz[a.id] ? 2.4 : 1) * (1 + Math.min(1.5, (t - (this.nutz[a.id] || t - 8)) / 16)) * (this.weit > 3 && a.d[1] < 12 ? 0.3 : 1);
      sum += g; L.push([a, g]);
    }
    let q = this.rnd(sum); for (const [a, g] of L) if ((q -= g) <= 0) return a; return null;
  }
  greife(a, T, d) {
    const t = this.sim.time, plan = this.plan; this.letzt = a.id; this.nutz[a.id] = t; this.cd[a.id] = t + a.cd * (0.85 + this.rnd(0.3)) * (this.zwei && a.p === 1 ? 0.85 : 1) + (a.dauer || 0);
    this.pause = this.zwei ? (this.rnd() < 0.3 ? 0.1 : 0.55) : plan.pause ?? 1.05; if (a.pause != null) this.pause = a.pause * (this.zwei ? 0.8 : 1);
    this.e.atk = a.atk; a.fn(this, T, d); this.sim.bwLog?.(a.id);
  }
}
// KI aus einem Kampfplan: in den Gegnerdaten als ai eintragen
export const kampfAI = (plan) => (sim, e, T, d, ux, uz, dt, sp) => (e.kampf ??= new Kampf(sim, e, plan)).denke(T, d, ux, uz, dt, sp);
