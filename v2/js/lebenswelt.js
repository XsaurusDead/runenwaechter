// Lebendige Welten, Teil 2: Laden, Tiere und Bewegliches (Paket „Lebendige Welten“). Die Plätze würfelt lebensplan.js.
//   ladeLebenswelt(ebene, werkzeuge)   Zusatzkit assets/lebenswelt/w<Ebene>.glb (ohne Bilder, nutzt die Stoffe des Hauptkits) und die Tiere der Ebene
//   planeWelt(ebene, L)                nach makeLayoutN, vor dem Weltbau: neue Bausteine in die Karte eintragen (mit Kollision)
//   belebe(ebene, L, world)            nach dem Weltbau: Tiere und Steppenroller; world.update/reset/dispose werden umhüllt
// Fehlt eine Datei, bleibt die Ebene (oder das eine Tier) wie bisher. Tiere sind nur Darstellung: jeder Spieler sieht sie bei sich, die Simulation kennt sie nicht.
import { tauscheLaub } from './laubwerk.js';
import { tauscheBlumen } from './blumenwerk.js';
import * as THREE from 'three';
import { lib, creatures, loadCreature, spawnCreature, figurStufen } from './assets.js';
import { kitHD, zusatzHD, stufen } from './hd.js';
import { zusatz, fernstufen, hat } from './mondschloss.js';
import { rueckseiten } from './rueckseiten.js';
import { feuerFuer } from './feuer.js';
import { planeLeben } from './lebensplan.js';
import { ladeWiese } from './wiesenwerk.js';
import { ladeWueste } from './wuestenwerk.js';
import { ladeGrube } from './grubenwerk.js';
import { ladeFirn } from './firnwerk.js';
import { ladeGlut } from './glutwerk.js';
import { ladeFund } from './schlossfund.js';
import { makeRng } from './rng.js';
import { raucher } from './dunst.js';
import { hinten, verborgen, taktBei, knochenVon } from './scenegraph.js';

const PFX = { 1: 'MH', 2: 'RK', 3: 'EH', 4: 'DG', 5: 'GT' };
export const LEBENSTIERE = {
  1: ['schaf', 'huhn', 'hase', 'igel', 'waldkauz'], 2: ['pinguin', 'pinguinkueken', 'robbe', 'mammut', 'schneehase', 'schneeeule'], 3: ['maulwurf', 'hoehlenflatterer'],
  4: ['erdmaennchen', 'kamel', 'gecko', 'ibis'], 5: ['lavaschildkroete', 'phoenixkueken'], 0: ['schlosskatze', 'schlosseule'],
};
let LEICHT = false;
const pfad = (id, leicht) => `assets/lebenswelt/${id}${leicht ? '_mobil' : ''}`;
export async function ladeTiere(ebene, leicht) {
  LEICHT = !!leicht; const ids = LEBENSTIERE[ebene] || [];
  await Promise.all(ids.map(id => creatures[id] ? null : loadCreature(id, pfad(id, leicht) + '.glb').catch(() => console.warn('Tier fehlt:', id))));
  await figurStufen(`assets/lebenswelt/figuren${leicht ? '_mobil' : ''}_fern.bin`, Object.fromEntries(ids.map(id => [id, id])), leicht ? 9 : 16).catch(() => {});
}
export async function ladeLebenswelt(ebene, { loadKit, light }) {
  const pfx = PFX[ebene]; if (!pfx) return;
  await Promise.all([kitHD(pfx).geladen && !kitHD(pfx).leben ? zusatzHD(loadKit, `lebenswelt/w${ebene}${light ? '_mobil' : ''}`, pfx).then(() => ebene === 1 ? (tauscheLaub(), tauscheBlumen(), ladeWiese(loadKit, light)) : ebene === 4 ? ladeWueste(loadKit, light) : ebene === 3 ? ladeGrube(loadKit, light) : ebene === 2 ? ladeFirn(loadKit, light) : ebene === 5 ? ladeGlut(loadKit, light) : null).then(() => { kitHD(pfx).leben = true; }).catch(e => console.warn('Lebendige Welten fehlen auf Ebene', ebene, e)) : null, ladeTiere(ebene, light)]);
}
// Das Schloss: zehn Möbel (w0.glb, Stoffe des Mondschlosses), Katze und Eule. Aufgestellt werden sie in schlossplan.js und schloss.js
export async function ladeSchlossleben(loadKit, leicht) {
  if (!hat('Sessel')) return; const vor = new Set(Object.keys(lib)), u = 'assets/lebenswelt/w0' + (leicht ? '_mobil' : '');
  await Promise.all([ladeTiere(0, leicht), zusatz(loadKit, u + '.glb').then(() => fernstufen(u + '_fern.bin').catch(() => {})).then(() => rueckseiten(u + '_rueck.bin').catch(() => {})).then(() => { for (const n of Object.keys(lib)) if (n.startsWith('MO_') && !vor.has(n) && lib[n + '_fern']) stufen(lib[n], null, lib[n + '_fern']); }).then(() => feuerFuer('MO', leicht)).then(() => ladeFund(loadKit, leicht)).catch(e => console.warn('Neue Möbel fürs Schloss fehlen', e))]);
}
export const planeWelt = (ebene, L) => { const pfx = PFX[ebene]; return kitHD(pfx).leben ? planeLeben(ebene, L, (n) => !!lib[pfx + '_' + n]) : {}; };

// Art: geh/lauf = Tempo, bei dem die Füße der Clips nicht rutschen (m/s) · flucht = Abstand, ab dem es wegläuft (0 = zutraulich) · nah = Sichtweite
// rast = Pause [von, bis] in s · frisst = Anteil der Pausen mit Fressen · extra = besondere Bewegungen, gelegentlich · schaut = dreht sich zum Spieler · gr = Größe
const ART = {
  schaf: { geh: 0.45, lauf: 1.76, flucht: 1.5, nah: 60, rast: [4, 13], frisst: 0.7 },
  huhn: { geh: 0.23, lauf: 0.87, flucht: 1.3, nah: 30, rast: [1.2, 5], frisst: 0.6 },
  hase: { geh: 0.47, lauf: 1.77, flucht: 3.2, nah: 34, rast: [2, 7], frisst: 0.45, extra: ['Aufrichten'] },
  igel: { geh: 0.17, lauf: 0.42, flucht: 0.9, nah: 20, rast: [2, 7], frisst: 0.5 },
  waldkauz: { nah: 34, rast: [5, 12], extra: ['Strecken'], sitzt: true, schaut: 7 },
  pinguin: { geh: 0.26, lauf: 0.85, flucht: 0, nah: 40, rast: [3, 9], frisst: 0.2, extra: ['Freude'], schaut: 4 },
  pinguinkueken: { geh: 0.17, lauf: 0.55, flucht: 0, nah: 34, rast: [2, 6], frisst: 0.2, extra: ['Freude'], schaut: 4 },
  robbe: { geh: 0.45, lauf: 1.4, flucht: 0, nah: 44, rast: [6, 16], frisst: 0.15, extra: ['Klatschen'], schaut: 5 },
  mammut: { geh: 0.69, lauf: 2.5, flucht: 0, nah: 90, rast: [6, 15], frisst: 0.45, extra: ['Troeten'], platz: 1.4 },
  schneehase: { geh: 0.47, lauf: 1.77, flucht: 3.2, nah: 34, rast: [2, 7], frisst: 0.4, extra: ['Aufrichten'] },
  schneeeule: { nah: 40, rast: [5, 12], extra: ['Strecken'], sitzt: true, schaut: 9 },
  maulwurf: { geh: 0.27, lauf: 0.86, flucht: 1.1, nah: 14, rast: [2, 6], frisst: 0.3, extra: ['Graben'], oft: 0.5 },
  hoehlenflatterer: { nah: 18, rast: [4, 10], extra: ['Strecken'], haengt: true },
  erdmaennchen: { geh: 0.46, lauf: 1.72, flucht: 2.2, nah: 32, rast: [2, 7], frisst: 0.3, extra: ['Wachen'], oft: 0.6 },
  kamel: { geh: 0.95, lauf: 3.5, flucht: 0, nah: 80, rast: [6, 16], frisst: 0.5, extra: ['Roehren'], platz: 1.0, schaut: 4 },
  gecko: { geh: 0.21, lauf: 0.68, flucht: 1.2, nah: 18, rast: [3, 9], frisst: 0.2, extra: ['Winken'], oft: 0.4 },
  ibis: { geh: 0.34, lauf: 1.28, flucht: 2.2, nah: 44, rast: [3, 9], frisst: 0.55, extra: ['Strecken'] },
  lavaschildkroete: { geh: 0.12, lauf: 0.38, flucht: 0, nah: 26, rast: [4, 12], frisst: 0.3, versteckt: 1.5 },
  phoenixkueken: { geh: 0.36, lauf: 1.23, flucht: 0, nah: 26, rast: [2, 6], frisst: 0.4, extra: ['Flattern'], oft: 0.5, schaut: 3 },
  schlosskatze: { geh: 0.36, lauf: 2.6, flucht: 0, nah: 30, rast: [6, 16], frisst: 0, extra: ['Putzen', 'Strecken', 'Schlafen'], oft: 0.8, schaut: 2.5, lange: { Schlafen: 26, Putzen: 8 } },
  schlosseule: { nah: 30, rast: [5, 11], extra: ['Strecken'], sitzt: true, schaut: 6 },
};
const winkel = (d) => ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

// Ein Tier. t = { id, x, z, r, sitz?, y?, yaw?, haengt? } aus lebensplan.js, H = Bodenhöhe, ok(x, z) = darf dort laufen
// Lage eines Tiers. Eine Klasse, weil Objekte mit eigenen get-Abfragen im Browser zu langsamen Wörterbüchern werden (jedes Lesen erzeugte Müll)
class Lage { constructor(s) { this.s = s; this.rad = 0; this.da = false; this.dist = 0; this.d2 = 1e9; } get x() { return this.s.x; } get z() { return this.s.z; } }

export function makeTier(t, H, darf, rnd, herde = null) {
  // Tiere einer Welt weichen einander aus: niemand geht oder stellt sich näher als eine halbe Körperlänge an ein anderes heran
  const ok = (x, z) => { if (!darf(x, z)) return false; if (herde && ich.rad) for (const o of herde) if (o !== ich && o.rad) { const d = (x - o.x) ** 2 + (z - o.z) ** 2, R = ich.rad + o.rad; if (d < R * R && (!ich.da || d < (s.x - o.x) ** 2 + (s.z - o.z) ** 2)) return false; } return true; };
  const k = ART[t.id], c = spawnCreature(t.id), root = new THREE.Group(); root.add(c.root); for (const m of c.mats) m.userData.shared = false;
  const A = c.actions, extra = (k.extra || []).filter(n => A[n]), gr = 0.92 + rnd() * 0.16; root.scale.setScalar(gr); const weit = k.nah * 1.3; let mass = 1, cur = null, name = '';
  const play = (n, fade = 0.3, einmal = false, tempo = 1) => { const a = A[n]; if (!a) return 0; if (cur === a && !einmal) { a.timeScale = tempo; return 0; } a.reset(); a.setLoop(einmal ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = einmal; a.timeScale = tempo; if (cur && cur !== a) a.crossFadeFrom(cur, fade, false); a.play(); cur = a; name = n; return a.getClip().duration; };
  const s = { x: t.x, z: t.z, y: t.y ?? H(t.x, t.z), yaw: t.yaw ?? rnd() * 6.283, tx: t.x, tz: t.z, wait: rnd() * 4, tun: 'Idle', rennt: 0, flug: 0, a: rnd() * 6.283, schreck: 0 };
  const skel = knochenVon(root), feld = t.r || 0; let lag = 0, bild = Math.floor(rnd() * 6), neig = 0, neigZ = 0;
  const ich = new Lage(s); if (!k.haengt && !k.sitzt && feld) { const b = new THREE.Box3().setFromObject(root); ich.rad = Math.min(1.1, (b.max.z - b.min.z) * 0.42); }
  if (!ok(s.x, s.z) && feld) for (let i = 0; i < 40; i++) { const a = rnd() * 6.283, d = 0.4 + rnd() * feld, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (ok(x, z)) { s.x = s.tx = x; s.z = s.tz = z; break; } }
  const ziel = () => { if (s.folgt > 0 && s.wem) { const w = Math.atan2(s.x - s.wem.x, s.z - s.wem.z) + (rnd() - 0.5) * 1.6, x = s.wem.x + Math.sin(w) * 0.95, z = s.wem.z + Math.cos(w) * 0.95; if (Math.hypot(x - s.x, z - s.z) > 0.5 && ok(x, z) && ok((x + s.x) / 2, (z + s.z) / 2)) { s.tx = x; s.tz = z; return true; } } for (let i = 0; i < 9; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * feld, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (ok(x, z) && ok((x + s.x) / 2, (z + s.z) / 2)) { s.tx = x; s.tz = z; return true; } } return false; };
  // Was in der Pause geschieht: fressen, sich strecken, wachen … oder einfach schauen
  const pause = () => { const w = rnd(), oft = k.oft ?? 0.3; s.wait = k.rast[0] + rnd() * (k.rast[1] - k.rast[0]);
    if (extra.length && w < oft) { const n = extra[Math.floor(rnd() * extra.length)], d = A[n].getClip().duration, soll = k.lange?.[n]; s.tun = n; s.wait = soll ? soll * (0.7 + rnd() * 0.6) : d * (d < 2.5 ? 2 : 1); } else if (A.Eating && w < oft + (k.frisst || 0) * (1 - oft)) s.tun = 'Eating'; else s.tun = 'Idle'; };
  ich.da = true; herde?.push(ich); const start = { x: s.x, z: s.z };
  play('Idle'); c.mixer.update(rnd() * 3); if (k.haengt) s.y = t.y;
  return Object.assign(ich, {
    root, id: t.id,
    schreck(x, z) { s.schreck = 2.5 + rnd(); const l = Math.hypot(s.x - x, s.z - z) || 1; s.ux = (s.x - x) / l; s.uz = (s.z - z) / l; if (k.haengt) s.flug = 7; },
    // Gestreichelt: bleibt stehen, schaut hin, räkelt sich und läuft dem Gast eine Weile nach
    streichel(wem) { s.tx = s.x; s.tz = s.z; s.schreck = s.rennt = 0; s.wem = wem; s.folgt = 40; s.mag = 3.2; s.tun = A.Strecken && rnd() < 0.55 ? 'Strecken' : A.Putzen && rnd() < 0.5 ? 'Putzen' : 'Idle'; s.wait = s.tun === 'Idle' ? 3 : Math.max(2.5, A[s.tun].getClip().duration); return { x: s.x, y: s.y, z: s.z }; },
    reset() { s.x = s.tx = start.x; s.z = s.tz = start.z; s.wait = 1; s.tun = 'Idle'; s.schreck = s.flug = 0; },
    sichtbar(cam) { const d = Math.hypot(s.x - cam.x, s.z - cam.z); this.dist = d; const w = Math.min(1, (weit - d) / (weit * 0.25)); if (w > 0 && w !== mass) root.scale.setScalar(gr * Math.max(0.04, mass = w)); return d < weit && !hinten(s.x, s.z, 7) && !(d > 4 && verborgen(s.x, s.y, s.z)); },
    update(dt, cam, vis) {
      const d = this.dist; s.schreck = Math.max(0, s.schreck - dt); if (s.folgt > 0) { s.folgt -= dt; if (s.wait > 1.6 && s.tun === 'Idle' && !(s.mag > 0)) s.wait = 0.8; s.mag = Math.max(0, (s.mag || 0) - dt); }
      if (k.haengt) {   // hängt kopfüber; kommt jemand zu nah, flattert es ein paar Runden und hängt sich wieder hin
        if (d < 2.6 && s.flug <= 0 && A.Fly) s.flug = 5 + rnd() * 4;
        if (s.flug > 0) { s.flug -= dt; s.a += dt * 2.1; const heim = s.flug < 1.2, rr = Math.min(1.5, t.r * 0.45), gx = heim ? t.x : t.x + Math.cos(s.a) * rr, gz = heim ? t.z : t.z + Math.sin(s.a * 1.3) * rr, gy = heim ? t.y : t.y - 0.75 + Math.sin(s.a * 2.7) * 0.2, q = Math.min(1, dt * (heim ? 5 : 3)), ax = s.x, az = s.z, nx = s.x + (gx - s.x) * q, nz = s.z + (gz - s.z) * q; if (ok(nx, nz)) { s.x = nx; s.z = nz; } s.y += (gy - s.y) * q;
          if (Math.hypot(s.x - ax, s.z - az) > 1e-4) s.yaw += winkel(Math.atan2(s.x - ax, s.z - az) - s.yaw) * Math.min(1, dt * 7); if (vis) play(heim && s.flug < 0.35 ? 'Idle' : 'Fly', 0.3); }
        else { s.x = t.x; s.z = t.z; s.y = t.y; s.wait -= dt; if (s.wait <= 0) pause(); if (vis) play(s.tun, 0.4); }
      } else if (k.sitzt) { s.wait -= dt; if (s.wait <= 0) pause(); if (d < k.schaut) s.yaw += winkel(Math.atan2(cam.x - s.x, cam.z - s.z) - s.yaw) * Math.min(1, dt * 1.6); if (vis) play(s.tun, 0.4); }
      else if (k.versteckt && (d < k.versteckt || s.schreck > 0) && A.Verstecken) { s.wait = 1.5; s.tun = 'Idle'; s.tx = s.x; s.tz = s.z; if (vis && name !== 'Verstecken') play('Verstecken', 0.2, true); }
      else {
        let tempo = k.geh; const angst = s.schreck > 0 || k.flucht && d < k.flucht;
        if (angst) { const l = d || 1, ux = s.schreck > 0 ? s.ux : (s.x - cam.x) / l, uz = s.schreck > 0 ? s.uz : (s.z - cam.z) / l, weit = Math.max(2.5, k.lauf * 1.2); s.rennt = 1.1;
          if (Math.hypot(s.tx - s.x, s.tz - s.z) < 0.3 || (s.tx - s.x) * ux + (s.tz - s.z) * uz < 0) for (let i = 0; i < 7; i++) { const b = (i + 1 >> 1) * (i & 1 ? 1 : -1) * 0.42, cx = ux * Math.cos(b) - uz * Math.sin(b), cz = ux * Math.sin(b) + uz * Math.cos(b), x = s.x + cx * weit, z = s.z + cz * weit; if (ok(x, z) && ok(s.x + cx * 0.6, s.z + cz * 0.6) && Math.hypot(x - t.x, z - t.z) < feld * 2.6 + 3) { s.tx = x; s.tz = z; s.wait = 0; break; } } }
        s.rennt = Math.max(0, s.rennt - dt); if (s.rennt > 0) tempo = k.lauf;
        if (s.wait > 0) { s.wait -= dt; if (k.schaut && d < k.schaut && s.tun !== 'Schlafen') s.yaw += winkel(Math.atan2(cam.x - s.x, cam.z - s.z) - s.yaw) * Math.min(1, dt * 1.8); if (vis) play(s.tun, 0.35); if (s.wait <= 0) { s.tun = 'Idle'; if (!ziel()) s.wait = 2; } }
        else { const dx = s.tx - s.x, dz = s.tz - s.z, l = Math.hypot(dx, dz), want = Math.atan2(dx, dz), dreh = winkel(want - s.yaw);
          if (l < 0.06) pause(); else { s.yaw += dreh * Math.min(1, dt * (s.rennt > 0 ? 9 : 3.6)); const st = Math.min(l, tempo * dt * Math.max(0.15, Math.cos(Math.min(1.5, Math.abs(dreh)))) * gr), nx = s.x + Math.sin(s.yaw) * st * 0.6 + dx / l * st * 0.4, nz = s.z + Math.cos(s.yaw) * st * 0.6 + dz / l * st * 0.4; if (ok(nx, nz)) { s.x = nx; s.z = nz; } else { s.tx = s.x; s.tz = s.z; pause(); } if (vis) play(s.rennt > 0 && A.Run ? 'Run' : 'Walk', 0.2); } }
        s.y = H(s.x, s.z);
      }
      root.visible = vis; if (!vis) return; root.position.set(s.x, s.y, s.z);
      // am Hang neigt sich der Körper mit
      if (!k.haengt && !k.sitzt && feld) { const e = 0.25, sx = (H(s.x + e, s.z) - H(s.x - e, s.z)) / (2 * e), sz = (H(s.x, s.z + e) - H(s.x, s.z - e)) / (2 * e), f = Math.sin(s.yaw), g = Math.cos(s.yaw), q = Math.min(1, dt * 6); neig += (Math.atan(-(sx * f + sz * g)) - neig) * q; neigZ += (Math.atan(sx * g - sz * f) - neigZ) * q; }
      root.rotation.set(neig * 0.85, s.yaw, neigZ * 0.7, 'YXZ');
      lag += dt; const dran = (bild++) % taktBei(s.x, s.z, d, 10) === 0; for (const q of skel) q.rast = !dran; if (dran) { c.mixer.update(lag); lag = 0; }
    },
    dispose() { c.mixer.stopAllAction(); c.mixer.uncacheRoot(c.root); root.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); for (const m of c.mats) m.dispose(); root.removeFromParent(); },
  });
}

// Steppenroller: der Wind treibt ihn in Böen über den Sand, er rollt, hüpft und prallt von Hindernissen ab
function makeRoller(t, H, frei, rnd, e) {
  const g = new THREE.Group(), kern = new THREE.Group(), box = e.box, rad = (box.max.y - box.min.y) / 2 * 0.92, my = (box.max.y + box.min.y) / 2; g.add(kern);
  for (const p of e.parts) { const m = new THREE.Mesh(p.geo, p.still || p.mat); m.position.y = -my; m.frustumCulled = true; kern.add(m); }
  const s = { x: t.x, z: t.z, vx: 0, vz: 0, h: 0, vh: 0 }, achse = new THREE.Vector3(), dq = new THREE.Quaternion(), ph = rnd() * 40, gr = 0.8 + rnd() * 0.5; kern.scale.setScalar(gr); kern.quaternion.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)); let zeit = rnd() * 60;
  return Object.assign(new Lage(s), { root: g, id: t.id, reset() { s.x = t.x; s.z = t.z; s.vx = s.vz = 0; }, schreck(x, z) { const l = Math.hypot(s.x - x, s.z - z) || 1; s.vx += (s.x - x) / l * 4; s.vz += (s.z - z) / l * 4; s.vh = 2.4; },
    sichtbar(cam) { this.dist = Math.hypot(s.x - cam.x, s.z - cam.z); return this.dist < 60 && !hinten(s.x, s.z, 7); },
    update(dt, cam, vis) {
      zeit += dt; const boe = Math.max(0, Math.sin(zeit * 0.31 + ph) + 0.45 * Math.sin(zeit * 0.83 + ph * 2)), wa = 0.7 + Math.sin(zeit * 0.05 + ph) * 0.9 + (Math.hypot(s.x - t.x, s.z - t.z) > t.r ? Math.atan2(t.z - s.z, t.x - s.x) - 0.7 : 0), k = Math.min(1, dt * 1.1);
      s.vx += (Math.cos(wa) * boe * 2.6 - s.vx) * k; s.vz += (Math.sin(wa) * boe * 2.6 - s.vz) * k; if (this.dist < 1.1) { const l = this.dist || 1; s.vx += (s.x - cam.x) / l * dt * 9; s.vz += (s.z - cam.z) / l * dt * 9; }
      let nx = s.x + s.vx * dt, nz = s.z + s.vz * dt; if (!frei(nx, nz)) { if (frei(nx, s.z)) { s.vz *= -0.6; nz = s.z; } else if (frei(s.x, nz)) { s.vx *= -0.6; nx = s.x; } else { s.vx *= -0.6; s.vz *= -0.6; nx = s.x; nz = s.z; } }
      const weg = Math.hypot(nx - s.x, nz - s.z), v = Math.hypot(s.vx, s.vz); if (weg > 1e-5) { achse.set((nz - s.z) / weg, 0, -(nx - s.x) / weg); kern.quaternion.premultiply(dq.setFromAxisAngle(achse, weg / (rad * gr))); } s.x = nx; s.z = nz;
      if (s.h <= 0 && v > 1.2 && rnd() < dt * 1.6) s.vh = 0.8 + v * 0.5; s.vh -= dt * 7; s.h = Math.max(0, s.h + s.vh * dt); if (s.h <= 0) s.vh = 0;
      g.visible = vis; if (vis) g.position.set(s.x, H(s.x, s.z) + rad * gr * 0.94 + s.h, s.z);
    }, dispose() { g.removeFromParent(); } });
}

// Sitzhöhe über dem Baustein, auf dem ein Tier hockt: [Baustein, quer, Höhe, nach vorn] in Modellmaßen
const SITZ = { ballen: ['Heuballen', 0, null, 0], Totempfahl: ['Totempfahl', 0, null, 0], huette: ['Blockhuette', 0, null, 0] };
// Höchster Punkt eines Bausteins an der Stelle (x, z) seiner festen Teile
export function oben(e, x, z, r = 0.12) { let y = -1e9; for (const p of e.parts) { if (p.mov) continue; const P = p.geo.attributes.position; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - x) < r && Math.abs(P.getZ(i) - z) < r) y = Math.max(y, P.getY(i)); } return y; }

export function belebe(ebene, L, world) {
  raucher(ebene, L, world);   // Rauch aus Schornsteinen, Dampf über Töpfen und Quellen
  const T = L.lebensTiere; if (!T?.length || !world.group) return; const rnd = makeRng(((L.seed || 4711) ^ 0x7e11) >>> 0), H = L.heightAt, pfx = PFX[ebene], gruppe = new THREE.Group(); gruppe.name = 'lebenswelt'; const list = [], herde = [];
  const nass = (x, z) => L.pond && Math.hypot(x - L.pond.x, z - L.pond.z) < L.pond.r + 0.2 || L.lake && Math.hypot(x - L.lake.x, z - L.lake.z) < L.lake.r + 0.1;
  const frei = (rad) => (x, z) => !L.col.nah(x, z, rad) && !nass(x, z) && (!L.walkAt || L.walkAt(x, z) && !L.pitAt?.(x, z)) && (ebene !== 5 || L.walk(x, z, -0.5)) && Math.hypot(x, z) < L.R - 3;
  const plaetze = [...(L.statics || []), ...(L.leben || [])];
  for (const t of T) {
    if (t.id === 'steppenroller') { const e = lib[pfx + '_Steppenroller']; if (e) { const c = makeRoller(t, H, frei(0.3), rnd, e); list.push(c); gruppe.add(c.root); } continue; }
    if (!creatures[t.id]) continue; const k = ART[t.id], u = { ...t };
    if (t.sitz) { const [n] = SITZ[t.sitz], e = lib[pfx + '_' + n], o = plaetze.find(p => p.leben && p.x === t.x && p.z === t.z); if (!e || !o) continue; const gr = o.s || 1; let hoch = -1e9, wo = [0, 0]; for (const [x, z] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { const y = oben(e, x, z); if (y > hoch) { hoch = y; wo = [x, z]; } } if (hoch < 0.3) continue; const si = Math.sin(o.rot), co = Math.cos(o.rot), y0 = world.sitzhoehe?.(o) ?? o.y ?? tiefster(H, o, e); u.x = o.x + (wo[0] * co + wo[1] * si) * gr; u.z = o.z + (-wo[0] * si + wo[1] * co) * gr; u.y = y0 + (o.dy || 0) + hoch * gr - 0.015; }
    if (t.haengt) u.y = (L.ceilAt ? L.ceilAt(t.x, t.z) : 3) - 0.12;
    const c = makeTier(u, H, t.r ? frei(k.platz || 0.28) : () => true, rnd, herde); list.push(c); gruppe.add(c.root);
  }
  if (!list.length) return; world.group.add(gruppe);
  const rest = new Float64Array(list.length); let nr = 0; const hoechst = LEICHT ? 14 : 26, u0 = world.update, r0 = world.reset, d0 = world.dispose, da = [];
  world.update = (dt, t, cam, fx, andere) => { u0.call(world, dt, t, cam, fx, andere); da.length = 0; for (const c of list) if (c.sichtbar(cam)) da.push(c); if (da.length > hoechst) da.sort((a, b) => a.dist - b.dist).length = hoechst; nr++; for (let i = 0; i < list.length; i++) { const c = list[i]; if (da.includes(c)) { c.update(dt + rest[i], cam, true); rest[i] = 0; } else { c.root.visible = false; rest[i] += dt; if (!((nr + i) & 3)) { c.update(rest[i], cam, false); rest[i] = 0; } } } };   // wen niemand sieht, der rechnet nur jedes vierte Bild
  world.reset = () => { r0?.call(world); for (const c of list) c.reset(); };
  world.dispose = () => { for (const c of list) c.dispose(); gruppe.removeFromParent(); d0?.call(world); };
  const F = world.fauna; world.fauna = { list: [...(F?.list || []), ...list], hit(x, z, rad = 2) { F?.hit(x, z, rad); for (const c of list) if (Math.hypot(c.x - x, c.z - z) < rad + 3) c.schreck(x, z); } };
  world.lebenswelt = list;
}
const tiefster = (H, o, e) => { const b = e.box, r = Math.min(Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 * (o.s || 1) * 0.7, 2); let y = H(o.x, o.z); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; y = Math.min(y, H(o.x + Math.cos(a) * r, o.z + Math.sin(a) * r)); } return y; };
