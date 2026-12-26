// Eigenständige Zauber (kind 'eigen' in spells.js): alles, was nach dem Wirken weiterläuft – rollende Räder, Geister, Wolken, Zeitstillstand.
// Reine Spielregeln ohne Grafik, läuft nur beim Host. Aussehen: zauberkunst2.js, Verbindung: rune-bridge.js.
//   sim.wesen = laufende Dinge { id, s: Zauber, x, y, z, rot, t: Restzeit, age, st: Zustand, v: Wert, by } und stehen im Schnappschuss (w).
//   Einmalige Bilder gehen als Ereignis { t: 'fx', k: 'neu', s, p: Phase, x, y, z, … } an alle.
import { SPELLS } from './spells.js';

const r2 = (v) => Math.round(v * 100) / 100, TAU = Math.PI * 2;
const NEU = Object.values(SPELLS).filter(s => s.kind === 'eigen').map(s => s.id);
export const NEU_KEYS = NEU;                                    // Nummern im Schnappschuss
const zaeh = (e) => !!(e.def.boss || e.def.mini), lebt = (e) => e && e.st !== 5, feind = (e) => lebt(e) && e.def.ai !== 'critter';
const spieler = (sim, pid) => sim.io.players().find(q => q.id === pid), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bild = (sim, s, p, x, y, z, o = {}) => sim.io.emit({ t: 'fx', k: 'neu', s, p, x: r2(x), y: r2(y), z: r2(z), ...o });

// Neues Wesen; schritt(w, dt) läuft jedes Bild, ende(w) wenn die Zeit um ist
export function wesen(sim, s, o) { const w = { id: sim.nid++, s, ki: NEU.indexOf(s), x: 0, y: 0, z: 0, rot: 0, t: 5, age: 0, st: 0, v: 0, tick: 0, ...o }; sim.wesen.push(w); return w; }
// Alle Gegner in einem Kreis treffen (Höhe egal bis `hoch`); gibt die Getroffenen zurück
function kreis(sim, x, z, r, dmg, by, c, o = {}, { hoch = 5, abfall = 0, truhen = true, nur = null } = {}) {
  const hit = []; for (const e of [...sim.enemies]) { if (!lebt(e) || nur && !nur(e)) continue; const d = Math.hypot(e.x - x, e.z - z); if (d > r + e.def.radius || e.y - sim.H(e.x, e.z) > hoch) continue; if (dmg) sim.damage(e, dmg * (1 - abfall * Math.min(1, d / r)), by, c, o); hit.push(e); }
  if (truhen) sim.hitChests(x, z, r, by); return hit;
}
const geschosseWeg = (sim, x, z, r, y = null) => { let n = 0; for (const p of sim.projectiles) if (!p.owner && !p.dead && Math.hypot(p.x - x, p.z - z) < r && (y == null || Math.abs(p.y - y) < r)) { p.dead = true; n++; } return n; };
const stoss = (e, x, z, k, hub = 0) => { if (zaeh(e)) return; const dx = e.x - x, dz = e.z - z, l = Math.hypot(dx, dz) || 1; e.kx = dx / l * k; e.kz = dz / l * k; if (hub) { e.hub = Math.max(e.hub || 0, hub); e.stunT = Math.max(e.stunT, 0.45); } };
// Rollt oder wandert über den Boden, prallt an Wänden, Abgründen und am Kartenrand ab. true = abgeprallt
function rolle(sim, w, dt, r, boden = true) {
  const zu = (x, z) => sim.col.pointHit(x, z, r) || sim.geh && !sim.geh(x, z) || Math.hypot(x, z) > (sim.L.R || 112) - 1 && !sim.L.drin?.(x, z); let ab = false;
  if (zu(w.x + w.vx * dt, w.z)) { w.vx = -w.vx; ab = true; } if (zu(w.x, w.z + w.vz * dt)) { w.vz = -w.vz; ab = true; }
  if (!zu(w.x + w.vx * dt, w.z + w.vz * dt)) { w.x += w.vx * dt; w.z += w.vz * dt; } if (boden) { w.y = sim.H(w.x, w.z); w.rot = Math.atan2(w.vx, w.vz); } return ab;
}
const naechste = (sim, x, z, r, n, skip = null) => { const L = []; for (const e of sim.enemies) if (feind(e) && !skip?.has(e.id)) { const d = Math.hypot(e.x - x, e.z - z) - e.def.radius; if (d < r) L.push([d, e]); } return L.sort((a, b) => a[0] - b[0]).slice(0, n).map(q => q[1]); };
const furcht = (sim, e, dauer, x, z) => { if (zaeh(e)) { e.slowT = Math.max(e.slowT, dauer); return; } e.furchtT = Math.max(e.furchtT || 0, dauer); e.furchtX = x; e.furchtZ = z; if (e.st >= 1 && e.st <= 4) { e.st = 1; e.onFire = e.onTick = e.onEnd = null; e.wind = 0; e.jump = 0; e.lockFace = false; } };
const heile = (sim, pid, a) => sim.io.sendTo(pid, { t: 'heal', a: Math.round(a) });
const MYTH_ZAEH = 0.42;   // Bosse und Minibosse nehmen von mythischen Zaubern weniger, sonst wäre jeder Bosskampf mit einem Zauber vorbei
const mk = (e) => zaeh(e) ? MYTH_ZAEH : 1;

// ================================================================ Was beim Wirken geschieht: fn(sim, pid, S, { o, d, flach, cid, c, o1 })
const WIRKEN = {
  // ---------------- Feuer
  feuerrad(sim, pid, S, k) {
    const [fx, fz] = k.flach, start = { x: k.o[0] + fx * 1.2, z: k.o[2] + fz * 1.2 }; sim.col.resolve(start, 0.5);
    wesen(sim, S.id, { x: start.x, z: start.z, y: sim.H(start.x, start.z), vx: fx * S.speed, vz: fz * S.speed, t: S.dur, by: pid, v: 0, zuletzt: new Map(), spur: 0,
      schritt(w, dt) {
        const r = S.radius * (w.st ? 1.7 : 1); if (rolle(sim, w, dt, Math.min(0.6, r * 0.6))) bild(sim, S.id, 'prall', w.x, w.y + r, w.z);
        if (w.st) { const p = spieler(sim, pid)?.head; if (p) { const dx = p.x - w.x, dz = p.z - w.z, l = Math.hypot(dx, dz) || 1, q = Math.min(1, dt * 3.2); w.vx += (dx / l * S.speed - w.vx) * q; w.vz += (dz / l * S.speed - w.vz) * q; if (l < 2) w.t = 0; } }
        for (const e of sim.enemies) { if (!lebt(e) || Math.hypot(e.x - w.x, e.z - w.z) > r + e.def.radius + 0.25 || e.y - w.y > r * 2.2) continue; if ((w.zuletzt.get(e.id) || -9) > sim.time - 0.55) continue; w.zuletzt.set(e.id, sim.time); sim.damage(e, S.dmg * (w.st ? 1.35 : 1), pid, k.c, { ...k.o1, dot: { dps: 5, t: 2.5 } }); stoss(e, w.x - w.vx, w.z - w.vz, 6, w.st ? 0.8 : 0.35); bild(sim, S.id, 'impact', e.x, e.y + e.def.hc, e.z, { r: r2(r) }); }
        sim.hitChests(w.x, w.z, r * 0.6, pid); w.spur -= dt; if (w.spur <= 0) { w.spur = 0.42; sim.addZone('glutspur', w.x, w.z, 0.9 * (w.st ? 1.5 : 1), 2.2, { edps: S.dmg * 0.35, by: pid, cid: k.cid, el: 'feuer' }); }
      },
      ende(w) { if (S.kehrt && !w.st) { w.st = 1; w.t = S.dur * 1.25; w.zuletzt.clear(); w.vx *= -1; w.vz *= -1; bild(sim, S.id, 'prall', w.x, w.y + 1.4, w.z, { r: 2 }); return true; } bild(sim, S.id, 'ende', w.x, w.y + 1, w.z, { r: w.st ? 1.7 : 1 }); kreis(sim, w.x, w.z, w.st ? 3.2 : 2.2, S.dmg * 0.8, pid, k.c, k.o1); } });
  },
  vulkan(sim, pid, S, k) {
    const [x, z] = sim.aimPoint(...k.o, ...k.d, S.range, 0.25), y = sim.H(x, z);
    wesen(sim, S.id, { x, z, y, rot: sim.rng() * TAU, t: S.dur + 0.5, tick: 0.55, by: pid,
      schritt(w, dt) {
        w.tick -= dt; if (w.age < 0.6 && !w.auf) { w.auf = true; for (const e of kreis(sim, x, z, S.radius, S.dmg * 1.2, pid, k.c, k.o1)) stoss(e, x, z, 7, 1.1); }
        if (w.tick > 0 || w.t < 0.35) return; w.tick = S.iv;
        const L = naechste(sim, x, z, 10, 5), e = L.length && sim.rng() < 0.8 ? L[Math.floor(sim.rng() * L.length)] : null, a = sim.rng() * TAU, q = 2.5 + sim.rng() * 5, tx = e ? e.x + (sim.rng() - 0.5) * 1.2 : x + Math.sin(a) * q, tz = e ? e.z + (sim.rng() - 0.5) * 1.2 : z + Math.cos(a) * q, T = 0.95;
        bild(sim, S.id, 'bombe', x, y + 2.6, z, { b: [r2(tx), r2(sim.H(tx, tz)), r2(tz)], d: T, r: S.radius });
        sim.later(T, () => { for (const e of kreis(sim, tx, tz, S.radius, S.dmg, pid, k.c, { ...k.o1, dot: { dps: 4, t: 3 } }, { abfall: 0.35 })) if (!zaeh(e)) e.hub = Math.max(e.hub || 0, 0.3); });
      },
      ende() { bild(sim, S.id, S.ausbruch ? 'ausbruch' : 'ende', x, y, z, { r: S.ausbruch ? 6.5 : 2 }); if (S.ausbruch) for (const e of kreis(sim, x, z, 6.5, S.dmg * 3.2, pid, k.c, { ...k.o1, dot: { dps: 8, t: 4 } }, { abfall: 0.4 })) stoss(e, x, z, 11, 1.6); } });
  },
  flammenfuchs(sim, pid, S, k) {
    for (let i = 0; i < (S.count || 1); i++) {
      const s = i ? -1 : 1, x = k.o[0] + k.flach[0] * 1.6 - k.flach[1] * s * 0.9, z = k.o[2] + k.flach[1] * 1.6 + k.flach[0] * s * 0.9;
      wesen(sim, S.id, { x, z, y: sim.H(x, z), rot: Math.atan2(k.flach[0], k.flach[1]), t: S.dur, by: pid, beiss: 0.2 + i * 0.2, ziel: null, seite: s,
        schritt(w, dt) {
          w.beiss -= dt; if (w.sprung > 0) w.sprung -= dt; const he = spieler(sim, pid)?.head; if (!lebt(w.ziel)) { const vorher = w.ziel; w.ziel = naechste(sim, w.x, w.z, 22, 2)[i] || naechste(sim, w.x, w.z, 22, 1)[0] || null; if (vorher && S.laenger) { w.t = Math.min(w.t + S.laenger, S.dur + 6); } }
          let tx, tz, halt; if (w.ziel) { tx = w.ziel.x; tz = w.ziel.z; halt = w.ziel.def.radius + 0.75; } else if (he) { tx = he.x - Math.cos(sim.time) * 2 * s; tz = he.z - Math.sin(sim.time) * 2 * s; halt = 0.6; } else return;
          const dx = tx - w.x, dz = tz - w.z, l = Math.hypot(dx, dz) || 0.01, want = Math.atan2(dx, dz); let df = ((want - w.rot + Math.PI) % TAU + TAU) % TAU - Math.PI; w.rot += df * Math.min(1, dt * 9);
          const lauf = l > halt; if (lauf) { const sp = S.speed * (w.ziel ? 1 : 0.55) * dt, q = Math.min(sp, l - halt + 0.05); w.x += Math.sin(w.rot) * q; w.z += Math.cos(w.rot) * q; const pos = { x: w.x, z: w.z }; sim.col.resolve(pos, 0.3); w.x = pos.x; w.z = pos.z; } w.y = sim.H(w.x, w.z);
          w.st = w.sprung > 0 ? 2 : lauf ? 1 : 0;
          if (w.ziel && l < halt + 0.9 && w.beiss <= 0) { w.beiss = S.iv; w.sprung = 0.3; const e = w.ziel; sim.damage(e, S.dmg, pid, k.c, { ...k.o1, dot: S.dot }); bild(sim, S.id, 'impact', e.x, e.y + e.def.hc, e.z, { a: r2(w.rot) }); }
        },
        ende(w) { bild(sim, S.id, 'ende', w.x, w.y + 0.6, w.z); } });
    }
  },
  zuendrune(sim, pid, S, k) {
    const e = sim.findTarget(...k.o, ...k.d, 0.3, S.range); let x, z, y; if (e) { x = e.x; z = e.z; y = e.y + e.def.hc; } else { [x, z] = sim.aimPoint(...k.o, ...k.d, S.range); y = sim.H(x, z) + 0.15; }
    const hafte = (e, x, y, z, von, tiefe, zeit) => { bild(sim, S.id, 'wurf', von[0], von[1], von[2], { b: [r2(x), r2(y), r2(z)], d: 0.22 }); wesen(sim, S.id, { x, y, z, t: zeit, by: pid, ziel: e, v: Math.round(zeit * 100),
      schritt(w) { if (lebt(w.ziel)) { w.x = w.ziel.x; w.z = w.ziel.z; w.y = w.ziel.y + w.ziel.def.hc; } else if (w.ziel && w.t > 0.25) w.t = 0.25; },
      ende(w) {
        bild(sim, S.id, 'impact', w.x, w.y, w.z, { r: S.radius }); const hit = []; for (const q of [...sim.enemies]) if (lebt(q) && Math.hypot(q.x - w.x, q.z - w.z) < S.radius + q.def.radius) { sim.damage(q, S.dmg * (tiefe ? 0.45 : 1) * (q === w.ziel ? 1.15 : 0.8), pid, k.c, { ...k.o1, dot: { dps: 5, t: 3 } }); hit.push(q); } sim.hitChests(w.x, w.z, S.radius, pid);
        if (S.kette && tiefe < 2) { let n = 0; for (const q of naechste(sim, w.x, w.z, 9, S.kette + 1)) { if (n >= S.kette || q === w.ziel) continue; n++; hafte(q, q.x, q.y + q.def.hc, q.z, [w.x, w.y, w.z], tiefe + 2, 0.8 + n * 0.18); } }
      } }); };
    hafte(e, x, y, z, k.o, 0, S.delay);
  },
  // ---------------- Eis
  frostsphaere(sim, pid, S, k) {
    const [fx, fz] = k.flach; let a = 0, n = 0;
    wesen(sim, S.id, { x: k.o[0] + fx * 0.6, z: k.o[2] + fz * 0.6, y: k.o[1], vx: fx * S.speed, vz: fz * S.speed, t: S.dur, tick: 0.2, by: pid,
      schritt(w, dt) {
        const hy = sim.H(w.x, w.z) + 1.35; if (rolle(sim, w, dt, 0.35, false)) bild(sim, S.id, 'prall', w.x, w.y, w.z); w.y += (hy - w.y) * Math.min(1, dt * 4);
        w.tick -= dt; while (w.tick <= 0) { w.tick += S.iv; a += 2.399963; n++; const arme = 2; for (let j = 0; j < arme; j++) { const e = n % 2 === 0 && !j ? naechste(sim, w.x, w.z, 13, 1)[0] : null, b = a + j * Math.PI, dx = e ? e.x - w.x : Math.sin(b), dy = e ? e.y + e.def.hc - w.y : -0.05, dz = e ? e.z - w.z : Math.cos(b), l = Math.hypot(dx, dy, dz) || 1; sim.shoot('eis', w.x, w.y, w.z, dx / l * 17, dy / l * 17, dz / l * 17, { owner: pid, dmg: S.dmg, c: k.c, el: 'eis', slow: S.slow, life: 0.85, cast: k.cid }); } }
      },
      ende(w) { bild(sim, S.id, S.platzt ? 'platzt' : 'ende', w.x, w.y, w.z, { r: S.platzt ? 5.5 : 1.5 }); if (S.platzt) for (const e of kreis(sim, w.x, w.z, 5.5, S.dmg * 6.5, pid, k.c, { ...k.o1, slow: 3, stun: 1.2 }, { abfall: 0.3 })) stoss(e, w.x, w.z, 5); } });
  },
  lawine(sim, pid, S, k) {
    const [fx, fz] = k.flach, x = k.o[0] + fx * 1.4, z = k.o[2] + fz * 1.4, hit = new Set(), mit = new Set();
    wesen(sim, S.id, { x, z, y: sim.H(x, z), rot: Math.atan2(fx, fz), t: S.range / S.speed, by: pid, feld: 0,
      schritt(w, dt) {
        const nx = w.x + fx * S.speed * dt, nz = w.z + fz * S.speed * dt; if (sim.col.pointHit(nx, nz, 0.4) || sim.geh && !sim.geh(nx, nz)) { w.t = Math.min(w.t, 0.05); } else { w.x = nx; w.z = nz; w.y = sim.H(nx, nz); }
        const breit = Math.min(1, 0.45 + w.age * 0.9) * S.hl;
        for (const e of sim.enemies) { if (!lebt(e) || e.y - sim.H(e.x, e.z) > 2.6) continue; const dx = e.x - w.x, dz = e.z - w.z, vor = dx * fx + dz * fz, quer = Math.abs(-dx * fz + dz * fx); if (vor < -1.3 || vor > 1.1 + e.def.radius || quer > breit + e.def.radius) continue; if (!hit.has(e.id)) { hit.add(e.id); sim.damage(e, S.dmg, pid, k.c, { ...k.o1, slow: S.slow }); if (!zaeh(e)) mit.add(e); } if (mit.has(e) && lebt(e)) { e.kx = fx * S.speed; e.kz = fz * S.speed; e.stunT = Math.max(e.stunT, 0.35); e.hub = Math.max(e.hub || 0, 0.25); } }
        for (const p of sim.projectiles) if (!p.owner && !p.dead) { const dx = p.x - w.x, dz = p.z - w.z, vor = dx * fx + dz * fz; if (Math.abs(vor) < 1 && Math.abs(-dx * fz + dz * fx) < breit && p.y - w.y < 2.4) p.dead = true; }
        sim.hitChests(w.x, w.z, breit * 0.8, pid);
        w.feld -= dt; if (S.eisfeld && w.feld <= 0) { w.feld = 0.5; sim.addZone('eisspur', w.x, w.z, breit * 0.9, 5, { edps: S.dmg * 0.13, by: pid, cid: k.cid, el: 'eis', slow: 1 }); }
      },
      ende(w) { bild(sim, S.id, 'ende', w.x, w.y, w.z, { a: r2(w.rot), r: S.hl }); for (const e of kreis(sim, w.x + fx, w.z + fz, S.hl * 0.9, S.dmg * 0.5, pid, k.c, { ...k.o1, slow: S.slow })) stoss(e, w.x - fx * 3, w.z - fz * 3, 5, 0.5); } });
  },
  eissarg(sim, pid, S, k) {
    const sarg = (e, dauer, dmg, tiefe) => { if (zaeh(e)) e.slowT = Math.max(e.slowT, dauer); else { e.stunT = Math.max(e.stunT, dauer); e.kx = e.kz = 0; }
      wesen(sim, S.id, { x: e.x, y: sim.H(e.x, e.z), z: e.z, rot: e.rot, t: dauer, by: pid, ziel: e, v: Math.round((e.def.radius + e.def.hc) * 20),
        schritt(w) { if (!lebt(e)) { w.t = Math.min(w.t, 0.02); return; } w.x = e.x; w.z = e.z; w.y = e.y; },
        ende(w) { bild(sim, S.id, 'impact', w.x, w.y, w.z, { r: r2(e.def.radius + e.def.hc) }); if (lebt(e)) sim.damage(e, dmg, pid, k.c, { ...k.o1, slow: 2 }); for (const q of kreis(sim, w.x, w.z, 3.4, dmg * 0.45, pid, k.c, { ...k.o1, slow: 2 }, { nur: q => q !== e })) if (S.splitter && !tiefe && feind(q)) sarg(q, S.dur * 0.7, dmg * 0.6, 1); if (S.splitter && !tiefe) for (const q of naechste(sim, w.x, w.z, 7, 6)) if (q !== e && !(q.stunT > 1)) sarg(q, S.dur * 0.7, dmg * 0.6, 1); } }); };
    const e = sim.findTarget(...k.o, ...k.d, 0.35, S.range); if (!e) { const [x, z] = sim.aimPoint(...k.o, ...k.d, Math.min(14, S.range)); bild(sim, S.id, 'impact', x, sim.H(x, z), z, { r: 1.4 }); kreis(sim, x, z, 2.4, S.dmg * 0.5, pid, k.c, { ...k.o1, slow: 2 }); return; }
    bild(sim, S.id, 'wurf', ...k.o, { b: [r2(e.x), r2(e.y + e.def.hc), r2(e.z)], d: 0.18 }); sim.damage(e, S.dmg * 0.2, pid, k.c, { ...k.o1, slow: 1 }); if (lebt(e)) sarg(e, S.dur, S.dmg, 0);
  },
  kristallkranz(sim, pid, S, k) {
    const kris = Array.from({ length: S.count }, () => ({ da: true, zu: 0 })), zuletzt = new Map(), W = 2.6;
    const ort = (w, i) => { const a = w.age * W + i / S.count * TAU; return [w.x + Math.sin(a) * S.radius, w.z + Math.cos(a) * S.radius]; };
    ersetze(sim, S.id, pid); wesen(sim, S.id, { x: k.o[0], z: k.o[2], y: k.o[1], t: S.dur, by: pid, v: (1 << S.count) - 1,
      schritt(w) {
        const p = spieler(sim, pid); if (!p?.alive) { w.t = 0; return; } w.x = p.head.x; w.z = p.head.z; w.y = p.head.y - 0.45; let v = 0;
        kris.forEach((q, i) => { if (!q.da) { if (sim.time > q.zu) q.da = true; else return; } v |= 1 << i; const [x, z] = ort(w, i);
          for (const pr of sim.projectiles) if (!pr.owner && !pr.dead && Math.hypot(pr.x - x, pr.z - z) < 1.05 && Math.abs(pr.y - w.y) < 1.3) { pr.dead = true; q.da = false; q.zu = sim.time + 3; bild(sim, S.id, 'block', x, w.y, z); return; }
          for (const e of sim.enemies) { if (!lebt(e) || Math.hypot(e.x - x, e.z - z) > e.def.radius + 0.55 || Math.abs(e.y + e.def.hc - w.y) > 2 + e.def.hc) continue; const key = e.id; if ((zuletzt.get(key) || -9) > sim.time - 0.4) continue; zuletzt.set(key, sim.time); sim.damage(e, S.dmg, pid, k.c, { ...k.o1, slow: S.slow }); stoss(e, w.x, w.z, 3.5); bild(sim, S.id, 'impact', x, w.y, z); } }); w.v = v;
      },
      ende(w) { if (!S.salve) return; const L = naechste(sim, w.x, w.z, 24, S.count); kris.forEach((q, i) => { if (!q.da) return; const [x, z] = ort(w, i), e = L[i % (L.length || 1)], dx = e ? e.x - x : x - w.x, dy = e ? e.y + e.def.hc - w.y : 0, dz = e ? e.z - z : z - w.z, l = Math.hypot(dx, dy, dz) || 1; sim.shoot('kristall', x, w.y, z, dx / l * 26, dy / l * 26, dz / l * 26, { owner: pid, dmg: S.dmg * 3.2, c: k.c, el: 'eis', homing: 6, slow: 2.5, life: 1.8, cast: k.cid }); }); } });
  },
  // ---------------- Sturm
  wirbelsturm(sim, pid, S, k) {
    const [fx, fz] = k.flach; let bl = 0.6;
    wesen(sim, S.id, { x: k.o[0] + fx * 2.4, z: k.o[2] + fz * 2.4, y: 0, vx: fx * S.speed, vz: fz * S.speed, t: S.dur, by: pid,
      schritt(w, dt) {
        const e0 = naechste(sim, w.x, w.z, 14, 1)[0]; if (e0) { const dx = e0.x - w.x, dz = e0.z - w.z, l = Math.hypot(dx, dz) || 1, q = Math.min(1, dt * 1.6), sp = l < 1 ? 0.6 : S.speed; w.vx += (dx / l * sp - w.vx) * q; w.vz += (dz / l * sp - w.vz) * q; } rolle(sim, w, dt, 0.5); w.tick -= dt; const tick = w.tick <= 0; if (tick) w.tick = S.iv;
        for (const e of [...sim.enemies]) { if (!lebt(e)) continue; const dx = w.x - e.x, dz = w.z - e.z, l = Math.hypot(dx, dz) || 0.01; if (l > S.radius + e.def.radius) continue; if (!zaeh(e)) { const n = 1 - l / (S.radius + 1), zug = 3.4 + n * 3, dreh = 5.5; e.kx = dx / l * zug * (l > 0.8 ? 1 : -0.3) - dz / l * dreh * n; e.kz = dz / l * zug * (l > 0.8 ? 1 : -0.3) + dx / l * dreh * n; if (l < S.radius * 0.6) { e.hub = Math.min(2.6, (e.hub || 0) + dt * 9); e.stunT = Math.max(e.stunT, 0.3); e.rot += dt * 9; } } if (tick) sim.damage(e, S.dmg * (l < S.radius * 0.6 ? 1.5 : 1), pid, k.c, k.o1); }
        geschosseWeg(sim, w.x, w.z, S.radius * 0.7); if (tick) sim.hitChests(w.x, w.z, 1.4, pid);
        if (S.blitze) { bl -= dt; if (bl <= 0) { bl = 0.55; const e = naechste(sim, w.x, w.z, 12, 6).sort(() => sim.rng() - 0.5)[0]; if (e) { bild(sim, S.id, 'blitz', w.x, w.y + 3.4, w.z, { b: [r2(e.x), r2(e.y + e.def.hc), r2(e.z)] }); sim.damage(e, S.dmg * 3, pid, k.c, { ...k.o1, stun: 0.5 }); } } }
      },
      ende(w) { bild(sim, S.id, 'ende', w.x, w.y, w.z, { r: S.radius }); for (const e of kreis(sim, w.x, w.z, S.radius, S.dmg * 2, pid, k.c, k.o1)) stoss(e, w.x, w.z, 9, 1.2); } });
  },
  donnerspeer(sim, pid, S, k) {
    const e = sim.findTarget(...k.o, ...k.d, 0.16, S.range); let x, y, z; if (e) { x = e.x; z = e.z; y = e.y + e.def.hc * 1.1; } else { [x, z] = sim.aimPoint(...k.o, ...k.d, S.range); y = sim.H(x, z) + 0.2; }
    const T = Math.max(0.12, Math.hypot(x - k.o[0], y - k.o[1], z - k.o[2]) / S.speed), a = Math.atan2(x - k.o[0], z - k.o[2]); bild(sim, S.id, 'wurf', ...k.o, { b: [r2(x), r2(y), r2(z)], d: r2(T) });
    sim.later(T, () => { if (lebt(e)) { x = e.x; z = e.z; y = e.y + e.def.hc; sim.damage(e, S.dmg, pid, k.c, { ...k.o1, stun: 0.6 }); } bild(sim, S.id, 'impact', x, y, z, { r: 1.2 }); let n = 0;
      wesen(sim, S.id, { x, y: e ? y : sim.H(x, z), z, rot: a, t: 0.5 + S.zahl * 0.34, tick: 0.42, by: pid, ziel: e,
        schritt(w, dt) { if (lebt(e)) { w.x = e.x; w.z = e.z; w.y = e.y + e.def.hc; } w.tick -= dt; if (w.tick > 0 || n >= S.zahl) return; w.tick = 0.34; n++; w.v = n; const st = S.zahl > 3 ? 1 + n * 0.12 : 1; bild(sim, S.id, 'donner', w.x, sim.H(w.x, w.z), w.z, { r: S.radius, n }); kreis(sim, w.x, w.z, S.radius, S.dmg * 0.55 * st, pid, k.c, { ...k.o1, stun: 0.25 }, { abfall: 0.4 }); },
        ende(w) { bild(sim, S.id, 'ende', w.x, w.y, w.z); } }); });
  },
  sturmschritt(sim, pid, S, k, msg) {
    const to = msg.to || [k.o[0], k.o[2]], ax = k.o[0], az = k.o[2], dx = to[0] - ax, dz = to[1] - az, l = Math.hypot(dx, dz) || 0.01, ux = dx / l, uz = dz / l; let tot = 0; if (l > S.range + 3) return;
    bild(sim, S.id, 'area', ax, sim.H(ax, az), az, { b: [r2(to[0]), r2(sim.H(to[0], to[1])), r2(to[1])], pid });
    for (const e of [...sim.enemies]) { if (!lebt(e)) continue; const q = Math.max(0, Math.min(l, (e.x - ax) * ux + (e.z - az) * uz)), d = Math.hypot(e.x - ax - ux * q, e.z - az - uz * q); if (d > S.radius + e.def.radius) continue; sim.damage(e, S.dmg, pid, k.c, { ...k.o1, stun: 0.6 }); bild(sim, S.id, 'impact', e.x, e.y + e.def.hc, e.z); if (!lebt(e) && feind0(e)) tot++; }
    for (let q = 0; q <= l; q += 1.5) sim.hitChests(ax + ux * q, az + uz * q, 1, pid); if (tot && S.neuladen) sim.io.sendTo(pid, { t: 'laden', s: S.id });
  },
  gewitterwolke(sim, pid, S, k) {
    ersetze(sim, S.id, pid); wesen(sim, S.id, { x: k.o[0], z: k.o[2], y: k.o[1] + 2, t: S.dur, tick: 0.5, by: pid,
      schritt(w, dt) {
        const p = spieler(sim, pid); if (!p?.alive) { w.t = 0; return; } w.x = p.head.x; w.z = p.head.z; w.y = p.head.y + 1.9; w.tick -= dt; if (w.tick > 0) return; const L = naechste(sim, w.x, w.z, S.range, 1); if (!L.length) { w.tick = 0.15; return; } w.tick = S.iv; w.v = (w.v + 1) % 200;
        const e = L[0], pts = [[r2(e.x), r2(e.y + e.def.hc), r2(e.z)]], hit = new Set([e.id]); sim.damage(e, S.dmg, pid, k.c, { ...k.o1, stun: 0.2 }); let cur = e; for (let i = 0; i < (S.springt || 0); i++) { const n = naechste(sim, cur.x, cur.z, 7, 1, hit)[0]; if (!n) break; hit.add(n.id); pts.push([r2(n.x), r2(n.y + n.def.hc), r2(n.z)]); sim.damage(n, S.dmg * 0.75, pid, k.c, k.o1); cur = n; } bild(sim, S.id, 'blitz', w.x, w.y, w.z, { pts, pid });
      } });
  },
  // ---------------- Natur
  baumhueter(sim, pid, S, k) {
    ersetze(sim, S.id, pid); const [fx, fz] = k.flach, pos = { x: k.o[0] + fx * 3, z: k.o[2] + fz * 3 }; sim.col.resolve(pos, 0.9); bild(sim, S.id, 'aufgang', pos.x, sim.H(pos.x, pos.z), pos.z); const koeder = { id: null, alive: true, koeder: true, head: { x: pos.x, y: sim.H(pos.x, pos.z) + 1.6, z: pos.z } };
    wesen(sim, S.id, { x: pos.x, z: pos.z, y: sim.H(pos.x, pos.z), rot: Math.atan2(fx, fz), t: S.dur, by: pid, st: 0, zeit: 1.1, n: 0,
      schritt(w, dt) {
        w.zeit -= dt; koeder.head.x = w.x; koeder.head.z = w.z; koeder.alive = w.t > 0.3;
        for (const e of sim.enemies) if (feind(e) && !zaeh(e) && e.st >= 1 && e.st <= 4 && Math.hypot(e.x - w.x, e.z - w.z) < 7) { e.target = koeder; e.tgtT = 1; }
        for (const e of sim.enemies) if (lebt(e) && !e.fly && !zaeh(e)) { const dx = e.x - w.x, dz = e.z - w.z, l = Math.hypot(dx, dz) || 1, m = e.def.radius + 0.8; if (l < m) { e.x += dx / l * (m - l); e.z += dz / l * (m - l); } }
        if (w.st === 0) { if (w.zeit <= 0) w.st = 1; return; }
        if (w.st === 2 || w.st === 3) { if (!w.schlug && w.zeit <= 0.45) { w.schlug = true; const st = w.st === 3, r = st ? S.radius * 1.7 : S.radius, x = w.x + Math.sin(w.rot) * (st ? 0 : 1.7), z = w.z + Math.cos(w.rot) * (st ? 0 : 1.7); bild(sim, S.id, st ? 'stampf' : 'impact', x, sim.H(x, z), z, { r: r2(r) }); for (const e of kreis(sim, x, z, r, S.dmg * (st ? 1.3 : 1), pid, k.c, { ...k.o1, root: st && S.wurzeln ? 2.2 : 0 }, { abfall: 0.2 })) if (!(st && S.wurzeln)) stoss(e, w.x, w.z, 7, 0.6); else if (S.wurzeln) bild(sim, S.id, 'wurzel', e.x, sim.H(e.x, e.z), e.z, { d: 2.2 }); } if (w.zeit <= 0) { w.st = 1; w.schlug = false; } return; }
        const e = naechste(sim, w.x, w.z, 18, 1)[0], he = spieler(sim, pid)?.head, tx = e ? e.x : he?.x, tz = e ? e.z : he?.z; if (tx == null) return; const dx = tx - w.x, dz = tz - w.z, l = Math.hypot(dx, dz) || 0.01; let df = ((Math.atan2(dx, dz) - w.rot + Math.PI) % TAU + TAU) % TAU - Math.PI; w.rot += df * Math.min(1, dt * 4.5);
        const halt = e ? e.def.radius + 1.9 : 3.4; w.st = 1; w.v = 0; if (l > halt) { w.v = 1; w.x += Math.sin(w.rot) * S.speed * dt; w.z += Math.cos(w.rot) * S.speed * dt; const q = { x: w.x, z: w.z }; sim.col.resolve(q, 0.8); if (!sim.geh || sim.geh(q.x, q.z)) { w.x = q.x; w.z = q.z; } w.y = sim.H(w.x, w.z); } else if (e) { w.n++; w.st = w.n % 3 === 0 ? 3 : 2; w.zeit = w.st === 3 ? 1.15 : 0.95; w.schlug = false; }
      },
      ende(w) { koeder.alive = false; bild(sim, S.id, 'ende', w.x, w.y, w.z); } });
  },
  pilzring(sim, pid, S, k) {
    const [x, z] = sim.aimPoint(...k.o, ...k.d, S.range, 0.25), zuletzt = new Map(); for (const e of kreis(sim, x, z, S.radius, S.dmg, pid, k.c, { ...k.o1, dot: S.dot })) stoss(e, x, z, 4, 0.6);
    wesen(sim, S.id, { x, z, y: sim.H(x, z), rot: sim.rng() * TAU, t: S.dur, by: pid, v: 0,
      schritt(w, dt) {
        for (const e of [...sim.enemies]) { if (!lebt(e) || e.fly) continue; const dx = e.x - x, dz = e.z - z, l = Math.hypot(dx, dz) || 0.01; if (Math.abs(l - S.radius) > 0.75 + e.def.radius || (zuletzt.get(e.id) || -9) > sim.time - 0.9) continue; const a = Math.atan2(dx, dz), i = Math.round((a - w.rot) / TAU * S.count), wi = w.rot + i / S.count * TAU, mx = x + Math.sin(wi) * S.radius, mz = z + Math.cos(wi) * S.radius; zuletzt.set(e.id, sim.time); sim.damage(e, S.dmg, pid, k.c, { ...k.o1, dot: S.dot }); stoss(e, 2 * e.x - mx, 2 * e.z - mz, -10, 2.2); w.v = ((i % S.count) + S.count) % S.count + (w.v >= 100 ? 0 : 100); bild(sim, S.id, 'impact', mx, sim.H(mx, mz) + 1, mz); }
        w.tick -= dt; if (w.tick > 0) return; w.tick = 0.5; for (const e of sim.enemies) if (lebt(e) && Math.hypot(e.x - x, e.z - z) < S.radius) sim.damage(e, S.dmg * 0.3, pid, k.c, { ...k.o1, dot: S.dot, slow: 0.8 }); if (S.sporen) for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < S.radius + 3) sim.io.sendTo(p.id, { t: 'heal', a: S.sporen / 2, quiet: 1 });
      },
      ende() { bild(sim, S.id, 'ende', x, sim.H(x, z), z, { r: S.radius }); kreis(sim, x, z, S.radius + 1, S.dmg * 1.5, pid, k.c, { ...k.o1, dot: S.dot }); } });
  },
  felsdornen(sim, pid, S, k) {
    const a0 = Math.atan2(k.flach[0], k.flach[1]), n = S.reihen || 1; for (let j = 0; j < n; j++) {
      const a = a0 + (j - (n - 1) / 2) * 0.42, fx = Math.sin(a), fz = Math.cos(a), hit = new Set(), P = []; for (let q = 2; q <= S.range; q += 1.35) { const x = k.o[0] + fx * q, z = k.o[2] + fz * q; if (sim.col.pointHit(x, z, 0.1) || sim.geh && !sim.geh(x, z)) break; P.push([r2(x), r2(z)]); } if (!P.length) continue;
      bild(sim, S.id, 'area', k.o[0], sim.H(k.o[0], k.o[2]), k.o[2], { pts: P, a: r2(a), n: j });
      P.forEach(([x, z], i) => sim.later(0.08 + i * 0.045, () => { const r = S.radius * (0.8 + 0.5 * i / P.length); for (const e of kreis(sim, x, z, r, 0, pid, k.c)) { if (hit.has(e.id) || !lebt(e) || e.fly > 1.5) continue; hit.add(e.id); sim.damage(e, S.dmg, pid, k.c, { ...k.o1, stun: S.stun }); if (!zaeh(e)) e.hub = Math.max(e.hub || 0, 1.3); } })); }
  },
  steinfaust(sim, pid, S, k) {
    const [x, z] = sim.aimPoint(...k.o, ...k.d, S.range, 0.3), y = sim.H(x, z), a = Math.atan2(k.flach[0], k.flach[1]); bild(sim, S.id, 'area', x, y, z, { r: S.radius, d: S.delay, a: r2(a) });
    sim.later(S.delay, () => { bild(sim, S.id, 'impact', x, y, z, { r: S.radius, a: r2(a) }); for (const e of kreis(sim, x, z, S.radius, S.dmg, pid, k.c, { ...k.o1, stun: S.stun }, { abfall: 0.25 })) if (!zaeh(e)) { e.hub = 3.2; stoss(e, x, z, 3); } });
    if (S.doppelt) sim.later(S.delay + 0.75, () => { bild(sim, S.id, 'zweite', x, y, z, { r: S.radius * 1.35, a: r2(a) }); sim.later(0.4, () => { for (const e of kreis(sim, x, z, S.radius * 1.35, S.dmg * 1.1, pid, k.c, { ...k.o1, stun: S.stun }, { abfall: 0.3, hoch: 8 })) { e.hub = 0; stoss(e, x, z, 6); } }); });
  },
  // ---------------- Schatten
  seelenkette(sim, pid, S, k) {
    const e = sim.findTarget(...k.o, ...k.d, 0.4, S.range); if (!e) { bild(sim, S.id, 'daneben', k.o[0] + k.d[0] * 5, k.o[1] + k.d[1] * 5, k.o[2] + k.d[2] * 5); return; }
    const L = [e, ...naechste(sim, e.x, e.z, S.radius, S.count).filter(q => q !== e)].slice(0, S.count); L.forEach((q, i) => { bild(sim, S.id, 'wurf', i ? L[0].x : k.o[0], i ? L[0].y + L[0].def.hc : k.o[1], i ? L[0].z : k.o[2], { b: [r2(q.x), r2(q.y + q.def.hc), r2(q.z)], d: 0.2 + i * 0.03 }); sim.damage(q, S.dmg, pid, k.c, { ...k.o1, slow: 1.5 }); });
    const w = wesen(sim, S.id, { x: e.x, z: e.z, y: e.y + e.def.hc, t: S.dur, by: pid, ziele: L.filter(lebt), teilen: S.teilen,
      schritt(w) { w.ziele = w.ziele.filter(q => lebt(q)); if (!w.ziele.length) { w.t = 0; return; } let x = 0, y = 0, z = 0; for (const q of w.ziele) { x += q.x; y += q.y + q.def.hc; z += q.z; } const n = w.ziele.length; w.x = x / n; w.y = y / n + 0.3; w.z = z / n; w.ids = w.ziele.map(q => q.id); for (const q of w.ziele) if (!zaeh(q)) { const dx = w.x - q.x, dz = w.z - q.z, l = Math.hypot(dx, dz); if (l > 5) { q.kx = dx / l * 4; q.kz = dz / l * 4; } } },
      ende(w) { for (const q of w.ziele) if (q.kette === w) q.kette = null; bild(sim, S.id, 'ende', w.x, w.y, w.z); } }); w.ids = w.ziele.map(q => q.id); for (const q of w.ziele) q.kette = w;
  },
  rabenschwarm(sim, pid, S, k) {
    const e = sim.findTarget(...k.o, ...k.d, 0.35, S.range); let zx, zz; if (e) { zx = e.x; zz = e.z; } else [zx, zz] = sim.aimPoint(...k.o, ...k.d, Math.min(16, S.range));
    wesen(sim, S.id, { x: k.o[0], y: k.o[1], z: k.o[2], t: S.dur + 0.5, by: pid, ziel: e, v: 6, tick: 0.5,
      schritt(w, dt) {
        if (!lebt(w.ziel)) { if (w.ziel && S.waechst) { w.v = Math.min(16, w.v + 2); w.t = Math.min(w.t + 1.6, S.dur + 4); } w.ziel = naechste(sim, w.x, w.z, 16, 1)[0] || null; }
        if (w.ziel) { zx = w.ziel.x; zz = w.ziel.z; } const hy = w.ziel ? w.ziel.y + w.ziel.def.hc + 0.4 : sim.H(zx, zz) + 1.8, q = Math.min(1, dt * 4.5); w.x += (zx - w.x) * q; w.z += (zz - w.z) * q; w.y += (hy - w.y) * q; w.tick -= dt; if (w.tick > 0) return; w.tick = S.iv; const r = S.radius * (1 + (w.v - 6) * 0.05), f = 1 + (w.v - 6) * 0.12; for (const q of kreis(sim, w.x, w.z, r, S.dmg * f, pid, k.c, { ...k.o1, slow: 0.6 }, { truhen: false })) if (!zaeh(q) && sim.rng() < 0.25) q.stunT = Math.max(q.stunT, 0.3);
      },
      ende(w) { bild(sim, S.id, 'ende', w.x, w.y, w.z); } });
  },
  schreckgespenst(sim, pid, S, k) {
    const [fx, fz] = k.flach, x = k.o[0] + fx * 2.6, z = k.o[2] + fz * 2.6; bild(sim, S.id, 'area', x, sim.H(x, z), z, { a: r2(Math.atan2(fx, fz)), r: S.range });
    sim.later(0.35, () => { for (const e of [...sim.enemies]) { if (!feind(e)) continue; const dx = e.x - k.o[0], dz = e.z - k.o[2], l = Math.hypot(dx, dz) || 0.01; if (l > S.range + e.def.radius || l > 1.5 && (dx * fx + dz * fz) / l < Math.cos(S.angle)) continue; sim.damage(e, S.dmg, pid, k.c, k.o1); if (!lebt(e)) continue; furcht(sim, e, S.dur, k.o[0], k.o[2]); if (S.wehrlos) { e.wehrlosT = sim.time + S.dur; e.wehrlosK = zaeh(e) ? 1.2 : S.wehrlos; } bild(sim, S.id, 'impact', e.x, e.y + e.def.hc * 2 + 0.4, e.z); } for (const p of sim.projectiles) if (!p.owner && Math.hypot(p.x - k.o[0], p.z - k.o[2]) < S.range * 0.8) p.dead = true; for (const c of sim.allChests()) { const dx = c.x - k.o[0], dz = c.z - k.o[2], l = Math.hypot(dx, dz) || 1; if (l < S.range && (dx * fx + dz * fz) / l > Math.cos(S.angle)) sim.openChest(c, null, pid); } });
  },
  blutpakt(sim, pid, S, k) {
    ersetze(sim, S.id, pid); sim.io.sendTo(pid, { t: 'opfer', a: S.opfer }); (sim.kraefte[pid] ||= {}).blut = { k: 1 + S.staerke, bis: sim.time + S.dur, labsal: S.labsal || 0 };
    wesen(sim, S.id, { x: k.o[0], y: k.o[1], z: k.o[2], t: S.dur, by: pid, schritt(w) { const p = spieler(sim, pid); if (!p?.alive) { w.t = 0; return; } w.x = p.head.x; w.y = p.head.y; w.z = p.head.z; }, ende() { const q = sim.kraefte[pid]; if (q?.blut) q.blut = null; } });
  },
  sensenwirbel(sim, pid, S, k) {
    const T = 0.85, hit = new Set(); let runde = 0, rest = S.runden, a0 = Math.atan2(k.flach[0], k.flach[1]); ersetze(sim, S.id, pid);
    wesen(sim, S.id, { x: k.o[0], y: k.o[1], z: k.o[2], rot: a0, t: S.runden * T, by: pid,
      schritt(w, dt) {
        const p = spieler(sim, pid); if (!p?.alive) { w.t = 0; return; } w.x = p.head.x; w.z = p.head.z; w.y = p.head.y - 0.5; const vor = w.rot, dreh = dt * TAU / T; w.rot += dreh; if (Math.floor((w.rot - a0) / TAU) !== runde) { runde++; hit.clear(); w.v = runde; }
        for (const e of [...sim.enemies]) { if (!lebt(e) || hit.has(e.id)) continue; const dx = e.x - w.x, dz = e.z - w.z, l = Math.hypot(dx, dz); if (l > S.radius + e.def.radius || e.y - sim.H(e.x, e.z) > 3.5) continue; let df = ((Math.atan2(dx, dz) - vor) % TAU + TAU) % TAU; if (df > dreh + 0.55) continue; hit.add(e.id); const richt = !zaeh(e) && feind(e) && e.hp < e.maxHp * 0.2; sim.damage(e, richt ? e.hp + 5 : S.dmg, pid, k.c, k.o1); bild(sim, S.id, richt ? 'gericht' : 'impact', e.x, e.y + e.def.hc, e.z); if (richt && S.mehr && rest < 7) { rest++; w.t += T; } }
        geschosseWeg(sim, w.x, w.z, S.radius * 0.7);
      },
      ende(w) { sim.hitChests(w.x, w.z, S.radius, pid); } });
  },
  // ---------------- Arkan
  spiegelbild(sim, pid, S, k) {
    ersetze(sim, S.id, pid); for (let i = 0; i < S.count; i++) { const s = i ? -1 : 1; wesen(sim, S.id, { x: k.o[0], y: k.o[1], z: k.o[2], t: S.dur, by: pid, seite: s, st: i, kraft: S.staerke, schritt(w, dt) { const p = spieler(sim, pid); if (!p?.alive) { w.t = 0; return; } const yaw = p.yaw ?? w.rot, tx = p.head.x + Math.cos(yaw) * 1.5 * s + Math.sin(yaw) * 2, tz = p.head.z - Math.sin(yaw) * 1.5 * s + Math.cos(yaw) * 2, q = Math.min(1, dt * 5); w.x += (tx - w.x) * q; w.z += (tz - w.z) * q; sim.col.resolve(w, 0.3); w.y = p.head.y; w.rot = yaw; } }); }   // vorn neben dem Spieler, im eigenen Blick
  },
  machtkreis(sim, pid, S, k) {
    const x = k.o[0], z = k.o[2]; for (const w of sim.wesen) if (w.s === S.id && w.by === pid) w.t = 0;
    wesen(sim, S.id, { x, z, y: sim.H(x, z), t: S.dur, by: pid, tick: 0, schritt(w, dt) { w.tick -= dt; const nun = w.tick <= 0; if (nun) w.tick = 0.5; for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < S.radius) { (sim.kraefte[p.id] ||= {}).kreis = { k: 1 + S.staerke, bis: sim.time + 0.25, bohrt: S.bohrt || 0 }; if (nun) sim.io.sendTo(p.id, { t: 'mana', a: 2, still: 1 }); } } });
  },
  prisma(sim, pid, S, k) {
    const [x, z] = sim.aimPoint(...k.o, ...k.d, S.range, 0.2), pos = { x, z }; sim.col.resolve(pos, 0.3); const kreuz = S.count > 6;
    wesen(sim, S.id, { x: pos.x, z: pos.z, y: sim.H(pos.x, pos.z), t: S.dur, by: pid, v: S.count, tick: 0.5,
      schritt(w, dt) {
        w.rot += dt * 1.15; w.tick -= dt; if (w.tick > 0 || w.t < 0.3) return; w.tick = S.iv; const n = kreuz ? S.count / 2 : S.count;
        for (const e of [...sim.enemies]) { if (!lebt(e)) continue; const dx = e.x - w.x, dz = e.z - w.z, l = Math.hypot(dx, dz); if (l > S.radius + e.def.radius) continue; const a = Math.atan2(dx, dz), halb = Math.atan2(e.def.radius + 0.35, Math.max(0.5, l)), nah = (dreh) => { const q = ((a - dreh) % (TAU / n) + TAU / n) % (TAU / n); return Math.min(q, TAU / n - q) < halb; }; if (nah(w.rot) || kreuz && nah(-w.rot * 1.2)) sim.damage(e, S.dmg, pid, k.c, k.o1); }
        for (let i = 0; i < n; i++) { const a = w.rot + i / n * TAU; for (const c of sim.allChests()) { const l = Math.hypot(c.x - w.x, c.z - w.z); if (l < S.radius && Math.hypot(c.x - w.x - Math.sin(a) * l, c.z - w.z - Math.cos(a) * l) < 0.7) sim.openChest(c, null, pid); } }
      },
      ende(w) { bild(sim, S.id, 'ende', w.x, w.y + 1.6, w.z); } });
  },
  zeitumkehr(sim, pid, S, k) { bild(sim, S.id, 'area', k.o[0], sim.H(k.o[0], k.o[2]), k.o[2], { pid, r: S.rettung ? 2 : 1.6 }); },   // Leben und Abklingzeiten dreht der Zaubernde selbst zurück (cast.js)
  // ================================================================ Mythisch
  blutmond(sim, pid, S, k) {
    ersetze(sim, S.id, pid); wesen(sim, S.id, { x: k.o[0], z: k.o[2], y: sim.H(k.o[0], k.o[2]), t: S.dur + 1.2, tick: 1.3, by: pid,
      schritt(w, dt) {
        w.tick -= dt; if (w.tick > 0 || w.t < 0.3) return; w.tick = S.iv; const p = spieler(sim, pid)?.head || w, L = naechste(sim, p.x, p.z, S.range, 10); if (!L.length) return; const e = L[Math.floor(sim.rng() * Math.min(L.length, 10))], x = e.x, z = e.z; bild(sim, S.id, 'strahl', x, sim.H(x, z), z, { r: S.radius, d: 0.22 });
        sim.later(0.22, () => { for (const q of [...sim.enemies]) { if (!lebt(q) || Math.hypot(q.x - x, q.z - z) > S.radius + q.def.radius) continue; sim.damage(q, S.dmg * mk(q), pid, 5, k.o1); if (!lebt(q) && feind0(q)) { for (const s of sim.alive()) if (Math.hypot(s.head.x - q.x, s.head.z - q.z) < 45) heile(sim, s.id, S.heilt); bild(sim, S.id, 'seele', q.x, q.y + 1, q.z, { pid }); } } sim.hitChests(x, z, S.radius, pid); });
      } });
  },
  singularitaet(sim, pid, S, k) {
    const [x, z] = sim.aimPoint(...k.o, ...k.d, S.range, 0.25), y0 = sim.H(x, z), y = y0 + 2.6; bild(sim, S.id, 'wurf', ...k.o, { b: [r2(x), r2(y), r2(z)], d: 0.35 });
    sim.later(0.35, () => wesen(sim, S.id, { x, z, y, t: S.dur, tick: 0.3, by: pid,
      schritt(w, dt) {
        w.tick -= dt; const tick = w.tick <= 0; if (tick) w.tick = S.iv; const an = Math.min(1, w.age / 0.6);
        for (const e of [...sim.enemies]) { if (!lebt(e)) continue; const dx = x - e.x, dz = z - e.z, l = Math.hypot(dx, dz) || 0.01; if (l > S.radius + e.def.radius) continue; if (!zaeh(e)) { const zug = (5 + 9 * (1 - l / S.radius)) * an; e.kx = l > 0.6 ? dx / l * zug - dz / l * 4 : 0; e.kz = l > 0.6 ? dz / l * zug + dx / l * 4 : 0; e.stunT = Math.max(e.stunT, 0.3); e.hub = Math.min(2.6 - e.def.hc * 0.5, (e.hub || 0) + dt * (l < 5 ? 6 : 2)); e.rot += dt * 7; } if (tick) sim.damage(e, S.dmg * (l < 4 ? 1.25 : 0.7) * mk(e), pid, 0, k.o1); }
        geschosseWeg(sim, x, z, S.radius);
      },
      ende() { bild(sim, S.id, 'nova', x, y, z, { r: S.radius * 0.85 }); for (const e of kreis(sim, x, z, S.radius * 0.85, 0, pid, 0)) { sim.damage(e, S.finale * (1 - 0.4 * Math.hypot(e.x - x, e.z - z) / S.radius) * mk(e), pid, 0, k.o1); stoss(e, x, z, 14, 2); } } }));
  },
  drachenzorn(sim, pid, S, k) {
    const [fx, fz] = k.flach, a = Math.atan2(fx, fz), x0 = k.o[0] + fx * 3, z0 = k.o[2] + fz * 3, T = 2.4, hit = new Map(); bild(sim, S.id, 'area', x0, sim.H(x0, z0), z0, { a: r2(a), l: S.laenge, r: S.breite, d: T });
    let q0 = 0; wesen(sim, S.id, { x: x0, z: z0, y: sim.H(x0, z0), rot: a, t: T + 0.9, by: pid,
      schritt(w) {
        const q = Math.max(0, Math.min(1, (w.age - 0.9) / T)) * S.laenge; if (w.age < 0.9) return; w.x = x0 + fx * q; w.z = z0 + fz * q; w.y = sim.H(w.x, w.z);
        for (const e of [...sim.enemies]) { if (!lebt(e) || hit.has(e.id)) continue; const dx = e.x - x0, dz = e.z - z0, vor = dx * fx + dz * fz, quer = Math.abs(-dx * fz + dz * fx); if (vor < q0 - 3 || vor > q + 1 || quer > S.breite + e.def.radius) continue; hit.set(e.id, 1); sim.damage(e, S.dmg * 2.2 * mk(e), pid, 1, { ...k.o1, dot: { dps: 24, t: 5 }, stun: 0.8 }); stoss(e, e.x - fx, e.z - fz, 9, 1.4); }
        while (q0 < q) { const x = x0 + fx * q0, z = z0 + fz * q0; sim.addZone('urglut', x, z, S.breite, S.dur, { edps: S.dmg * 0.75, by: pid, cid: k.cid, el: 'feuer', myth: MYTH_ZAEH }); sim.hitChests(x, z, S.breite * 0.8, pid); q0 += 4.2; }
        geschosseWeg(sim, w.x, w.z, S.breite * 1.5);
      } });
  },
  klingenthron(sim, pid, S, k) {
    ersetze(sim, S.id, pid); let n = 0; const st = S.dur / S.count; wesen(sim, S.id, { x: k.o[0], z: k.o[2], y: k.o[1], rot: Math.atan2(k.flach[0], k.flach[1]), t: S.dur + 1.6, tick: 0.9, by: pid, v: S.count,
      schritt(w, dt) {
        const p = spieler(sim, pid); if (p?.alive) { w.x = p.head.x; w.z = p.head.z; w.y = p.head.y; if (p.yaw != null) { const df = ((p.yaw - w.rot + Math.PI) % TAU + TAU) % TAU - Math.PI; w.rot += df * Math.min(1, dt * 3); } } w.tick -= dt; if (w.tick > 0 || n >= S.count) return; w.tick = st; const L = naechste(sim, w.x, w.z, S.range, 8), e = L.length ? L[n % L.length] : null, i = n++; w.v = S.count - n;
        let x, y, z; if (e) { x = e.x; y = e.y + e.def.hc; z = e.z; } else { const a = w.rot + (sim.rng() - 0.5) * 1.6, l = 7 + sim.rng() * 12; x = w.x + Math.sin(a) * l; z = w.z + Math.cos(a) * l; y = sim.H(x, z); } const T = 0.24; bild(sim, S.id, 'klinge', w.x, w.y, w.z, { b: [r2(x), r2(y), r2(z)], d: T, n: i, a: r2(w.rot), pid });
        sim.later(T, () => { if (lebt(e)) sim.damage(e, S.dmg * mk(e), pid, 2, k.o1); for (const q of kreis(sim, x, z, 1.3, S.dmg * 0.4, pid, 2, k.o1, { nur: q => q !== e })) void q; });
      },
      ende(w) { const L = naechste(sim, w.x, w.z, S.range, 12), e = L.sort((a, b) => b.hp - a.hp)[0], x = e ? e.x : w.x + Math.sin(w.rot) * 9, z = e ? e.z : w.z + Math.cos(w.rot) * 9; bild(sim, S.id, 'koenig', x, sim.H(x, z), z, { r: S.radius, d: 0.55, a: r2(w.rot) }); sim.later(0.55, () => { for (const q of kreis(sim, x, z, S.radius, 0, pid, 2, k.o1)) { sim.damage(q, S.finale * (1 - 0.4 * Math.hypot(q.x - x, q.z - z) / S.radius) * mk(q), pid, 2, { ...k.o1, stun: 1.5 }); stoss(q, x, z, 10, 1.6); } }); } });
  },
  weltenstille(sim, pid, S, k) {
    for (const w of sim.wesen) if (w.s === S.id) w.t = Math.min(w.t, 0.01); const stau = new Map();
    wesen(sim, S.id, { x: k.o[0], z: k.o[2], y: sim.H(k.o[0], k.o[2]), t: S.dur, by: pid, r: S.radius, stau, halt: true, schritt(w) { w.v = Math.min(200, stau.size); },
      ende(w) { let i = 0; bild(sim, S.id, 'ende', w.x, w.y, w.z, { r: S.radius }); for (const e of [...sim.enemies]) { if (!feind(e) || Math.hypot(e.x - w.x, e.z - w.z) > S.radius) continue; const a = (stau.get(e.id) || 0) * S.nachhall + S.dmg; sim.later(0.12 + i++ * 0.06, () => { if (!lebt(e)) return; bild(sim, S.id, 'impact', e.x, e.y + e.def.hc, e.z, { r: r2(e.def.radius + 0.6) }); sim.damage(e, a * (zaeh(e) ? 0.8 : 1), pid, 3, k.o1); }); } } });
  },
  // ================================================================ Göttlich (je ein Rubin)
  // Urknall: 1,8 s steht alles still und stürzt zusammen, dann der Knall; danach kreist ein Sternennebel und wirft Sterne auf jeden, der noch steht
  urknall(sim, pid, S, k) {
    const [x, z] = sim.aimPoint(...k.o, ...k.d, S.range, 0.25), y0 = sim.H(x, z), y = y0 + 3.4, T = 1.8;
    wesen(sim, S.id, { x, z, y, t: T + S.dur, by: pid, r: S.radius, halt: true, tick: 0,
      schritt(w, dt) {
        if (!w.st) {
          for (const e of sim.enemies) { if (!lebt(e) || zaeh(e)) continue; const dx = x - e.x, dz = z - e.z, l = Math.hypot(dx, dz) || 0.01; if (l > S.radius) continue; const v = 3 + 7 * w.age / T; e.kx = l > 1.5 ? dx / l * v : 0; e.kz = l > 1.5 ? dz / l * v : 0; e.hub = Math.min(1.8, (e.hub || 0) + dt * 1.6); e.stunT = Math.max(e.stunT, 0.4); } geschosseWeg(sim, x, z, S.radius);
          if (w.age < T) return; w.st = 1; w.halt = false; w.tick = 0.7; bild(sim, S.id, 'knall', x, y, z, { r: S.radius }); sim.hitChests(x, z, S.radius * 0.7, pid);
          for (const e of [...sim.enemies]) { if (!lebt(e)) continue; const l = Math.hypot(e.x - x, e.z - z); if (l > S.radius + e.def.radius) continue; sim.damage(e, S.dmg * (1 - 0.45 * l / S.radius) * mk(e), pid, 0, { ...k.o1, stun: 1.2 }); stoss(e, x, z, 15, 2.2); } return;
        }
        w.tick -= dt; if (w.tick > 0 || w.t < 0.6) return; w.tick = S.iv; const L = naechste(sim, x, z, S.radius + 6, 8); if (!L.length) return; const e = L[Math.floor(sim.rng() * L.length)], d = 0.34; w.v++; bild(sim, S.id, 'stern', x, y + 3.6, z, { b: [r2(e.x), r2(e.y + e.def.hc), r2(e.z)], d, n: w.v });
        sim.later(d, () => { if (lebt(e)) sim.damage(e, S.stern * mk(e), pid, 0, k.o1); for (const q of kreis(sim, e.x, e.z, 1.6, S.stern * 0.4, pid, 0, k.o1, { nur: q => q !== e })) void q; });
      },
      ende() { bild(sim, S.id, 'ende', x, y + 3.6, z, {}); } });
  },
  // Weltenbaum: Wurzeln stechen durch die Gegner, das Licht heilt die Gruppe und belebt Gefallene, am Ende fällt der Blütensturm
  weltenbaum(sim, pid, S, k) {
    for (const w of sim.wesen) if (w.s === S.id && w.by === pid) w.t = Math.min(w.t, 0.01); const [ax, az] = sim.aimPoint(...k.o, ...k.d, S.range, 0.2), pos = { x: ax, z: az }; sim.col.resolve(pos, 0.9); const { x, z } = pos, y = sim.H(x, z);
    wesen(sim, S.id, { x, z, y, rot: sim.rng() * TAU, t: S.dur + 1.2, tick: 1.1, by: pid, heilT: 1,
      schritt(w, dt) {
        if (!w.auf && w.age > 0.35) { w.auf = true; for (const e of kreis(sim, x, z, 5, S.dmg * 1.5, pid, k.c, k.o1)) stoss(e, x, z, 9, 1.4); }
        w.heilT -= dt; if (w.heilT <= 0) { w.heilT = 1; for (const p of sim.io.players()) if (p.inGame && Math.hypot(p.head.x - x, p.head.z - z) < S.radius + 3) { if (p.alive) { sim.io.sendTo(p.id, { t: 'heal', a: S.labsal, quiet: 1 }); sim.io.sendTo(p.id, { t: 'mana', a: 3, still: 1 }); } else sim.io.sendTo(p.id, { t: 'revive', hp: 0.6 }); } }
        w.tick -= dt; if (w.tick > 0 || w.t < 0.8) return; w.tick = S.iv; const L = naechste(sim, x, z, S.radius, 14); for (let i = 0; i < S.count && L.length; i++) { const e = L.splice(Math.floor(sim.rng() * Math.min(5, L.length)), 1)[0], a = Math.atan2(e.x - x, e.z - z); w.v++; bild(sim, S.id, 'wurzel', e.x, sim.H(e.x, e.z), e.z, { a: r2(a), r: r2(Math.max(1, e.def.radius * 1.3)) }); sim.later(0.14, () => { if (!lebt(e)) return; sim.damage(e, S.dmg * mk(e), pid, 4, { ...k.o1, stun: 0.5 }); if (!zaeh(e)) e.hub = Math.max(e.hub || 0, 0.9); }); }
        sim.hitChests(x, z, S.radius * 0.6, pid);
      },
      ende() { bild(sim, S.id, 'bluete', x, y, z, { r: S.radius }); for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < S.radius + 3) heile(sim, p.id, 25); for (const e of kreis(sim, x, z, S.radius, 0, pid, 4)) { sim.damage(e, S.finale * mk(e), pid, 4, k.o1); stoss(e, x, z, 8, 1); } } });
  },
  // Auge der Götter: der Strahl folgt dem Stab (p.ziel = Richtung des Stabs aus der Haltung des Spielers)
  himmelsauge(sim, pid, S, k) {
    ersetze(sim, S.id, pid); const [x0, z0] = sim.aimPoint(...k.o, ...k.d, S.range, 0.2), T = 1.0;
    wesen(sim, S.id, { x: x0, z: z0, y: sim.H(x0, z0), rot: Math.atan2(k.flach[0], k.flach[1]), t: S.dur + T, by: pid, tick: 0,
      schritt(w, dt) {
        const p = spieler(sim, pid); if (!p?.alive) { w.t = Math.min(w.t, 0.3); return; } const d = p.ziel; if (d && (d[0] || d[1] || d[2])) { const [tx, tz] = sim.aimPoint(p.head.x, p.head.y - 0.25, p.head.z, d[0], d[1], d[2], S.range, 0.12), dx = tx - w.x, dz = tz - w.z, l = Math.hypot(dx, dz), v = Math.min(1, dt * 26 / Math.max(0.01, l), dt * 7); w.x += dx * v; w.z += dz * v; } w.y = sim.H(w.x, w.z);
        if (w.age < T || w.t < 0.25) return; w.st = 1; w.tick -= dt; if (w.tick > 0) return; w.tick += S.iv; for (const e of [...sim.enemies]) { if (!lebt(e)) continue; const l = Math.hypot(e.x - w.x, e.z - w.z); if (l > S.radius + e.def.radius) continue; sim.damage(e, S.dmg * (l < 1.4 + e.def.radius ? 1.2 : 0.75) * mk(e), pid, 1, { ...k.o1, dot: { dps: 12, t: 3 } }); } sim.hitChests(w.x, w.z, S.radius, pid); geschosseWeg(sim, w.x, w.z, S.radius * 1.4);
      },
      ende(w) { bild(sim, S.id, 'ende', w.x, w.y, w.z, {}); for (const e of kreis(sim, w.x, w.z, S.radius * 1.8, 0, pid, 1)) { sim.damage(e, S.dmg * 4 * mk(e), pid, 1, k.o1); stoss(e, w.x, w.z, 10, 1.2); } } });
  },
  // Leviathan: springt von Ort zu Ort, immer dahin, wo die meisten Lebenspunkte beisammenstehen; zuletzt ein Strudel
  leviathan(sim, pid, S, k) {
    ersetze(sim, S.id, pid); const [x0, z0] = sim.aimPoint(...k.o, ...k.d, S.range * 0.6, 0.25), D = 1.15; let n = 0, ort = [k.o[0] + k.flach[0] * 4 - k.flach[1] * 5, k.o[2] + k.flach[1] * 4 + k.flach[0] * 5];
    const ziel = (w) => { let best = null, bw = 0; const L = naechste(sim, w.x, w.z, S.range, 24); for (const e of L) { let g = 0; for (const q of L) if (Math.hypot(q.x - e.x, q.z - e.z) < S.radius) g += Math.min(q.hp, S.dmg * 1.5) * (q.traf === n - 1 ? 0.5 : 1); if (Math.hypot(e.x - ort[0], e.z - ort[1]) < 3) g *= 0.7; if (g > bw) { bw = g; best = e; } } if (best) return [best.x, best.z]; const a = n * 2.4 + 0.6, q = { x: w.x + Math.sin(a) * 9, z: w.z + Math.cos(a) * 9 }; sim.col.resolve(q, 0.8); return [q.x, q.z]; };
    wesen(sim, S.id, { x: x0, z: z0, y: sim.H(x0, z0), t: S.dur, by: pid, tick: 0.55,
      schritt(w, dt) {
        for (const e of sim.enemies) if (feind(e) && Math.hypot(e.x - x0, e.z - z0) < 17) e.slowT = Math.max(e.slowT, 0.5); w.tick -= dt; if (w.tick > 0 || n >= S.count) return; w.tick = D + 0.08; n++; w.v = n; const a = ort, b = ziel(w), ya = sim.H(a[0], a[1]), yb = sim.H(b[0], b[1]), h = Math.min(9, 4 + Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.28); ort = b; bild(sim, S.id, 'sprung', a[0], ya, a[1], { b: [r2(b[0]), r2(yb), r2(b[1])], d: D, h: r2(h), n, r: S.radius });
        for (const e of kreis(sim, a[0], a[1], S.radius * 0.6, 0, pid, 3)) { sim.damage(e, S.dmg * 0.45 * mk(e), pid, 3, k.o1); stoss(e, a[0], a[1], 6, 1.4); }
        sim.later(D, () => { for (const e of kreis(sim, b[0], b[1], S.radius, 0, pid, 3)) { sim.damage(e, S.dmg * (1 - 0.35 * Math.hypot(e.x - b[0], e.z - b[1]) / S.radius) * mk(e), pid, 3, { ...k.o1, slow: 3 }); stoss(e, b[0], b[1], 8, 1.8); } });
      },
      ende(w) { if (w.stumm) return; bild(sim, S.id, 'flut', x0, sim.H(x0, z0), z0, { r: 17 }); for (const e of kreis(sim, x0, z0, 17, 0, pid, 3)) { sim.damage(e, S.finale * mk(e), pid, 3, { ...k.o1, slow: 4 }); stoss(e, x0, z0, 12, 1.4); } } });
  },
  // Walhall: das Tor (st 0) und sieben Walküren (st 1 + Nummer), jede jagt eigene Ziele im Sturzflug
  walhall(sim, pid, S, k) {
    ersetze(sim, S.id, pid); const [fx, fz] = k.flach, a = Math.atan2(fx, fz), P = { x: k.o[0] + fx * 6.5, z: k.o[2] + fz * 6.5 }; sim.col.resolve(P, 0.6); const y = Math.max(sim.H(P.x, P.z), sim.H(k.o[0], k.o[2])) + 0.6;
    wesen(sim, S.id, { x: P.x, z: P.z, y, rot: a, t: S.dur, by: pid, st: 0, schritt() {}, ende(w) { bild(sim, S.id, 'schluss', w.x, w.y, w.z, { a: r2(a) }); } });
    for (let i = 0; i < S.count; i++) {
      let ziel = null, ruhe = 0, los = 1.0 + i * 0.22; wesen(sim, S.id, { x: P.x, z: P.z, y: y + 2.2, rot: a, t: S.dur - 0.4 + i * 0.1, by: pid, st: 1 + i, vx: 0, vy: 0, vz: 0,
        schritt(w, dt) {
          if (w.age < los) return; if (!w.auf) { w.auf = true; const s = (i % 2 ? 1 : -1) * (0.25 + 0.14 * i); w.vx = Math.sin(a + s) * 15; w.vz = Math.cos(a + s) * 15; w.vy = 2.5 + (i % 3) * 1.4; w.v = 1; ruhe = 0.35; }
          ruhe -= dt; if (ziel && (!lebt(ziel) || Math.hypot(ziel.x - w.x, ziel.z - w.z) > S.range)) ziel = null; if (!ziel && ruhe <= 0) { const vergeben = new Set(sim.wesen.filter(q => q !== w && q.s === S.id && q.zielId).map(q => q.zielId)), L = naechste(sim, w.x, w.z, S.range * 0.7, 9); ziel = L.find(e => !vergeben.has(e.id)) || L[0] || null; w.zielId = ziel?.id || 0; }
          let tx, ty, tz, tempo = 18, wende = 5; if (ziel && ruhe <= 0) { tx = ziel.x; ty = ziel.y + ziel.def.hc; tz = ziel.z; const l = Math.hypot(tx - w.x, tz - w.z); if (l > 6) ty += 2.4; else wende = 14; } else if (ruhe > 0) { tx = w.x + w.vx; ty = w.y + 3.5; tz = w.z + w.vz; wende = 2.5; } else { const p = spieler(sim, pid)?.head || P, b = w.age * 1.5 + i / S.count * TAU; tx = p.x + Math.sin(b) * 6; tz = p.z + Math.cos(b) * 6; ty = p.y + 1.9; tempo = 11; }
          const dx = tx - w.x, dy = ty - w.y, dz = tz - w.z, l = Math.hypot(dx, dy, dz) || 0.01, q = Math.min(1, dt * wende); w.vx += (dx / l * tempo - w.vx) * q; w.vy += (dy / l * tempo - w.vy) * q; w.vz += (dz / l * tempo - w.vz) * q; w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt; const bo = sim.H(w.x, w.z) + 0.8; if (w.y < bo) { w.y = bo; w.vy = Math.max(0, w.vy); } const de = sim.L.ceilAt?.(w.x, w.z) ?? sim.L.ceil; if (de != null && w.y > de - 1) { w.y = de - 1; w.vy = Math.min(0, w.vy); } w.rot = Math.atan2(w.vx, w.vz);
          if (ziel && ruhe <= 0 && Math.hypot(ziel.x - w.x, ziel.y + ziel.def.hc - w.y, ziel.z - w.z) < 1.1 + ziel.def.radius) { const e = ziel; bild(sim, S.id, 'impact', e.x, e.y + e.def.hc, e.z, { r: r2(Math.max(0.9, e.def.radius)), a: r2(w.rot) }); sim.damage(e, S.dmg * mk(e), pid, 2, k.o1); stoss(e, w.x - w.vx, w.z - w.vz, 5, 0.5); for (const o of kreis(sim, e.x, e.z, S.radius, S.dmg * 0.35, pid, 2, k.o1, { nur: o => o !== e })) void o; ruhe = 0.42; w.vy = Math.max(w.vy, 4); if (sim.rng() < 0.4) ziel = null; w.v++; }
        },
        ende(w) { bild(sim, S.id, 'aufstieg', w.x, w.y, w.z, { a: r2(w.rot) }); } });
    }
  },
};
const feind0 = (e) => e.def.ai !== 'critter';
// Ein zweites Wirken löst das erste ab (Dinge, die am Spieler hängen, gibt es nur einmal)
function ersetze(sim, s, pid) { for (const w of sim.wesen) if (w.s === s && w.by === pid) { w.t = 0; w.stumm = true; } }

export function wirke(sim, pid, S, msg, c, o1) {
  const [ox, oy, oz] = msg.o, [dx, dy, dz] = msg.d, l = Math.hypot(dx, dz) || 1; WIRKEN[S.id]?.(sim, pid, S, { o: [ox, oy, oz], d: [dx, dy, dz], flach: [dx / l, dz / l], cid: msg.cid, c, o1: { el: S.el, cid: msg.cid } }, msg);
}
export function schritt(sim, dt) {
  if (!sim.wesen.length) return;
  for (const w of sim.wesen) { if (w.t <= 0) continue; w.t -= dt; w.age += dt; if (w.t > 0) w.schritt?.(w, dt); }
  for (const w of [...sim.wesen]) if (w.t <= 0 && !w.aus) { if (!w.stumm && w.ende?.(w) === true) continue; w.aus = true; }
  sim.wesen = sim.wesen.filter(w => !w.aus);
}
// Stärkerer Schaden durch Blutpakt und Machtkreis
export function kraft(sim, pid) { const K = sim.kraefte[pid]; if (!K) return 1; let k = 1; for (const q of [K.blut, K.kreis]) if (q && q.bis > sim.time) k *= q.k; return k; }
export const bohrt = (sim, pid) => { const q = sim.kraefte[pid]?.kreis; return q && q.bis > sim.time ? q.bohrt : 0; };
// Steht die Zeit an diesem Ort still? Bosse und Minibosse bewegen sich dann noch ganz langsam
export function stillstand(sim, x, z, e = null) { for (const w of sim.wesen) if (w.halt && w.t > 0 && Math.hypot(x - w.x, z - w.z) < w.r) return e && zaeh(e) ? 0.12 : 0; return 1; }
// Nach jedem Treffer: Seelenkette verteilt den Schaden, die Weltenstille merkt ihn sich
export function nachTreffer(sim, e, a, by, c, o) {
  const w = e.kette; if (w && w.t > 0 && !o.geteilt) { bild(sim, 'seelenkette', 'teilen', e.x, e.y + e.def.hc, e.z); for (const q of w.ziele) if (q !== e && lebt(q)) sim.damage(q, a * w.teilen, by, 5, { el: o.el, cid: o.cid, geteilt: true, still: true }); }
  if (sim.wesen.length && by && !o.still) for (const w of sim.wesen) if (w.stau && w.t > 0 && Math.hypot(e.x - w.x, e.z - w.z) < w.r) { w.stau.set(e.id, (w.stau.get(e.id) || 0) + a); break; }
}
export function nachKill(sim, e, by) { const q = by && sim.kraefte[by]?.blut; if (q && q.bis > sim.time && q.labsal && feind0(e)) { heile(sim, by, q.labsal); bild(sim, 'blutpakt', 'impact', e.x, e.y + e.def.hc, e.z, { pid: by }); } }
// Ein Abbild wiederholt den Zauber seines Meisters
export function spiegel(sim, pid, slot, msg) {
  if (msg.spiegel || !['bolt', 'cone', 'channel', 'chain', 'strike', 'nova', 'curse'].includes(SPELLS[msg.s].kind)) return;
  for (const w of sim.wesen) if (w.s === 'spiegelbild' && w.by === pid && w.t > 0) { const o = [r2(w.x + Math.sin(w.rot) * 0.5), msg.o[1], r2(w.z + Math.cos(w.rot) * 0.5)], K = sim.spiegelK; sim.spiegelK = w.kraft; try { sim.onCast(pid, slot, { ...msg, o, cid: msg.cid + 's' + w.st, spiegel: w.st + 1 }); } finally { sim.spiegelK = K; } }
}
export const schnapp = (w) => { const a = [w.id, w.ki, r2(w.x), r2(w.y), r2(w.z), r2(w.rot), w.st, w.v, r2(w.t), w.by || 0]; if (w.ids) a.push(w.ids); return a; };
