// Feuerkampf (Ebene 5): gemeinsame Feuerangriffe der Lavahalle und die zweite Form des Endbosses.
// Azgoroth stirbt nicht beim ersten Mal: rebirth() fängt den tödlichen Treffer ab, nach der Wiedergeburt kämpft er als
// Phönixdrache weiter. Er wechselt zwischen Luft und Boden: kreist, schwebt und kreuzt über der Arena, landet nach Sturzflügen
// oder mit einem Himmelssturz, kämpft dort mit Krallen, Sturmlauf, Atem und Feuerwellen und hebt wieder ab.
import * as THREE from 'three';
import { registerFx } from './view.js';
import { sfx } from './audio.js';
import { PLAT_R } from './layout5.js';
import { Kampf } from './bosskampf.js';
import { kennt } from './drachenmuster.js';

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
export const PHX = 'Azgoroth, der Phönixdrache';
// Baukasten der übrigen Bosse (Keile, Bahnen, Sicheln, Wellen; gezeichnet in bosswerk.js) für beide Formen des Drachen
export const werk = (sim, e) => (e.werk ||= new Kampf(sim, e, { thema: 'glut', mitte: () => ({ x: 0, z: 0, r: PLAT_R - 2 }), frei: (s, x, z) => Math.hypot(x, z) < PLAT_R - 1.5 }));
export const SKY = 5.5;   // Flughöhe des Phönix (m)
const REBIRTH = 5.4;   // Dauer der Wiedergeburt (s)

// Steht eine Basaltsäule im Weg, führt der Weg seitlich an ihr vorbei
function around(L, e, tx, tz) {
  const dx = tx - e.x, dz = tz - e.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  for (const c of L.cover) { const cx = c.x - e.x, cz = c.z - e.z, fwd = cx * ux + cz * uz, need = c.r + e.def.radius + 0.35; if (fwd < 0 || fwd > Math.min(l, need + 2.5)) continue;
    const off = cx * uz - cz * ux; if (Math.abs(off) >= need) continue; const sd = Math.abs(off) < 0.2 ? (e.id % 2 ? 1 : -1) : -Math.sign(off); return [c.x + uz * sd * (need + 0.5), c.z - ux * sd * (need + 0.5)]; }
  return [tx, tz];
}
// Wegpunkt für Bodengegner: Vorsprung, Inseln und Plattform hängen nur über schmale Dämme und Kettenbrücken zusammen. Liegt das Ziel auf einer
// anderen Fläche, läuft der Gegner auf dem kürzesten Weg von Mündung zu Mündung und auf den Stegen in der Mitte. Flächen: 0 Plattform, 1 Wachinsel,
// 2 Vorsprung mit den Gängen, 3 Schmiede, 4 Kerker; Stege: {a, b, p, q} mit den Mündungen p auf a und q auf b.
const WEGNETZ = new WeakMap();
function wegnetz(L) {
  let N = WEGNETZ.get(L); if (N) return N; const [d0, d1] = L.dams, F = [{ x: 0, z: 0, r: PLAT_R }, L.island, null, ...(L.festung?.inseln || [])], S = [], steg = (a, b, p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); S.push({ a, b, p, q, l, ux: (q[0] - p[0]) / l, uz: (q[1] - p[1]) / l }); };
  steg(0, 1, [0, d0.z0 + 0.4], [0, d0.z1 - 0.2]); steg(1, 2, [0, d1.z0 + 0.2], [0, d1.z1 - 0.2]); (L.festung?.stege || []).forEach((s, i) => steg(i % 2 ? 1 : 2, 3 + (i >> 1), [s.ax + s.ux * 0.4, s.az + s.uz * 0.4], [s.bx - s.ux * 0.4, s.bz - s.uz * 0.4]));
  const n = F.length, D = F.map((_, i) => F.map((_, j) => i === j ? 0 : 1e6)); for (const s of S) D[s.a][s.b] = D[s.b][s.a] = s.l + 14; for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) D[i][j] = Math.min(D[i][j], D[i][k] + D[k][j]);
  WEGNETZ.set(L, N = { F, S, D, ort: (x, z) => { for (let i = 0; i < n; i++) if (F[i] && Math.hypot(x - F[i].x, z - F[i].z) < F[i].r + 0.4) return i; for (let k = 0; k < S.length; k++) { const s = S[k], dx = x - s.p[0], dz = z - s.p[1], t = dx * s.ux + dz * s.uz; if (t > -0.6 && t < s.l + 0.6 && Math.abs(dx * s.uz - dz * s.ux) < 2.6) return -1 - k; } return 2; } }); return N;
}
// Der Gang zwischen Startraum und Vorsprung hat Ecken. Abschnitte: 0 Startraum, 1…n die geraden Stücke, n + 1 der Vorsprung; liegt das Ziel in einem
// anderen Abschnitt, geht es von Ecke zu Ecke (sonst liefe der Gegner geradewegs gegen die Wand)
function gangweg(L, e, tx, tz) {
  const G = L.gang, n = G.length - 1, wo = (x, z) => { if (Math.hypot(x - L.ledge.x, z - L.ledge.z) < L.ledge.r + 0.3) return n + 1; if (Math.hypot(x - L.room.x, z - L.room.z) < L.room.r + 0.3) return 0;
    let b = 1, bd = 1e9; for (let i = 0; i < n; i++) { const [ax, az] = G[i], [cx, cz] = G[i + 1], l = Math.hypot(cx - ax, cz - az), ux = (cx - ax) / l, uz = (cz - az) / l, k = Math.max(0, Math.min(l, (x - ax) * ux + (z - az) * uz)), d = Math.hypot(x - ax - ux * k, z - az - uz * k); if (d < bd) { bd = d; b = i + 1; } } return b; };
  const a = wo(e.x, e.z), b = wo(tx, tz); if (a === b) return null; const s = b > a ? 1 : -1, ecke = (k) => k === n ? [L.ledge.x, L.ledge.z + L.ledge.r - 0.7] : G[k], i = s > 0 ? a : a - 1, E = ecke(i);
  return Math.hypot(e.x - E[0], e.z - E[1]) > 0.9 ? E : a + s === b ? null : ecke(i + s);
}
export function steer(sim, e, T) {
  const L = sim.L, tx = T.head.x, tz = T.head.z, N = wegnetz(L), ze = N.ort(e.x, e.z), zt = N.ort(tx, tz); if (ze === zt) return ze === 2 && gangweg(L, e, tx, tz) || around(L, e, tx, tz);
  // Weglänge von einer Fläche bis zum Ziel (das auch auf einem Steg stehen kann)
  const rest = (f) => { if (zt >= 0) return N.D[f][zt]; const s = N.S[-1 - zt]; return Math.min(N.D[f][s.a] + Math.hypot(tx - s.p[0], tz - s.p[1]), N.D[f][s.b] + Math.hypot(tx - s.q[0], tz - s.q[1])); };
  const entlang = (s, hin) => { const t = Math.max(0, (e.x - s.p[0]) * s.ux + (e.z - s.p[1]) * s.uz) + (hin ? 3 : -3); return [s.p[0] + s.ux * t, s.p[1] + s.uz * t]; };
  if (ze < 0) { const s = N.S[-1 - ze]; return entlang(s, Math.hypot(e.x - s.q[0], e.z - s.q[1]) + rest(s.b) < Math.hypot(e.x - s.p[0], e.z - s.p[1]) + rest(s.a)); }
  let best = null, bw = 1e9; for (let k = 0; k < N.S.length; k++) { const s = N.S[k]; if (s.a !== ze && s.b !== ze) continue; const hin = s.a === ze, m = hin ? s.p : s.q, w = Math.hypot(e.x - m[0], e.z - m[1]) + (-1 - zt === k ? Math.hypot(tx - m[0], tz - m[1]) : s.l + rest(hin ? s.b : s.a)); if (w < bw) { bw = w; best = [s, hin, m]; } }
  if (!best) return [tx, tz]; const [s, hin, m] = best, g = ze === 2 && gangweg(L, e, ...m); if (g) return g; const dx = e.x - m[0], dz = e.z - m[1];
  return Math.abs(dx * s.uz - dz * s.ux) < 1.0 && Math.abs(dx * s.ux + dz * s.uz) < 1.6 ? entlang(s, hin) : ze === 0 ? around(L, e, ...m) : m;
}
// Glutball von e auf die Brust des Spielers T, um den Winkel off zur Seite gedreht; lead (0..1) = Vorhalt auf die Laufrichtung
export function fireball(sim, e, T, off, speed, dmg, height, fwd, kind = 'hglut', lead = 0) {
  const ox = e.x + Math.sin(e.rot) * fwd, oz = e.z + Math.cos(e.rot) * fwd, oy = e.y + height;
  let dx = T.head.x - ox, dy = T.head.y - 0.3 - oy, dz = T.head.z - oz;
  const v = lead && sim.l3.vel?.[T.id]; if (v) { const t = Math.hypot(dx, dy, dz) / speed * lead; dx += v.x * t; dz += v.z * t; }
  const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
  const c = Math.cos(off), s = Math.sin(off);
  sim.shoot(kind, ox, oy, oz, (dx * c - dz * s) * speed, dy * speed, (dx * s + dz * c) * speed, { dmg, src: kind === 'phglut' ? 'Phönixfeuer' : kind === 'phfeder' ? 'Glutfeder' : 'Höllenglut', life: 4 });
}

// Lavaeruption: Ring am Boden kündigt sie an, dann Schaden und ein Glutfleck, der einige Sekunden heiß bleibt
export function eruption(sim, x, z, delay, dmg, r = 2.7) {
  sim.io.emit({ t: 'fx', k: 'l5riss', x: r2(x), z: r2(z), r, d: delay });
  sim.later(delay, () => {
    if (sim.done || sim.over) return;
    for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < r) sim.hurtPlayer(p, dmg, 'Lavaeruption');
    sim.io.emit({ t: 'fx', k: 'l3erupt', x: r2(x), z: r2(z), r: r * 0.82, d: 4 });
    sim.l3.hot.push({ x, z, r: r * 0.78, until: sim.time + 4 });
  });
}
// Meteorregen: n Einschläge, zuerst auf jeden Spieler, dann verstreut um sie herum
export function meteors(sim, T, n, dmg, t0 = 1.2, step = 0.38) {
  const players = sim.alive();
  for (let i = 0; i < n; i++) {
    const tp = players[i % Math.max(1, players.length)] || T, [x, z] = i < players.length ? [tp.head.x, tp.head.z] : near(sim, tp.head.x, tp.head.z, 8), delay = t0 + i * step;
    sim.io.emit({ t: 'fx', k: 'l5meteor', x: r2(x), z: r2(z), r: 3, d: delay });
    sim.later(delay, () => { if (sim.done || sim.over) return; for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < 3) sim.hurtPlayer(p, dmg, 'Meteor'); sim.io.emit({ t: 'fx', k: 'thud', x: r2(x), z: r2(z), r: 2 });
      const a0 = sim.rng() * 1.57; for (let j = 0; j < 4; j++) { const a = a0 + j * 1.5708; sim.shoot('splitter', x + Math.cos(a) * 1.2, sim.H(x, z) + 1.0, z + Math.sin(a) * 1.2, Math.cos(a) * 7.5, 0, Math.sin(a) * 7.5, { dmg: dmg * 0.35, src: 'Meteorsplitter', life: 1.1 }); } });
  }
}
// Zufälliger Punkt auf der Plattform in der Nähe von (x, z)
export function near(sim, x, z, spread) {
  for (let i = 0; i < 8; i++) { const a = sim.rng() * 6.283, d = Math.sqrt(sim.rng()) * spread, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (Math.hypot(px, pz) < PLAT_R - 1.5) return [px, pz]; }
  return [x * 0.8, z * 0.8];
}


// Feuerwelle: läuft als Ring am Boden nach außen; wer in der Luft ist (Sprung), bleibt verschont
const WAVE_V = 8.5;
export function wave(sim, x, z, dmg, rMax = 19) {
  sim.io.emit({ t: 'fx', k: 'l5wave', x: r2(x), z: r2(z), r: rMax, d: r2(rMax / WAVE_V) });
  sim.l3.waves.push({ x, z, r: 0.5, max: rMax, dmg, hit: new Set() });
  if (!sim.l3.waveHint) { sim.l3.waveHint = true; for (const p of sim.alive()) sim.io.sendTo(p.id, { t: 'hint', m: 'Feuerwelle! Spring darüber (A am rechten Controller, im Browser Leertaste).' }); }
}
// Feuertornados: n wandernde Feuersäulen in parallelen Bahnen quer über die Plattform (1 s Ansage), eine zielt auf den Spieler
export function tornados(sim, T, n, dmg) {
  const a = sim.rng() * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), nx = -dz, nz = dx, mid = Math.max(10 - PLAT_R, Math.min(PLAT_R - 10, T.head.x * nx + T.head.z * nz)), R = 1.6, V0 = 5.2;
  for (let i = 0; i < n; i++) {
    const off = Math.max(7 - PLAT_R, Math.min(PLAT_R - 7, mid + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 6.5)), half = Math.sqrt(Math.max(9, (PLAT_R - 2) ** 2 - off * off)), dir = i % 2 ? -1 : 1, x = nx * off - dx * half * dir, z = nz * off - dz * half * dir, d = 2 * half / V0;
    sim.io.emit({ t: 'fx', k: 'l5tornado', x: r2(x), z: r2(z), r: R, d: r2(d), vx: r2(dx * V0 * dir), vz: r2(dz * V0 * dir) });
    sim.l3.tornados.push({ x, z, vx: dx * V0 * dir, vz: dz * V0 * dir, r: R + 0.2, t: -1, d, dmg, hit: {} });
  }
}
// Pro Schritt der Simulation (aus dem Ablauf der Ebene): Feuertornados, Feuerwellen und Laufrichtung der Spieler (für den Vorhalt)
export function updateFire(sim, dt, players) {
  const S = sim.l3;
  for (const p of players) { const q = S.vel[p.id]; if (!q) { S.vel[p.id] = { x: 0, z: 0, px: p.head.x, pz: p.head.z }; continue; }
    const vx = (p.head.x - q.px) / Math.max(dt, 1e-3), vz = (p.head.z - q.pz) / Math.max(dt, 1e-3), k = Math.min(1, dt * 5), n = Math.hypot(vx, vz), c = n > 6 ? 6 / n : 1;
    q.x += (vx * c - q.x) * k; q.z += (vz * c - q.z) * k; q.px = p.head.x; q.pz = p.head.z; }
  for (const w of S.waves) { w.r += WAVE_V * dt;
    for (const p of players) { if (w.hit.has(p.id) || Math.abs(Math.hypot(p.head.x - w.x, p.head.z - w.z) - w.r) > 0.45) continue; if ((p.jy || 0) > 0.22 || sim.H(p.head.x, p.head.z) > 0.6) continue; w.hit.add(p.id); sim.hurtPlayer(p, w.dmg, 'Feuerwelle'); } }
  S.waves = S.waves.filter(w => w.r < w.max);
  for (const w of S.tornados) { w.t += dt; if (w.t < 0) continue; w.x += w.vx * dt; w.z += w.vz * dt;
    for (const p of players) if (Math.hypot(p.head.x - w.x, p.head.z - w.z) < w.r && (w.hit[p.id] || 0) < sim.time) { w.hit[p.id] = sim.time + 0.7; sim.hurtPlayer(p, w.dmg, 'Feuertornado', { slow: 0.6 }); } }
  S.tornados = S.tornados.filter(w => w.t < w.d);
}

// ================================================================ Wiedergeburt: der tödliche Treffer auf den Lavadrachen wird abgefangen
// Der Drache bricht zusammen (sein Körper zerfällt), Asche und Glut sammeln sich, eine Feuersäule wächst und am Ende bricht der
// Phönixdrache daraus hervor (Ring am Boden: wer zu nah steht, wird verbrannt). Er ist ein eigener Boss mit eigenem Balken.
// Auftritt: Azgoroth kreist hoch über dem Schlund (3,4 s), steht kurz in der Luft und stürzt sich dann in die Mitte der Arena. Der Aufprall fegt die
// übrigen Wachen weg und schickt eine Feuerwelle los. Bis er gebrüllt hat, ist er unverwundbar. Er kommt nur, wenn niemand sonst mitkämpft.
export const STURZ = { kreis: 3.4, halt: 0.8, fall: 0.42, hoehe: 24 };
export function himmelssturz(sim) {
  const S = sim.l3, { x: mx, z: mz } = sim.L.bossSpot, a0 = -1.55, w = -3.4, D = STURZ; if (S.auftritt) return; S.auftritt = true;
  const ort = (k) => { const s = 1 - (1 - k) * (1 - k), a = a0 + w * k, r = (PLAT_R + 6) * (1 - s) + 0.01; return [mx * s + Math.sin(a) * r, mz * s + Math.cos(a) * r, D.hoehe - 4 * k + 1.2 * Math.sin(k * 9)]; };
  const e = sim.spawn('azgor', mx, mz, { camp: 'boss', home: { x: 0, z: 0 } }); sim.boss = e; [e.x, e.z, e.fly] = ort(0); e.y = sim.H(e.x, e.z) + e.fly; e.invul = true; e.lockFace = true; e.fest = true; e.target = sim.nearest(mx, mz, 80); e.atk = 17; let k = 0; const [x1, z1] = ort(0.02); e.rot = Math.atan2(x1 - e.x, z1 - e.z);
  sim.io.emit({ t: 'fx', k: 'l5schatten', x: r2(mx), z: r2(mz), d: r2(D.kreis + D.halt + D.fall), r: 8 }); sim.later(0.5, () => roar(sim, e)); sim.later(D.kreis - 0.9, () => emitRing(sim, mx, mz, 8, 0.9 + D.halt + D.fall));
  sim.io.emit({ t: 'ann', l: ['Ein Schatten fällt über den Schlund …', { t: 'Azgoroth stürzt herab – weg aus der Mitte!', c: '#ffb080' }], d: 3.6 });
  sim.setActive(e, D.kreis, (dt) => { k = Math.min(1, k + dt / D.kreis); const [x, z, f] = ort(k), l = Math.hypot(x - e.x, z - e.z); if (l > 0.02 && k < 0.93) e.rot = Math.atan2(x - e.x, z - e.z); e.x = x; e.z = z; e.fly = f - (sim.H(x, z) < 0 ? sim.H(x, z) : 0); e.mv = 1; }, () => {
    const T = sim.nearest(mx, mz, 80); if (T) e.rot = Math.atan2(T.head.x - mx, T.head.z - mz); e.x = mx; e.z = mz; e.atk = 18;
    sim.setWind(e, D.halt, () => { const f0 = e.fly; let q = 0; sim.setActive(e, D.fall, (dt) => { q = Math.min(1, q + dt / D.fall); e.x = mx; e.z = mz; e.fly = Math.max(0.01, f0 * (1 - q * q)); e.y = sim.H(mx, mz) + e.fly; }, () => {
      e.fly = 0; e.y = sim.H(mx, mz); for (const o of sim.enemies) if (o !== e && o.st !== 5 && o.def.ai !== 'critter' && Math.hypot(o.x - mx, o.z - mz) < PLAT_R + 5) { o.invul = false; sim.damage(o, 99999, null); }
      hitCircle(sim, mx, mz, 7.5, e.def.dmg, BOSSNAME); thud(sim, e, 8); wave(sim, mx, mz, e.def.dmg * 0.6); beside(sim, e); sim.io.emit({ t: 'fx', k: 'l5aufprall', x: r2(mx), z: r2(mz) });
      e.atk = 3; sim.setWind(e, 1.5, () => { e.invul = false; e.lockFace = false; e.fest = false; e.gcd = 0.8; }); roar(sim, e);
      sim.bossState = 'fight'; sim.io.emit({ t: 'boss', st: 'fight', id: e.id }); sim.io.emit({ t: 'ann', l: [e.def.name, { t: 'stellt sich euch in den Weg!', c: '#ff9a7a' }], d: 3.5 });
    }); });
  });
}
const BOSSNAME = 'Azgoroth';
export function rebirth(sim, e) {
  if (e.reborn) return false;
  e.reborn = true; e.hp = 1; e.invul = true; e.onFire = e.onTick = e.onEnd = null; e.wind = 0; e.jump = 0; e.lockFace = false; e.dots = [];
  const [x, z] = arena(e.x, e.z, PLAT_R - 1), S = sim.l3;   // die Hülle schließt sich genau um den gefallenen Drachen
  e.st = 5; e.stT = 4; sim.io.emit({ t: 'kill', id: e.id });
  S.hot = []; S.waves = []; S.tornados = []; S.rebirth = true;
  for (const q of sim.projectiles) if (!q.owner) q.dead = true;   // Verschnaufpause: seine Geschosse verlöschen
  for (const o of sim.enemies) if (o !== e && o.st !== 5 && o.camp === 'boss') sim.damage(o, 9999, null);
  for (const p of sim.alive()) { sim.spawnPickup('trank', e.x, 1.5, e.z, {}); sim.spawnPickup('mana', e.x, 1.5, e.z, {}); }
  sim.io.emit({ t: 'obj', k: 'l3phase', p: 0 });
  sim.io.emit({ t: 'ann', l: ['Azgoroth fällt …', { t: 'Doch die Glut in seinem Herzen erlischt nicht', c: '#ffb080' }], d: 3.4 });
  sim.io.emit({ t: 'fx', k: 'l5rebirth', x: r2(x), z: r2(z), d: REBIRTH });
  sim.later(REBIRTH - 1.6, () => sim.io.emit({ t: 'fx', k: 'ring', x: r2(x), z: r2(z), r: 7, d: 1.6 }));
  sim.later(REBIRTH, () => {
    if (sim.done || sim.over) return;
    for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < 7) sim.hurtPlayer(p, 24, 'Wiedergeburt');
    const ph = sim.spawn('phoenix', x, z, { camp: 'boss', home: { x: 0, z: 0 } });
    ph.x = x; ph.z = z; ph.rot = e.rot; ph.st = 1; ph.target = sim.nearest(x, z); ph.fly = 0.4; ph.y = sim.H(x, z) + 0.4; ph.gcd = 3.4;   // so lange dauert sein Auftritt (Clip „Rise“)
    sim.boss = ph; S.rebirth = false;
    sim.io.emit({ t: 'boss', st: 'fight', id: ph.id });
    sim.io.emit({ t: 'fx', k: 'roar', x: r2(x), y: r2(ph.y + 4), z: r2(z) });
    wave(sim, x, z, 14);
    sim.io.emit({ t: 'ann', l: [PHX, { t: 'Phase 2 – er steigt aus der Asche in die Lüfte!', c: '#ffd070' }, { t: 'Achtet auf Bahnen und Ringe am Boden, springt über Feuerwellen', c: '#d8cce8' }], d: 5 });
  });
  return true;
}

// ================================================================ Phönixdrache (zweite Form)
// atk = Nummer der Animation: 0 Krallen · 1 Sturzflug · 2 Feuerspucke/Salve · 3 Ruf · 4 Flammenbahn · 5 Feuerkranz · 6 Sonnennova ·
// 7 Glutsaat · 8 Sturmlauf · 9 Flügelsturm · 10 Schwanzfeger · 11 Feueratem (Boden) · 12 Stampfer · 13 Landung · 14 Abheben · 15 benommen ·
// 16 Federhagel · 17 Feuerrad · 18 Geisterschwarm · 19 Sonnenfinsternis · 20 Flammensicheln. Modelle, Bewegungen und Effekte dazu: azgoroth.js
// Stufen bei 62 % und 30 % Leben: schneller, dichter, zuletzt mit Meteoren.
export const arena = (x, z, R = PLAT_R - 2) => { const d = Math.hypot(x, z); return d > R ? [x * R / d, z * R / d] : [x, z]; };
const lerpT = (cur, want, k) => cur + (want - cur) * Math.min(1, k);
function glide(e, x, z, speed, dt) { const dx = x - e.x, dz = z - e.z, l = Math.hypot(dx, dz); if (l < 0.05) return; const s = Math.min(l, speed * dt); e.x += dx / l * s; e.z += dz / l * s; e.mv = 1; }
// Fliegt in t Sekunden nach (x, z) auf Höhe fly, danach then()
export function flyTo(sim, e, x, z, fly, t, then) { const fx = e.x, fz = e.z, f0 = e.fly; let k = 0; sim.setActive(e, t, (dt2) => { k = Math.min(1, k + dt2 / t); const s = k * k * (3 - 2 * k); e.x = fx + (x - fx) * s; e.z = fz + (z - fz) * s; e.fly = Math.max(0.05, f0 + (fly - f0) * s); e.mv = 1; }, then); }
export const emitRing = (sim, x, z, r, d) => sim.io.emit({ t: 'fx', k: 'ring', x: r2(x), z: r2(z), r, d });
export const thud = (sim, e, r) => sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r });
export const roar = (sim, e) => sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 3), z: r2(e.z) });
export const hitCircle = (sim, x, z, r, dmg, src) => { for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < r) sim.hurtPlayer(p, dmg, src, { melee: true }); };
export const hitCone = (sim, e, range, cos, dmg, o = {}, rot = e.rot) => { const fx = Math.sin(rot), fz = Math.cos(rot); for (const p of sim.alive()) { const px = p.head.x - e.x, pz = p.head.z - e.z, d = Math.hypot(px, pz); if (d < range && (d < 1.2 || (px * fx + pz * fz) / d > cos)) sim.hurtPlayer(p, dmg, e.def.name, { melee: true, ...o }); } };
// Feuerstrahl in Richtung rot (Basaltsäulen geben Deckung)
export const breathHit = (sim, e, rot, range, half, dmg) => { const fx = Math.sin(rot), fz = Math.cos(rot); for (const p of sim.alive()) { const px = p.head.x - e.x, pz = p.head.z - e.z, d = Math.hypot(px, pz); if (d < range && d > 0.5 && (px * fx + pz * fz) / d > Math.cos(half) && !behind(sim, e, p)) sim.hurtPlayer(p, dmg, 'Feueratem'); } };
const behind = (sim, e, p) => { const dx = p.head.x - e.x, dz = p.head.z - e.z, l = Math.hypot(dx, dz) || 1; return sim.L.cover.some(c => { const t = ((c.x - e.x) * dx + (c.z - e.z) * dz) / l; return t > e.def.radius + 1 && t < l && Math.abs((c.x - e.x) * dz - (c.z - e.z) * dx) / l < c.r * 0.85; }); };
// Nach einer Landung nicht auf einem Spieler stehen bleiben: rückt neben ihn
export function beside(sim, e) { for (const p of sim.alive()) { const dx = e.x - p.head.x, dz = e.z - p.head.z, d = Math.hypot(dx, dz), m = (e.def.body || e.def.radius) + 0.4; if (d < m) { const ux = d > 0.05 ? dx / d : -Math.sin(e.rot), uz = d > 0.05 ? dz / d : -Math.cos(e.rot); e.x = p.head.x + ux * m; e.z = p.head.z + uz * m; } } }
export const trail = (sim, x, z, r, d) => { sim.l3.hot.push({ x, z, r, until: sim.time + d }); sim.io.emit({ t: 'fx', k: 'l5trail', x: r2(x), z: r2(z), d }); };
function line(sim, ax, az, bx, bz, w, d, c = 0) { sim.io.emit({ t: 'fx', k: 'l5line', a: [r2(ax), r2(az)], b: [r2(bx), r2(bz)], w, d, c }); }

// Landet hier: Aufprall, Feuerwelle, ab jetzt Bodenkampf
function touchDown(sim, e, R, dmg) {
  e.fly = 0; e.mode = 'boden'; e.modeT = 11 + sim.rng() * 5; e.lockFace = false; e.gcd = 0.7;
  hitCircle(sim, e.x, e.z, R, dmg, PHX); thud(sim, e, R); wave(sim, e.x, e.z, e.def.dmg * 0.6);
  beside(sim, e);
}
function takeOff(sim, e) {
  e.atk = 14; e.gcd = 0.9; e.lockFace = true; emitRing(sim, e.x, e.z, 5, 0.85);
  sim.setWind(e, 0.85, () => { hitCircle(sim, e.x, e.z, 5, e.def.dmg * 0.6, 'Flügelschlag'); thud(sim, e, 5);
    flyTo(sim, e, e.x, e.z, SKY, 0.9, () => { e.lockFace = false; e.mode = 'luft'; e.modeT = 15 + sim.rng() * 7; e.style = null; }); });
}
// Benommen (gegen eine Säule gerannt oder Panzer zerschlagen, beide Formen): offen für Schaden
export function stagger(sim, e, t) { e.atk = 15; e.markT = Math.max(e.markT, t); e.gcd = 0.6; sim.io.emit({ t: 'ann', l: [{ t: `Der ${e.key === 'phoenix' ? 'Phönix' : 'Drache'} ist benommen – jetzt!`, c: '#ffe04a' }], d: 1.8 }); sim.setActive(e, t, () => {}, () => { e.lockFace = false; }); }

// Krallenfolge (beide Formen): n Hiebe, er setzt jedes Mal nach; der letzte ist ein Schlag auf den Boden
export function combo(sim, e, atk, n) {
  e.atk = atk;
  const swipe = (i) => sim.setWind(e, i ? 0.45 : 0.7, () => {
    hitCone(sim, e, 5.4, 0.45, e.def.dmg * (i === n - 1 ? 0.8 : 0.55)); if (i === n - 1) { thud(sim, e, 3); return; }
    sim.setActive(e, 0.2, (dt2) => { const q = e.target; if (q && Math.hypot(q.head.x - e.x, q.head.z - e.z) > 3.6) { const s = 11 * dt2; e.x += Math.sin(e.rot) * s; e.z += Math.cos(e.rot) * s; e.mv = 1; } }, () => swipe(i + 1));
  });
  swipe(0);
}
// Sturmlauf (beide Formen): rennt die rote Bahn entlang; kracht er in eine Basaltsäule, endet er dort (end(true))
export function charge(sim, e, T, atk, end) {
  e.atk = atk; const sx = e.x, sz = e.z; let dx = T.head.x - sx, dz = T.head.z - sz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const [ax, az] = arena(sx + dx * Math.min(26, l + 9), sz + dz * Math.min(26, l + 9), PLAT_R - 2.5); let len = Math.hypot(ax - sx, az - sz), crash = false; dx = (ax - sx) / (len || 1); dz = (az - sz) / (len || 1);
  for (const c of sim.L.cover) { const t = (c.x - sx) * dx + (c.z - sz) * dz, off = Math.abs((c.x - sx) * dz - (c.z - sz) * dx), need = c.r + 1.5; if (t > 2 && off < need) { const stop = t - Math.sqrt(need * need - off * off); if (stop < len) { len = Math.max(1, stop); crash = true; } } }
  const W = 2, D = 1.0; line(sim, sx, sz, sx + dx * len, sz + dz * len, W, D); e.lockFace = true; e.rot = Math.atan2(dx, dz);
  sim.setWind(e, D, () => { const hit = new Set(), dur = Math.max(0.25, len / 19); let t = 0, acc = 0;
    sim.setActive(e, dur, (dt2) => { t = Math.min(1, t + dt2 / dur); e.x = sx + dx * len * t; e.z = sz + dz * len * t; e.mv = 1; e.run = 1;
      for (const p of sim.alive()) if (!hit.has(p.id) && Math.hypot(p.head.x - e.x - dx * 1.4, p.head.z - e.z - dz * 1.4) < W + 0.5) { hit.add(p.id); sim.hurtPlayer(p, e.def.dmg * 1.1, e.def.name, { melee: true }); }
      acc += dt2; if (acc > 0.14) { acc = 0; trail(sim, e.x - dx * 1.5, e.z - dz * 1.5, 1.3, 2.4); } },
    () => { e.lockFace = false; thud(sim, e, crash ? 4 : 2.5); beside(sim, e); end?.(crash); });
  });
}

export const AIR = {
  // Feuerspucke: steht in der Luft und spuckt Fächer auf jeden Spieler
  spit(sim, e, T, st, f) {
    e.atk = 2; e.tm.spit = 2.4 * f; e.gcd = 0.9;
    sim.setWind(e, 0.55, () => { const volley = (lead) => { if (e.st === 5) return; for (const p of sim.alive().slice(0, 4)) { const n = 3 + st; for (let i = 0; i < n; i++) fireball(sim, e, p, (i - (n - 1) / 2) * 0.17, 14, e.def.dmg * 0.5, 4.2, 4.3, 'phglut', lead); } };
      volley(0); if (st >= 1) sim.later(0.45, () => volley(0.8)); if (st >= 2) sim.later(0.9, () => volley(0)); });
  },
  // Salve: fliegt einen Bogen um den Spieler und feuert dabei gezielte Kugeln, jede zweite mit Vorhalt
  salve(sim, e, T, st, f) {
    e.atk = 2; e.tm.salve = (6 - st) * f; e.gcd = 0.7;
    const spin = sim.rng() < 0.5 ? 1 : -1, dur = 2.6 + st * 0.5; let a = Math.atan2(e.z - T.head.z, e.x - T.head.x), acc = 0.2, n = 0;
    sim.setActive(e, dur, (dt2) => {
      const q = e.target?.alive ? e.target : T; a += dt2 * 1.05 * spin;
      const [gx, gz] = arena(q.head.x + Math.cos(a) * 11, q.head.z + Math.sin(a) * 11, PLAT_R + 2); glide(e, gx, gz, 13, dt2);
      e.fly = lerpT(e.fly, 5 + Math.sin(sim.time * 3) * 0.8, dt2 * 3); sim.face(e, q.head.x, q.head.z, dt2, 9);
      acc -= dt2; if (acc > 0) return; acc = 0.34 - st * 0.05; const ps = sim.alive(), p = ps.length ? ps[n % ps.length] : q; fireball(sim, e, p, 0, 16, e.def.dmg * 0.5, 4.2, 4.3, 'phglut', n++ % 2 ? 0.9 : 0);
    }, () => {});
  },
  // Sturzflug entlang der roten Bahn, brennender Boden dahinter; oft bleibt er danach am Boden
  dive(sim, e, T, st, f) {
    e.atk = 1; e.tm.dive = (8.5 - st * 1.5) * f; e.gcd = 0.8;
    const sx = e.x, sz = e.z; let dx = T.head.x - sx, dz = T.head.z - sz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const [ex, ez] = arena(T.head.x + dx * 9, T.head.z + dz * 9, PLAT_R - 3), W = 2.4, D = 1.15, stay = !e.chain && (e.modeT < 3 || (e.modeT < 7 && sim.rng() < 0.6));   // frühestens nach einigen Sekunden in der Luft
    line(sim, sx, sz, ex, ez, W, D); e.lockFace = true; e.rot = Math.atan2(ex - sx, ez - sz); e.fly = 9;
    sim.setWind(e, D, () => {
      const hit = new Set(), len = Math.hypot(ex - sx, ez - sz), dur = Math.max(0.6, len / 26); let t = 0, acc = 0;
      sim.setActive(e, dur, (dt2) => {
        t = Math.min(1, t + dt2 / dur); e.x = sx + (ex - sx) * t; e.z = sz + (ez - sz) * t; e.fly = t < 0.3 ? 9 - 8.4 * (t / 0.3) : 0.6; e.mv = 1;
        for (const p of sim.alive()) if (!hit.has(p.id) && Math.hypot(p.head.x - e.x, p.head.z - e.z) < W) { hit.add(p.id); sim.hurtPlayer(p, e.def.dmg * 1.15, PHX, { melee: true }); }
        acc += dt2; if (t > 0.3 && acc > 0.1) { acc = 0; trail(sim, e.x, e.z, 1.5, 3.5); }
      }, () => { e.lockFace = false;
        if (stay) { e.atk = 13; touchDown(sim, e, 4, e.def.dmg * 0.6); return; }
        thud(sim, e, 3); flyTo(sim, e, e.x, e.z, SKY, 0.6, () => {}); if (st >= 2 && !e.chain) { e.chain = true; e.tm.dive = 0; e.gcd = 0.1; } else e.chain = false; });
    });
  },
  // Himmelssturz: steigt hoch über den Spieler, der Ring zeigt den Einschlag, dann Bodenkampf
  sturz(sim, e, T, st, f) {
    e.atk = 13; e.tm.sturz = 20 * f; e.gcd = 0.8; const [x, z] = arena(T.head.x, T.head.z, PLAT_R - 3), R = 5;
    flyTo(sim, e, x, z, 12, 1.0, () => { emitRing(sim, x, z, R, 1.0); sim.setWind(e, 0.75, () => { const f0 = e.fly; let k = 0; sim.setActive(e, 0.25, (dt2) => { k = Math.min(1, k + dt2 / 0.25); e.x = x; e.z = z; e.fly = Math.max(0.05, f0 * (1 - k * k)); }, () => touchDown(sim, e, R, e.def.dmg * 1.2)); }); });
  },
  // Flammenbahn: überfliegt die Arena in einer Linie und bläst Feuer nach unten
  lane(sim, e, T, st, f) {
    e.atk = 4; e.tm.lane = (11 - st * 2) * f; e.gcd = 1.0;
    const a = sim.rng() * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), px = T.head.x, pz = T.head.z, W = 2.3, D = 1.25;
    const [sx, sz] = arena(px - dx * 18, pz - dz * 18), [ex, ez] = arena(px + dx * 18, pz + dz * 18);
    flyTo(sim, e, sx, sz, 6.5, 0.8, () => {
      e.rot = Math.atan2(ex - sx, ez - sz); e.lockFace = true; line(sim, sx, sz, ex, ez, W, D, 1);
      sim.setWind(e, D, () => { let t = 0, acc = 1; const dur = 1.7;
        sim.setActive(e, dur, (dt2) => {
          t = Math.min(1, t + dt2 / dur); e.x = sx + (ex - sx) * t; e.z = sz + (ez - sz) * t; e.mv = 1; acc += dt2; if (acc < 0.16) return; acc = 0;
          const vor = Math.min(t + 5.5 / (Math.hypot(ex - sx, ez - sz) || 1), 1), x = sx + (ex - sx) * vor, z = sz + (ez - sz) * vor;   // dort trifft der Strahl aus dem Maul den Boden
          hitCircle(sim, x, z, W, e.def.dmg * 0.45, 'Flammenbahn'); trail(sim, x, z, 1.6, 3);
        }, () => { e.lockFace = false; });
      });
    });
  },
  // Feuerkranz: sinkt tief zur Mitte, Ringe aus Feuerkugeln (Lücke suchen, springen oder hinter Säulen)
  ring(sim, e, T, st, f) {
    e.atk = 5; e.tm.ring = (10 - st * 1.5) * f; e.gcd = 1.0; const [cx, cz] = arena(e.x * 0.4, e.z * 0.4);
    flyTo(sim, e, cx, cz, 2.2, 0.9, () => { roar(sim, e); const waves = 3 + (st > 1 ? 1 : 0), n = 12 + st;
      sim.setWind(e, 0.7, () => { let w = 0, acc = 0;
        sim.setActive(e, waves * 0.6, (dt2) => { acc -= dt2; if (acc > 0 || w >= waves) return; acc = 0.6; const off = (w++ % 2) * Math.PI / n + sim.rng() * 0.15, y = sim.H(e.x, e.z) + 1.35;
          for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2; sim.shoot('phkranz', e.x + Math.cos(a) * 1.4, y, e.z + Math.sin(a) * 1.4, Math.cos(a) * 9, 0, Math.sin(a) * 9, { dmg: e.def.dmg * 0.5, src: 'Feuerkranz', life: 2.6 }); } }, () => {});
      });
    });
  },
  // Sonnennova: der Ring um ihn verbrennt, nur ganz nah ist man sicher
  nova(sim, e, T, st, f) {
    e.atk = 6; e.tm.nova = (17 - st * 3) * f; e.gcd = 1.2; const [cx, cz] = arena(T.head.x * 0.6, T.head.z * 0.6, 11);
    flyTo(sim, e, cx, cz, 2.4, 0.9, () => { const R0 = 4.6, R1 = 14, D = 2.5;
      sim.io.emit({ t: 'fx', k: 'l5nova', x: r2(e.x), z: r2(e.z), r0: R0, r1: R1, d: D }); sim.io.emit({ t: 'ann', l: [{ t: 'Sonnennova – lauft unter den Phönix!', c: '#ffd070' }], d: 2 });
      sim.setWind(e, D, () => { for (const p of sim.alive()) { const pd = Math.hypot(p.head.x - e.x, p.head.z - e.z); if (pd > R0 && pd < R1) sim.hurtPlayer(p, e.def.dmg * 1.4, 'Sonnennova'); } sim.io.emit({ t: 'fx', k: 'boom', x: r2(e.x), y: 1, z: r2(e.z), r: 3, el: 'feuer' }); }); });
  },
  // Glutsaat: schneller Kreisflug, unter ihm reißen Eruptionen auf
  sow(sim, e, T, st, f) {
    e.atk = 7; e.tm.sow = (13 - st * 2) * f; e.gcd = 0.8;
    let a = Math.atan2(e.z, e.x), acc = 0; const R = PLAT_R - 13, dur = 3.2 + st * 0.6, spin = e.spin || 1;
    sim.setActive(e, dur, (dt2) => {
      a += dt2 * 1.5 * spin; glide(e, Math.cos(a) * R, Math.sin(a) * R, 24, dt2); e.rot = Math.atan2(-Math.sin(a) * spin, Math.cos(a) * spin); e.fly = lerpT(e.fly, 7, dt2 * 3);
      acc += dt2; if (acc < 0.32 - st * 0.05) return; acc = 0;
      const ps = sim.alive(), tp = ps.length && sim.rng() < 0.45 ? ps[Math.floor(sim.rng() * ps.length)] : null, [x, z] = tp ? [tp.head.x, tp.head.z] : near(sim, e.x, e.z, 3); eruption(sim, x, z, 1.1, e.def.dmg * 0.7, 2.2);
    }, () => {});
  },
  // Federhagel: zwei Schwingenschläge schleudern Fächer brennender Federn, der zweite trifft die Lücken des ersten
  feder(sim, e, T, st, f) {
    e.atk = 16; e.tm.feder = (8 - st) * f; e.gcd = 1.2; const n = 6 + st;
    const strike = (half) => { if (e.st === 5) return; for (const p of sim.alive().slice(0, 3)) for (let i = 0; i < n; i++) fireball(sim, e, p, (i - (n - 1) / 2 + half) * 0.15, 15, e.def.dmg * 0.4, 2.2, 1.6, 'phfeder'); };
    sim.setWind(e, 0.7, () => { strike(0); sim.later(0.6, () => strike(0.5)); });
  },
  // Feuerrad: stößt neben dem Spieler herab und wirbelt; der Ring zeigt die Reichweite
  rad(sim, e, T, st, f) {
    e.atk = 7; e.tm.rad = (13 - st) * f; e.gcd = 0.8; const [x, z] = arena(T.head.x, T.head.z, PLAT_R - 4), R = 5.6; emitRing(sim, x, z, R, 1.4);
    flyTo(sim, e, x, z, 1.6, 0.8, () => { e.atk = 17; sim.setWind(e, 0.6, () => { let acc = 0; sim.setActive(e, 0.9, (dt2) => { e.x = x; e.z = z; acc -= dt2; if (acc > 0) return; acc = 0.42; hitCircle(sim, x, z, R, e.def.dmg * 0.55, 'Feuerrad'); }, () => {}); }); });
  },
  // Geisterschwarm: Feuergeister lösen sich aus ihm und rasen nacheinander über ihre Bahnen; ab der zweiten Stufe kehren sie um
  geister(sim, e, T, st, f) {
    e.atk = 18; e.tm.geister = (14 - st * 2) * f; e.gcd = 1.0; const K = werk(sim, e), n = 3 + (st > 1 ? 1 : 0), D = 1.05, TAKT = 0.62, V = 17, R = PLAT_R - 1.5;
    const flug = (x, z, tx, tz, von, d, weiter) => { const g = Math.atan2(tx - x, tz - z), sx = Math.sin(g), sz = Math.cos(g), b = x * sx + z * sz, l = Math.max(9, -b + Math.sqrt(Math.max(0, b * b - x * x - z * z + R * R))); K.zug(x, z, g, l, { v: V, b: 1.45, d, k: 0.7, src: 'Feuergeist', von, zurueck: weiter }); if (weiter) K.spaeter(d + l / V + 0.45, () => weiter(x + sx * l, z + sz * l)); };
    K.hinweis('geister', 'Feuergeister! Weich seitlich von ihren Bahnen.');
    sim.setWind(e, 0.9, () => { const a0 = sim.rng() * 6.283;
      for (let i = 0; i < n; i++) K.spaeter(i * TAKT, () => { const ps = K.spieler(), p = ps[i % Math.max(1, ps.length)]; if (!p) return; const a = a0 + i * 2.3, [tx, tz] = K.voraus(p, 0.5), [x, z] = arena(tx - Math.sin(a) * 14, tz - Math.cos(a) * 14);
        flug(x, z, tx, tz, [e.x, e.y + 2.4, e.z], D, st >= 1 ? (ex, ez) => { const q = K.spieler().includes(p) ? p : K.spieler()[0]; if (q) flug(ex, ez, q.head.x, q.head.z, [ex, sim.H(ex, ez) + 5, ez], 0.85); } : null); });
      const h0 = e.fly; let t = 0; sim.setActive(e, (n - 1) * TAKT + 0.6, (dt2) => { t += dt2; e.fly = h0 + Math.sin(t * 4) * 0.25; const q = e.target; if (q) sim.face(e, q.head.x, q.head.z, dt2, 3); }, () => {});
    });
  },
  // Sonnenfinsternis: über der Mitte wächst eine schwarze Sonne; nur im Schatten der Basaltsäulen übersteht man den Ausbruch
  finster(sim, e, T, st, f) {
    e.atk = 19; e.tm.finster = (30 - st * 4) * f; e.gcd = 1.5; const K = werk(sim, e), D = 3.45;
    sim.io.emit({ t: 'ann', l: ['Sonnenfinsternis!', { t: 'Versteckt euch hinter den Drachenzähnen', c: '#ffd070' }], d: 3 });
    flyTo(sim, e, 0, 0, 4.4, 0.9, () => { e.lockFace = true; K.fx('finster', { x: 0, z: 0, d: r2(D), r: PLAT_R - 0.5 });
      sim.setWind(e, D, () => { e.lockFace = false;
        for (const p of sim.alive()) { if (Math.hypot(p.head.x, p.head.z) > PLAT_R + 1 || behind(sim, e, p)) continue; sim.hurtPlayer(p, e.def.dmg * 1.7, 'Sonnenfinsternis'); }
        if (st >= 1) for (const p of sim.alive()) eruption(sim, p.head.x, p.head.z, 1.15, e.def.dmg * 0.7, 2.2);   // danach glüht der Boden auch im Schatten: weiterlaufen
      }); });
  },
  // Feuertornados: wandernde Feuersäulen
  tornado(sim, e, T, st, f) { e.atk = 3; e.tm.tornado = (17 - st * 2) * f; e.gcd = 1.0; roar(sim, e); sim.setWind(e, 1.0, () => tornados(sim, T, 2 + st, e.def.dmg * 0.45)); },
  // Glutring: die Lava bricht in zwei Kränzen auf, erst außen, dann innen; dazwischen führt eine Lücke hindurch
  glutring(sim, e, T, st, f) {
    e.atk = 3; e.tm.glutring = (20 - st * 2) * f; e.gcd = 1.2; roar(sim, e); sim.io.emit({ t: 'ann', l: [{ t: 'Der Schlund bricht auf!', c: '#ffb080' }], d: 2.2 });
    sim.setWind(e, 1.0, () => { const a0 = sim.rng() * 6.283, D = e.def.dmg * 0.8, ring = (n, r, d, l) => { for (let i = 0; i < n; i++) { if (i === l) continue; const a = a0 + i / n * 6.283; eruption(sim, Math.cos(a) * r, Math.sin(a) * r, d + (i % 2) * 0.15, D, 2.5); } };
      ring(12, PLAT_R - 3.5, 1.3, 0); ring(8, PLAT_R - 9.5, 2.3, 4); for (const p of sim.alive()) eruption(sim, p.head.x, p.head.z, 1.4, D, 2.2); });
  },
};

export const GROUND = {
  claw(sim, e, T, st, f) { e.tm.claw = 4.6 * f; e.gcd = 0.8; combo(sim, e, 0, 2 + (st > 0 ? 1 : 0)); },
  charge(sim, e, T, st, f) { e.tm.charge = (8 - st) * f; e.gcd = 0.8; charge(sim, e, T, 8, (crash) => { if (crash) stagger(sim, e, 3); }); },
  // Feueratem am Boden: der Keil zeigt den ganzen Schwenk, der Strahl zieht von einer Seite zur anderen
  breath(sim, e, T, st, f) {
    e.atk = 11; e.tm.breath = (9 - st) * f; e.gcd = 0.9; const side = sim.rng() < 0.5 ? 1 : -1, mid = Math.atan2(T.head.x - e.x, T.head.z - e.z), sw = 0.75, half = 0.34, range = 13, D = 1.1, dur = 1.9;
    e.rot = mid; e.lockFace = true; sim.io.emit({ t: 'fx', k: 'l3wedge', x: r2(e.x), z: r2(e.z), a: r3(mid), range, half: sw + half, d: D, n: dur });
    sim.setWind(e, D, () => { let t = 0, acc = 0; e.rot = mid - side * sw;
      sim.setActive(e, dur, (dt2) => { t = Math.min(1, t + dt2 / dur); e.rot = mid + side * sw * (t * 2 - 1); acc += dt2; if (acc < 0.2) return; acc = 0;
        breathHit(sim, e, e.rot, range, half, e.def.dmg * 0.4); }, () => { e.lockFace = false; });
    });
  },
  // Flügelsturm: Fächer aus Feuerkugeln, jede Welle um eine halbe Lücke versetzt
  wing(sim, e, T, st, f) {
    e.atk = 9; e.tm.wing = (8 - st) * f; e.gcd = 0.9; const waves = 2 + st, n = 9;
    sim.setWind(e, 0.7, () => { const mid = Math.atan2(T.head.x - e.x, T.head.z - e.z); e.lockFace = true; let w = 0, acc = 0;
      sim.setActive(e, waves * 0.55, (dt2) => { e.rot = mid; acc -= dt2; if (acc > 0 || w >= waves) return; acc = 0.55; const y = sim.H(e.x, e.z) + 1.35, m = n - (w % 2); w++;
        for (let i = 0; i < m; i++) { const a = mid + (i - (m - 1) / 2) * 0.24; sim.shoot('phkranz', e.x + Math.sin(a) * 1.6, y, e.z + Math.cos(a) * 1.6, Math.sin(a) * 10.5, 0, Math.cos(a) * 10.5, { dmg: e.def.dmg * 0.5, src: 'Flügelsturm', life: 2.2 }); } }, () => { e.lockFace = false; });
    });
  },
  tail(sim, e, T, st, f) { e.atk = 10; e.tm.tail = 5.5 * f; e.gcd = 0.6; const R = 6.4; emitRing(sim, e.x, e.z, R, 0.85); sim.setWind(e, 0.85, () => { hitCircle(sim, e.x, e.z, R, e.def.dmg * 0.85, PHX); thud(sim, e, R); }); },
  // Stampfer: ein bis drei Feuerwellen nacheinander – springen!
  stomp(sim, e, T, st, f) {
    e.atk = 12; e.tm.stomp = (10 - st) * f; e.gcd = 0.9; const n = 1 + st;
    const go = (i) => { emitRing(sim, e.x, e.z, 3, 0.75); sim.setWind(e, i ? 0.8 : 0.75, () => { hitCircle(sim, e.x, e.z, 3, e.def.dmg * 0.7, PHX); thud(sim, e, 4); wave(sim, e.x, e.z, e.def.dmg * 0.7); if (i + 1 < n) sim.setActive(e, 0.15, () => {}, () => go(i + 1)); }); };
    go(0);
  },
  // Flammensicheln: zwei Schwingenhiebe mit Fächern aus Feuersicheln, dann beide Schwingen über Kreuz – springen oder in die Lücke
  sicheln(sim, e, T, st, f) {
    e.atk = 20; e.tm.sicheln = (9.5 - st) * f; e.gcd = 0.9; const K = werk(sim, e), ziel = () => (e.target?.alive ? e.target : T).head;
    const wurf = (L, b, v) => { const einmal = new Map(), q = ziel(), g = Math.atan2(q.x - e.x, q.z - e.z); for (const [off, seit] of L) { const x = e.x + Math.sin(g) * 2.6 + Math.cos(g) * seit, z = e.z + Math.cos(g) * 2.6 - Math.sin(g) * seit; K.sichel(x, z, (seit ? Math.atan2(q.x - x, q.z - z) : g) + off, 21, { v, b, k: 0.65, src: 'Flammensichel', einmal }); } };
    K.hinweis('sichel', 'Flammensicheln! Spring darüber oder weich in die Lücke.');
    sim.setWind(e, 0.65, () => { const A = st > 0 ? [-0.56, -0.19, 0.19, 0.56] : [-0.36, 0, 0.36], B = st > 0 ? [-0.38, 0, 0.38] : [-0.18, 0.18]; wurf(A.map(o => [o, 0]), 1.6, 12.5); K.spaeter(0.6, () => wurf(B.map(o => [o, 0]), 1.6, 12.5)); K.spaeter(1.3, () => { thud(sim, e, 3); wurf([[0, -4.2], [0, 4.2], ...(st > 1 ? [[0, 0.01]] : [])], 2.3, 14.5); });
      sim.setActive(e, 1.4, (dt2) => { const q = ziel(); sim.face(e, q.x, q.z, dt2, 4); }, () => {}); });
  },
};

// Dicht am Spieler: umkreist ihn lauernd statt stehen zu bleiben
export function circle(sim, e, ux, uz, speed, dt) { e.lauer ??= sim.rng() < 0.5 ? 1 : -1; if (sim.rng() < dt * 0.35 || e.bumped) e.lauer *= -1; sim.move(e, -uz * e.lauer - ux * 0.25, ux * e.lauer - uz * 0.25, speed, dt, 0); }

// Bewegung in der Luft: wechselt alle paar Sekunden den Flugstil
function airMove(sim, e, T, dt, stage) {
  e.styleT = (e.styleT ?? 0) - dt;
  if (!e.style || e.styleT <= 0) { e.style = ['kreis', 'schwebe', 'kreuz'][Math.floor(sim.rng() * 3)]; e.styleT = 3.5 + sim.rng() * 3; if (sim.rng() < 0.4) e.spin = -(e.spin || 1); e.way = null; }
  e.spin ||= 1; const speed = 7.5 + stage * 1.5; let h = SKY, gx, gz;
  if (e.style === 'kreis') { e.orbit = Math.atan2(e.z, e.x) + 0.45 * e.spin; const R = PLAT_R - 13 + Math.sin(sim.time * 0.5) * 4; gx = Math.cos(e.orbit) * R; gz = Math.sin(e.orbit) * R; h = 6; }
  else if (e.style === 'schwebe') { const a = Math.atan2(e.z - T.head.z, e.x - T.head.x) + 0.35 * e.spin; [gx, gz] = arena(T.head.x + Math.cos(a) * 9, T.head.z + Math.sin(a) * 9, PLAT_R); h = 4.4; }
  else { if (!e.way || Math.hypot(e.way[0] - e.x, e.way[1] - e.z) < 2) { const a = sim.rng() * 6.283; e.way = arena(T.head.x + Math.cos(a) * 14, T.head.z + Math.sin(a) * 14, PLAT_R + 1); } [gx, gz] = e.way; h = 5.4; }
  e.fly = lerpT(e.fly, h + Math.sin(sim.time * 1.7) * 0.6, dt * 1.6);
  glide(e, gx, gz, e.style === 'kreuz' ? speed * 1.35 : speed, dt);
  sim.face(e, T.head.x, T.head.z, dt, 5);
}

export function phoenixAI(sim, e, T, d, ux, uz, dt, sp) {
  const frac = e.hp / e.maxHp, stage = frac < 0.3 ? 2 : frac < 0.62 ? 1 : 0;
  e.tm ||= { spit: 0.4, salve: 2.5, dive: 4, lane: 8, ring: 6, nova: 12, sow: 9, glutring: 14, sturz: 9, met: 4, feder: 5, rad: 7, tornado: 5, claw: 0, charge: 2, breath: 4, wing: 3, tail: 3, stomp: 5, geister: 5, finster: 13, sicheln: 3.5, kralle: 3, helix: 6, sonnenei: 10, spiegel: 4, randsturm: 8, supernova: 30 };
  const kann = (k) => e.tm[k] <= 0 && kennt(sim, 'phoenix', k);
  if (!e.mode) { e.mode = 'luft'; e.modeT = 17; }
  for (const k in e.tm) e.tm[k] -= dt;
  e.modeT -= Math.min(6, sim.time - (e.seen ?? sim.time)); e.seen = sim.time;   // Luft/Boden wechselt nach echter Zeit, auch während der Angriffe
  e.gcd = (e.gcd ?? 1.5) - dt * (1.5 + stage * 0.35) / sim.diff.ruhe; e.lockFace = false;
  if (stage > (e.stage || 0)) {
    e.stage = stage; roar(sim, e); sim.io.emit({ t: 'obj', k: 'l3phase', p: stage }); sim.io.emit({ t: 'fx', k: 'l5phase', x: r2(e.x), z: r2(e.z) });
    sim.io.emit({ t: 'ann', l: [stage === 1 ? 'Der Phönix lodert heller!' : 'Azgoroth verbrennt im eigenen Feuer!', { t: stage === 1 ? 'Seine Angriffe werden schneller' : 'Meteore fallen – haltet durch!', c: '#ffb080' }], d: 3.2 });
    e.tm.glutring = 0; e.tm.met = 3; if (stage === 2) e.tm.supernova = 5; if (e.mode === 'boden') { takeOff(sim, e); return; } e.gcd = 1.2; return;
  }
  // ab 30 %: Meteore neben allem anderen
  if (stage >= 2 && e.tm.met <= 0) { e.tm.met = 9; meteors(sim, T, 3 + sim.alive().length, e.def.dmg * 0.9, 1.2, 0.4); }
  const f = 1 - stage * 0.16, crowd = sim.alive().filter(p => Math.hypot(p.head.x - e.x, p.head.z - e.z) < 6.2).length;
  if (e.nur) { if (e.mode !== 'boden') airMove(sim, e, T, dt, stage); if (e.gcd <= 0) { const n = e.nur; sim.bwLog?.(n); (AIR[n] || GROUND[n])(sim, e, T, stage, f); } return; }   // nur für Prüfungen
  if (e.mode === 'boden') {
    // Bodenkampf: jagt den Spieler, bis es ihn wieder in die Luft zieht (oder der Spieler die Plattform verlässt)
    e.fly = 0; sim.face(e, T.head.x, T.head.z, dt, 5);
    if (e.gcd > 0) { if (d > 4.4) { const [wx, wz] = steer(sim, e, T); sim.move(e, wx - e.x, wz - e.z, sp * 0.62, dt, 0); } return; }
    if (e.modeT <= 0 || Math.hypot(T.head.x, T.head.z) > PLAT_R + 1) { takeOff(sim, e); return; }
    const p = [];
    if (d < 6 && e.tm.claw <= 0) p.push('claw', 'claw');
    if (crowd && e.tm.tail <= 0) p.push('tail');
    if (d > 6 && e.tm.charge <= 0) p.push('charge', 'charge');
    if (d > 3 && d < 13 && e.tm.breath <= 0) p.push('breath');
    if (d > 5 && e.tm.wing <= 0) p.push('wing');
    if (kann('stomp')) p.push('stomp');
    if (d > 4 && kann('sicheln')) p.push('sicheln', 'sicheln');
    if (p.length) { GROUND[pick(sim, e, p)](sim, e, T, stage, f); return; }
    if (d > 4.4) { const [wx, wz] = steer(sim, e, T); sim.move(e, wx - e.x, wz - e.z, sp * (d > 8 ? 1 : 0.75), dt, d > 8 ? 1 : 0); }
    else circle(sim, e, ux, uz, sp * 0.45, dt);
    return;
  }
  airMove(sim, e, T, dt, stage);
  if (e.gcd > 0) return;
  const p = [];
  if (e.tm.sturz <= 0 && e.modeT < 6) p.push('sturz', ...(e.modeT <= 0 ? ['sturz', 'sturz'] : []));
  if (e.tm.dive <= 0 && d > 3) p.push('dive', 'dive');
  if (stage >= 2 && kann('supernova')) { AIR.supernova(sim, e, T, stage, f); return; }   // das Finale kommt sicher, sobald er in der Luft ist
  // die besonderen Angriffe stehen doppelt in der Liste: sie kommen öfter
  for (const k of ['salve', 'lane', 'ring', 'nova', 'sow', 'feder', 'geister', 'finster', 'kralle', 'kralle', 'spiegel', 'spiegel', 'helix', 'helix', 'randsturm', 'randsturm', ...(stage >= 1 ? ['tornado', 'glutring', 'sonnenei', 'sonnenei'] : []), ...(d < 14 ? ['rad'] : [])]) if (kann(k)) p.push(k);
  if (!p.length && e.tm.spit <= 0) p.push('spit');
  if (p.length) AIR[pick(sim, e, p)](sim, e, T, stage, f);
}
// Zufällige Wahl, aber nicht zweimal hintereinander dasselbe (außer es gibt nichts anderes); gezählt für Tests
// Auswahl: nie zweimal derselbe hintereinander, noch nicht gezeigte Angriffe kommen bevorzugt
export function pick(sim, e, list) { let l = list.filter(k => k !== e.last); if (!l.length) l = list; const neu = l.filter(k => !e.done?.[k]); if (neu.length && sim.rng() < 0.55) l = neu; const k = l[Math.floor(sim.rng() * l.length)]; e.last = k; (e.done ||= {})[k] = (e.done[k] || 0) + 1; return k; }

export const PHOENIX = { name: PHX, hp: 2900, speed: 6, walk: 1.2, radius: 1.9, body: 3.2, hc: 2.7, spots: [[3.6, 4.6, 1.3]], dmg: 30, ai: phoenixAI, aggro: 60, boss: true, leine: 80, fly: SKY };

// ================================================================ Bahn am Boden (alle anderen Effekte des Endkampfs: azgoroth.js)
const addMat = (c, o = 0.3) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false });
export function registerBossFx() {
  // Bahn am Boden: Sturzflug (rot) und Flammenbahn (orange)
  registerFx('l5line', (view, ev) => {
    const [ax, az] = ev.a, [bx, bz] = ev.b, len = Math.max(1, Math.hypot(bx - ax, bz - az)), y = view.L.heightAt((ax + bx) / 2, (az + bz) / 2) + 0.07;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ev.w * 2, len).rotateX(-Math.PI / 2), addMat(ev.c ? 0xff8a20 : 0xff3a14));
    m.position.set((ax + bx) / 2, y, (az + bz) / 2); m.rotation.y = Math.atan2(bx - ax, bz - az); m.renderOrder = 2;
    view.ctx.beams.mesh(m, ev.d + 0.5, (o, k) => { const t = k * (ev.d + 0.5); o.material.opacity = t < ev.d ? 0.15 + 0.25 * Math.sin(t * 20) ** 2 : 0.3 * (1 - (t - ev.d) / 0.5); });
    sfx('slamWarn');
  });
}
