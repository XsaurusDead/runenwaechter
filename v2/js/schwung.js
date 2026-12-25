// Schwung: die lebendige Schicht über den Clips aller Gegner, Bosse und Tiere. Sie rechnet nach jedem mixer.update() und kommt zur Haltung des Clips dazu:
//   Nachschwingen   Schwänze, Umhänge, Schleier, Ohren, Ketten und Zöpfe hängen der wirklichen Bewegung nach: im Lauf wehen sie nach hinten, in der Kurve nach
//                   außen, beim Anhalten schlagen sie nach vorn durch. Jedes weitere Glied einer Kette kommt etwas später, so läuft eine Welle hindurch.
//   Neigen          der Oberkörper legt sich in Kurven und ins Beschleunigen (nur wo keine Beine daran hängen, sonst rutschten die Füße)
//   Blicken         Kopf, Hals und Augen folgen dem Spieler, im Angriff kaum, im Tod gar nicht
//   Treffer         stoss(kraft): der Körper wird vom Spieler weg gestoßen und federt zurück, auch mitten im Angriff und ohne eigenen Clip
//   Takt            Schleifen beginnen bei jeder Figur an einer anderen Stelle, damit Gruppen nicht im Gleichschritt atmen
// spawnCreature (assets.js) hängt sie an; root.userData.schwung = { stoss }. Die Ruhehaltung aller Knochen ist ungedreht, Drehungen gelten darum um die Achsen der Figur.
import * as THREE from 'three';
import { VIEW } from './scenegraph.js';
import { FASSUNG } from './umriss.js';

const G = Math.PI / 180, klemm = THREE.MathUtils.clamp, V1 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(0, 0, 0, 'YXZ');
// Weiche Teile und wie stark sie der Bewegung nachgeben. Die erste passende Zeile gilt.
const WEICH = [[/^(Tail|Schwanz)/, 1], [/^(Umhang|Um\d|Mantel|Veil|Rock|Schal|Fetzen|Aermel|Bahn|Schleier|Ruecken)/, 1.15], [/^(Zopf|Zipfel|Busch|Band|Bart|Maehne|Kamm|Feder|Fell\d|Kette|Moos|Ranke|Lohe|Helm\d|Kranz$)/, 1], [/^(Schurz|Latz|Tasche|Anh|Amulett|Laterne|Korb$|Zapfen|Troepfchen)/, 0.8], [/^(Ohr|Fuehler|Zunge\d|Hut$)/, 0.75], [/^(Schwinge|Fing-?\d_|Spitze)/, 0.35]];
const LAEUFT = /^(Idle|Move|Walk|Run|Lauf|Gallop|Fly|Glide)$/, RUHT = /^(Eating|Schlafen|Putzen|Death|Rebirth|Erwachen|Rise|Emerge)/, STUFEN = 5;
const weite = () => FASSUNG.pc ? 28 : 15;   // weiter weg sieht man davon nichts mehr, in Metern

const PLAN = new Map();   // je Modell einmal: welche Knochen schwingen, wohin sie zeigen und wo sie sitzen
function plan(key, root) {
  if (PLAN.has(key)) return PLAN.get(key); const alle = [], ort = new Map(); root.updateMatrixWorld(true);
  root.traverse(o => { if (o.isBone && !alle.includes(o)) { alle.push(o); ort.set(o, o.position.clone().add(ort.get(o.parent) || V1.set(0, 0, 0))); } });
  const bein = (b) => /^(Leg|Bug\d|Tatze)/.test(b.name) || b.children.some(c => c.isBone && bein(c)), viele = alle.filter(b => /^(Bug|Leg[LR]?-?)\d/.test(b.name) && !/^Leg-?1(_|$|\d$)/.test(b.name)).length > 5;
  const P = { ketten: [], blick: [], augen: [], rumpf: null, kopf: null, frei: !alle.some(b => bein(b)) };
  for (const b of alle) {
    const w = WEICH.find(([re]) => re.test(b.name)); if (!w || bein(b)) continue; let n = 0; for (let p = b.parent; p && WEICH.some(([re]) => re.test(p.name)); p = p.parent) n++;
    const c = b.children.find(q => q.isBone), d = c ? c.position.clone() : n ? b.position.clone() : /^(Ohr|Fuehler|Feder|Busch|Kamm|Hut|Helm)/.test(b.name) ? new THREE.Vector3(0, 1, 0) : /^(Tail|Schwanz)/.test(b.name) ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, -1, 0); if (d.lengthSq() < 1e-8) d.set(0, -1, 0);
    P.ketten.push({ name: b.name, k: w[1] * (/^(Tail|Schwanz)/.test(b.name) && viele ? 0.35 : 1), stufe: Math.min(STUFEN - 1, n), d: d.normalize(), p: ort.get(b).clone() });
  }
  const kopf = alle.find(b => b.name === 'Head'), hals = []; if (kopf) { for (let p = kopf.parent; p?.isBone; p = p.parent) if (/^(Neck|Hals)/.test(p.name)) hals.push(p); }
  if (kopf && !alle.some(b => b.name === 'Lid' && b.children.length)) {   // die Schatztruhe hat keinen Hals
    const fest = viele || /^(MagmaBrute|glutgolem)/i.test(key); P.kopf = 'Head'; P.max = (fest ? 13 : hals.length ? 62 : 42) * G; const an = hals.length ? 0.45 / hals.length : 0; for (const h of hals) P.blick.push([h.name, an]); P.blick.push(['Head', hals.length ? 0.55 : 1]);
  }
  for (const b of alle) if (/^(Auge-?1|Augapfel)$/.test(b.name)) { P.augen.push(b.name); if (b.name === 'Augapfel') P.auge = 34 * G; }
  const rumpf = ['Chest', 'Body', 'Becken'].map(n => alle.find(b => b.name === n)).find(b => b && !bein(b)); P.rumpf = rumpf?.name || null;
  PLAN.set(key, P); return P;
}

export function schwung(key, root, mixer, actions) {
  if (/^(mus_|azgor|drache|phoenix(?!kueken))/i.test(key)) return null;   // Museum: Standbilder; der Endboss hat seine eigene Bewegungsschicht (azgoroth.js)
  for (const [n, a] of Object.entries(actions)) if (LAEUFT.test(n)) { const reset = a.reset; a.reset = function () { reset.call(this); this.time = Math.random() * this.getClip().duration; return this; }; }
  const P = plan(key, root), K = new Map(), hol = (n) => { let b = null; root.traverse(o => { if (!b && o.isBone && o.name === n) b = o; }); if (b && !K.has(b)) K.set(b, new THREE.Quaternion()); return b; };
  const ketten = P.ketten.map(q => ({ ...q, b: hol(q.name) })), blick = P.blick.map(([n, k]) => [hol(n), k]), augen = P.augen.map(hol), rumpf = P.rumpf && hol(P.rumpf), kopf = P.kopf && hol(P.kopf), knochen = [...K]; if (!knochen.length) return null;
  // Zustand: je Stufe eine Feder für die Fahrt (x, z), das Auf und Ab (y) und die Drehung (w); dazu Stoß und Blick
  const F = new Float32Array(STUFEN * 8), S = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }, B = { y: 0, x: 0, w: 0, ay: 0, ax: 0, laune: 0.75 + Math.random() * 0.25, t: Math.random() * 9 }, L = { px: 0, py: 0, pz: 0, ry: 0, vx: 0, vy: 0, vz: 0, w: 0, nx: 0, nz: 0, an: false }, update = mixer.update; let belegt = false, seit = 9;
  const dreh = (b, x, y, z) => { const l = Math.hypot(x, y, z); if (l < 1e-5) return; const s = Math.sin(l / 2) / l; b.quaternion.premultiply(Q1.set(x * s, y * s, z * s, Math.cos(l / 2))); };
  const zurueck = () => { if (belegt) for (const [b, q] of knochen) b.quaternion.copy(q); belegt = false; };
  mixer.update = function (dt) {
    if (!(dt > 0) && belegt && L.an) return this;   // betäubt oder eingefroren: die Haltung bleibt genau so stehen
    zurueck(); update.call(this, dt); if (!(dt > 0)) return this; seit += dt;
    const e = root.matrixWorld.elements, sx = Math.hypot(e[0], e[1], e[2]) || 1, dx = VIEW.x - e[12], dz = VIEW.z - e[14], weit = Math.hypot(dx, dz);
    if (weit > weite()) { L.an = false; return this; }
    const nah = klemm((weite() - weit) / 3, 0, 1);   // läuft auf den letzten Metern aus, sonst spränge die Haltung an der Grenze um
    // Fahrt und Drehung der Figur in ihren eigenen Achsen (x rechts, y oben, z vorn)
    const ry = Math.atan2(e[8], e[10]), c = Math.cos(ry), s = Math.sin(ry), T = Math.min(dt, 0.12);
    if (!L.an) { L.px = e[12]; L.py = e[13]; L.pz = e[14]; L.ry = ry; L.vx = L.vy = L.vz = L.w = 0; F.fill(0); L.an = true; }
    let gx = (e[12] - L.px) / dt, gy = (e[13] - L.py) / dt, gz = (e[14] - L.pz) / dt, gw = ((ry - L.ry + Math.PI * 3) % (Math.PI * 2) - Math.PI) / dt; L.px = e[12]; L.py = e[13]; L.pz = e[14]; L.ry = ry; if (gx * gx + gy * gy + gz * gz > 400) gx = gy = gz = 0;
    const g = 1 - Math.exp(-T * 14), ax = L.vx, az = L.vz; L.vx += (klemm(gx * c - gz * s, -9, 9) - L.vx) * g; L.vz += (klemm(gx * s + gz * c, -9, 9) - L.vz) * g; L.vy += (klemm(gy, -7, 7) - L.vy) * g; L.w += (klemm(gw, -7, 7) - L.w) * g; const bx = (L.vx - ax) / T, bz = (L.vz - az) / T;
    // Federn: jede Stufe folgt der vorigen; unterkritisch gedämpft, darum schlägt sie beim Anhalten durch
    const N = Math.max(1, Math.ceil(T / 0.017)), h = T / N;
    for (let i = 0; i < N; i++) {
      for (let q = 0; q < STUFEN; q++) { const o = q * 8, k = 95 / (1 + q * 0.55), d = 6.2 / (1 + q * 0.22); for (let j = 0; j < 4; j++) { const soll = q ? F[o - 8 + j] : j === 0 ? L.vx : j === 1 ? L.vy : j === 2 ? L.vz : L.w; F[o + 4 + j] += ((soll - F[o + j]) * k - F[o + 4 + j] * d) * h; F[o + j] += F[o + 4 + j] * h; } }
      S.vx += (-S.x * 210 - S.vx * 13) * h; S.vy += (-S.y * 210 - S.vy * 13) * h; S.vz += (-S.z * 210 - S.vz * 13) * h; S.x += S.vx * h; S.y += S.vy * h; S.z += S.vz * h;
    }
    // Was gerade gespielt wird, bestimmt, wie viel Blick erlaubt ist
    let frei = 0, tot = 0, sum = 1e-4; const A = mixer._actions, n = mixer._nActiveActions; for (let i = 0; i < n; i++) { const a = A[i], w = a._effectiveWeight, m = a._clip.name; if (!(w > 0)) continue; sum += w; if (LAEUFT.test(m)) frei += w; else if (RUHT.test(m)) tot += w; } frei /= sum; tot /= sum; const lebt = (1 - tot) * nah;
    for (const [b, q] of knochen) q.copy(b.quaternion); belegt = true;
    // Rumpf: Kurvenlage, Beschleunigen, Stoß
    if (rumpf) dreh(rumpf, (klemm(bz * 0.010, -0.16, 0.16) + klemm(L.vz * 0.012, -0.05, 0.08)) * lebt + S.x * nah, S.y * nah, klemm(-L.w * Math.abs(L.vz) * 0.028 - bx * 0.006, -0.2, 0.2) * lebt + S.z * nah);
    for (const q of ketten) {
      const o = q.stufe * 8, w = F[o + 3], f = q.k, x = -(F[o] + w * q.p.z * sx) * f, y = -F[o + 1] * f * 0.6, z = -(F[o + 2] - w * q.p.x * sx) * f, d = q.d;
      let rx = d.y * z - d.z * y, rY = d.z * x - d.x * z, rz = d.x * y - d.y * x; const l = Math.hypot(rx, rY, rz); if (l < 1e-4) continue; const m = 0.72 * nah * Math.tanh(l * 0.1) / l; const st = 0.012 * f * nah; dreh(q.b, rx * m - S.vx * st, rY * m - S.vy * st, rz * m - S.vz * st);
    }
    // Blick: Winkel zum Spieler in den Achsen der Figur; hinter der Schulter schaut sie wieder geradeaus. Der Kopf bleibt nie ganz still
    if (kopf || augen.length) {
      const m = (kopf || augen[0]).matrixWorld.elements, ux = VIEW.x - m[12], uy = (VIEW.y ?? m[13]) - m[13], uz = VIEW.z - m[14], lx = ux * c - uz * s, lz = ux * s + uz * c, r = Math.hypot(lx, lz), yaw = Math.atan2(lx, lz), hoch = Math.atan2(uy, Math.max(0.4, r)), da = Math.abs(yaw) < 2.0 && weit < 18 ? 1 : 0;
      B.t += T; const an = da * (0.15 + 0.85 * frei) * lebt * B.laune, sw = Math.sin(B.t * 0.61) * Math.sin(B.t * 0.23 + 1), M = P.max || 0.5; B.w += (an - B.w) * (1 - Math.exp(-T * 3.5));
      const zy = klemm(yaw, -M, M) * B.w + sw * 0.07 * lebt * frei, zx = klemm(-hoch, -26 * G, 24 * G) * Math.min(1, M / 0.6) * B.w, gl = 1 - Math.exp(-T * 6.5); B.y += (zy - B.y) * gl; B.x += (zx - B.x) * gl;
      for (const [b, k] of blick) { E1.set(B.x * k * nah + (b === kopf ? S.x * -0.55 * nah : 0), B.y * k * nah + (b === kopf ? S.y * -0.4 * nah : 0), (b === kopf ? (B.y * -0.12 - S.z * 0.5) * nah : 0)); b.quaternion.premultiply(Q1.setFromEuler(E1)); }
      if (augen.length) { const mA = P.auge || 0.30, ga = 1 - Math.exp(-T * 16); B.ay += (klemm((yaw - B.y) * da * lebt, -mA, mA) - B.ay) * ga; B.ax += (klemm((-hoch - B.x) * da * lebt, -mA * 0.7, mA * 0.7) - B.ax) * ga; E1.set(B.ax * nah, B.ay * nah, 0); Q1.setFromEuler(E1); for (const b of augen) b.quaternion.premultiply(Q1); }
    }
    return this;
  };
  // Stoß vom Spieler weg; kraft 1 = gewöhnlicher Treffer. Dauerbeschuss schaukelt sich nicht auf
  return { stoss(kraft = 1) {
    if (!L.an || seit < 0.09) return; seit = 0; const e = root.matrixWorld.elements, dx = e[12] - VIEW.x, dz = e[14] - VIEW.z, l = Math.hypot(dx, dz) || 1, c = Math.cos(L.ry), s = Math.sin(L.ry), x = (dx * c - dz * s) / l, z = (dx * s + dz * c) / l, k = klemm(kraft, 0.3, 2.2) * 5.6, u = Math.random() - 0.5;
    S.vx = klemm(S.vx + z * k, -8, 8); S.vz = klemm(S.vz - x * k + u * 1.6, -8, 8); S.vy = klemm(S.vy + u * k * 1.2, -5, 5);
  } };
}
